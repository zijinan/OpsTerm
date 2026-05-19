/**
 * check latest release for update warn
 */

import fetch from './fetch-from-server'
import {
  baseUpdateCheckUrls, packInfo
} from './constants'
import dayjs from 'dayjs'

const blockedUpdateHosts = new Set([
  'electerm.html5beta.com',
  'electerm-mirror.html5beta.com'
])

function isTrustedUpdateUrl (url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch (err) {
    return false
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    return false
  }
  const host = parsed.hostname.toLowerCase()
  const pathname = parsed.pathname.toLowerCase()
  if (blockedUpdateHosts.has(host)) {
    return false
  }
  if (
    (host === 'github.com' || host === 'gitee.com' || host === 'raw.githubusercontent.com') &&
    (
      pathname.includes('/electerm/electerm') ||
      pathname.includes('/github-zxdong262/electerm')
    )
  ) {
    return false
  }
  return true
}

function getTrustedBaseUrls () {
  return baseUpdateCheckUrls
    .filter(Boolean)
    .filter(isTrustedUpdateUrl)
    .map(url => url.replace(/\/$/, ''))
}

function normalizeReleaseManifest (res) {
  if (!res || typeof res !== 'object') {
    return null
  }
  const {
    version,
    published_at: publishedAt,
    body,
    assets
  } = res
  if (
    typeof version !== 'string' ||
    typeof publishedAt !== 'string' ||
    !Array.isArray(assets) ||
    !assets.length
  ) {
    return null
  }
  const validAssets = assets.filter((asset) => {
    return typeof asset?.name === 'string' &&
      typeof asset.platform === 'string' &&
      typeof asset.arch === 'string' &&
      typeof asset.url === 'string' &&
      typeof asset.sha256 === 'string' &&
      /^[a-f0-9]{64}$/i.test(asset.sha256) &&
      typeof asset.signature === 'string' &&
      isTrustedUpdateUrl(asset.url)
  })
  if (!validAssets.length) {
    return null
  }
  return {
    tag_name: version.startsWith('v') ? version : `v${version}`,
    release: {
      body: typeof body === 'string' ? body : '',
      published_at: publishedAt,
      assets: validAssets
    }
  }
}

async function fetchData (url, options) {
  const data = {
    action: 'fetch',
    options: {
      ...options,
      url,
      timeout: 15000
    },
    proxy: window.store.getProxySetting()
  }
  return fetch(data)
}

function getInfo (url) {
  const n = Date.now()
  const tail = url.includes('?') ? '' : '?_=' + n
  return fetchData(url + tail, {
    action: 'get-update-info',
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/59.0.3071.115 Safari/537.36'
    },
    timeout: 1000 * 60 * 5
  })
    .catch(() => {
      return null
    })
}

export async function getLatestReleaseVersion () {
  const updateInfoFile = packInfo.updateInfoFile || 'data/opsterm-release.json'
  let manifest
  for (const baseUrl of getTrustedBaseUrls()) {
    const url = `${baseUrl}/${updateInfoFile}`
    const res = await getInfo(url)
    manifest = normalizeReleaseManifest(res)
    if (manifest) {
      break
    }
  }
  if (manifest) {
    return {
      tag_name: manifest.tag_name
    }
  }
}

export async function getLatestReleaseInfo () {
  const updateInfoFile = packInfo.updateInfoFile || 'data/opsterm-release.json'
  let manifest
  for (const baseUrl of getTrustedBaseUrls()) {
    const url = `${baseUrl}/${updateInfoFile}`
    const res = await getInfo(url)
    manifest = normalizeReleaseManifest(res)
    if (manifest?.release) {
      break
    }
  }
  return manifest && manifest.release
    ? {
        body: manifest.release.body,
        date: dayjs(manifest.release.published_at).format('YYYY-MM-DD')
      }
    : undefined
}
