const fs = require('fs')
const { resolve } = require('path')
const { getAppDataPath } = require('../common/data-path')
const { productIdentity } = require('../common/product-identity')
const { safeEncrypt, safeDecrypt } = require('./safe-storage')

function readJsonFile (filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch (err) {
    if (fs.existsSync(filePath)) {
      throw new Error(`Credential store cannot be read: ${err.message}`)
    }
    return {}
  }
}

function writeJsonFile (filePath, data) {
  const dir = require('path').dirname(filePath)
  fs.mkdirSync(dir, { recursive: true })
  const tmp = `${filePath}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
  fs.renameSync(tmp, filePath)
}

function createCredentialStore (filePath, {
  enc = safeEncrypt,
  dec = safeDecrypt
} = {}) {
  function readAll () {
    return readJsonFile(filePath)
  }

  function writeAll (data) {
    writeJsonFile(filePath, data)
  }

  return {
    get filePath () {
      return filePath
    },
    get (ref) {
      if (!ref) {
        return ''
      }
      const data = readAll()
      const stored = data[ref]
      return stored ? dec(stored) : ''
    },
    set (ref, value) {
      if (!ref) {
        return
      }
      const data = readAll()
      if (typeof value !== 'string' || !value) {
        delete data[ref]
      } else {
        data[ref] = enc(value)
      }
      writeAll(data)
    },
    remove (ref) {
      if (!ref) {
        return
      }
      const data = readAll()
      if (!Object.prototype.hasOwnProperty.call(data, ref)) {
        return
      }
      delete data[ref]
      writeAll(data)
    }
  }
}

function getCredentialStorePath (appPath, defaultUserName) {
  return resolve(
    getAppDataPath(appPath),
    'users',
    defaultUserName,
    `${productIdentity.dbFileBaseName}_credentials.json`
  )
}

function createAppCredentialStore (appPath, defaultUserName, opts) {
  return createCredentialStore(
    getCredentialStorePath(appPath, defaultUserName),
    opts
  )
}

module.exports = {
  createAppCredentialStore,
  createCredentialStore,
  getCredentialStorePath
}
