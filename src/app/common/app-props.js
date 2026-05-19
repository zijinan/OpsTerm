/**
 * app path
 */
const { app } = require('electron')
const { dirname, resolve } = require('path')
const constants = require('./runtime-constants')
const installSrc = require('../lib/install-src')
const { productIdentity } = constants

function getDataPath () {
  const defaultValue = {
    appPath: app.getPath('appData'),
    userDataPath: app.getPath('userData'),
    logsPath: app.getPath('logs'),
    isPortable: false
  }
  if (!constants.isWin) {
    return defaultValue
  }
  const exePath = dirname(app.getPath('exe'))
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
  sshKeysPath: resolve(
    app.getPath('home'),
    '.ssh'
  ),
  ...constants
}
