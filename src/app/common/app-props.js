/**
 * app path
 */
const { dirname, resolve } = require('path')
const os = require('os')
const constants = require('./runtime-constants')
const installSrc = require('../lib/install-src')
const { productIdentity } = constants

let app
try {
  app = require('electron').app
} catch {
  app = null
}

const hasElectronApp = app && typeof app.getPath === 'function'

function getPathSafe (name) {
  if (hasElectronApp) {
    return app.getPath(name)
  }
  const appPath = process.env.appPath ||
    process.env.APPDATA ||
    resolve(os.homedir() || os.tmpdir(), 'AppData', 'Roaming')
  const userDataPath = process.env.userDataPath ||
    resolve(appPath, productIdentity.dataDirName)
  const logsPath = process.env.logsPath ||
    resolve(userDataPath, 'logs')
  const exePath = process.env.exePath ||
    dirname(process.execPath)
  const paths = {
    appData: appPath,
    userData: userDataPath,
    logs: logsPath,
    exe: exePath,
    home: process.env.USERPROFILE || os.homedir() || os.tmpdir()
  }
  return paths[name] || os.tmpdir()
}

function getDataPath () {
  const defaultValue = {
    appPath: getPathSafe('appData'),
    userDataPath: getPathSafe('userData'),
    logsPath: getPathSafe('logs'),
    isPortable: false
  }
  if (!constants.isWin || !hasElectronApp) {
    return defaultValue
  }
  const exePath = dirname(getPathSafe('exe'))
  const p = resolve(exePath, productIdentity.dataDirName)
  if (
    installSrc === 'win-x64-portable.tar.gz' ||
    require('fs').existsSync(
      p
    )
  ) {
    return {
      appPath: exePath,
      exePath,
      isPortable: true
    }
  }
  return {
    ...defaultValue,
    exePath
  }
}

module.exports = {
  ...getDataPath(),
  productIdentity,
  sshKeysPath: process.env.sshKeysPath || resolve(getPathSafe('home'), '.ssh'),
  ...constants
}
