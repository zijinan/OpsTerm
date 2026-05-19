/**
 * download upgrade class
 */

const fs = require('fs')
const { resolve } = require('path')
const _ = require('../lib/lodash.js')
const rp = require('axios')
const { packInfo, tempDir } = require('../common/runtime-constants')
const {
  assertTrustedUpdateUrl,
  normalizeTrustedBaseUrls,
  normalizeUpdateManifest,
  selectUpdateAsset,
  verifyDownloadedAsset
} = require('../common/update-security')
const installSrc = require('../lib/install-src')
const { fsExport } = require('../lib/fs')
const { createProxyAgent } = require('../lib/proxy-agent')
const { openFile, rmrf } = fsExport
const log = require('../common/log')
const globalState = require('./global-state')

rp.defaults.proxy = false

function getUrl (url, mirror) {
  const mirrorBaseUrl = packInfo.updateMirrors?.[mirror]
  if (mirrorBaseUrl) {
    const mirrorUrl = `${mirrorBaseUrl.replace(/\/$/, '')}/${url.split('/').pop()}`
    assertTrustedUpdateUrl(mirrorUrl, 'update mirror URL')
    return mirrorUrl
  }
  assertTrustedUpdateUrl(url, 'update download URL')
  return url
}

function getReleaseInfo (releaseInfoUrl, agent) {
  const conf = {
    url: releaseInfoUrl,
    timeout: 15000
  }
  if (agent) {
    conf.httpsAgent = agent
  }
  return rp(conf)
    .then((res) => {
      return normalizeUpdateManifest(res.data)
    })
}

class Upgrade {
  constructor (options) {
    this.options = options
  }

  async init () {
    const {
      id,
      ws,
      proxy,
      mirror
    } = this.options
    const agent = createProxyAgent(proxy)
    const updateBaseUrls = normalizeTrustedBaseUrls(packInfo.updateCheckBaseUrls)
    const updateBaseUrl = updateBaseUrls[0]
    if (!updateBaseUrl) {
      return this.onError(new Error('Update channel is not configured'), id, ws)
    }
    const updateInfoFile = packInfo.updateInfoFile || 'data/opsterm-release.json'
    const releaseInfoUrl = `${updateBaseUrl}/${updateInfoFile}?_=${+new Date()}`
    const manifest = await getReleaseInfo(releaseInfoUrl, agent)
      .catch(err => this.onError(err, id, ws))
    const releaseInfo = manifest
      ? selectUpdateAsset(manifest, { installSrc })
      : null
    if (!manifest || !releaseInfo) {
      if (manifest && !releaseInfo) {
        this.onError(new Error('No update asset matches this platform'), id, ws)
      }
      return
    }
    const localPath = resolve(tempDir, releaseInfo.name)
    const remotePath = getUrl(releaseInfo.browser_download_url, mirror)
    await rmrf(localPath).catch(log.error)
    this.id = id
    this.localPath = localPath
    this.releaseInfo = releaseInfo
    const downloadRes = await rp({
      url: remotePath,
      httpsAgent: agent,
      responseType: 'stream'
    })
      .catch(err => {
        this.onError(err, id, ws)
      })
    const readSteam = downloadRes?.data
    if (!readSteam) {
      return
    }
    const size = releaseInfo.size || Number(downloadRes.headers?.['content-length']) || 1
    const writeSteam = fs.createWriteStream(localPath)

    let count = 0

    this.pausing = false

    this.onData = _.throttle((count) => {
      if (this.onDestroy) {
        return
      }

      ws.s({
        id: 'upgrade:data:' + id,
        data: Math.floor(count * 100 / size)
      })
    }, 1000)

    readSteam.on('data', chunk => {
      const res = writeSteam.write(chunk)
      if (res) {
        count += chunk.length
        this.onData(count)
      } else {
        readSteam.pause()
        writeSteam.once('drain', () => {
          count += chunk.length
          this.onData(count)
          if (!this.pausing) {
            readSteam.resume()
          }
        })
      }
    })

    readSteam.on('close', () => {
      writeSteam.end('', () => this.onEnd(id, ws))
    })

    readSteam.on('error', (err) => this.onError(err, id, ws))

    this.readSteam = readSteam
    this.writeSteam = writeSteam
    this.ws = ws
    this.destroy = this.destroy.bind(this)
  }

  onEnd (id, ws) {
    if (!this.onDestroy) {
      try {
        verifyDownloadedAsset(
          this.localPath,
          this.releaseInfo,
          packInfo.updateSignaturePublicKeys
        )
      } catch (err) {
        rmrf(this.localPath).catch(log.error)
        return this.onError(err, id, ws)
      }
      openFile(this.localPath)
      process.send({
        showFileInFolder: this.localPath
      })
      ws.s({
        id: 'transfer:end:' + id,
        data: this.dir
      })
    }
  }

  onError (err, id, ws) {
    if (!ws) {
      log.error(err)
      return
    }
    ws.s({
      wid: 'upgrade:err:' + id,
      error: {
        message: err.message,
        stack: err.stack
      }
    })
  }

  pause () {
    this.pausing = true
    this.readSteam.pause()
  }

  resume () {
    this.pausing = false
    this.readSteam.resume()
  }

  destroy () {
    this.onDestroy = true
    this.readSteam && this.readSteam.destroy()
    this.ws && this.ws.close()
    globalState.removeUpgradeInst(this.id)
  }

  // end
}

exports.Upgrade = Upgrade
