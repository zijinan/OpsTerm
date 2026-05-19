const { app } = require('electron')
const { resolve } = require('path')
const { productIdentity } = require('./product-identity')

function applyAppIdentity () {
  app.setName(productIdentity.productName)

  const userDataPath = resolve(app.getPath('appData'), productIdentity.dataDirName)
  app.setPath('userData', userDataPath)
  app.setAppLogsPath(resolve(userDataPath, 'logs'))

  if (process.platform === 'win32') {
    app.setAppUserModelId(productIdentity.appId)
  }

  return {
    userDataPath: app.getPath('userData'),
    logsPath: app.getPath('logs')
  }
}

module.exports = {
  applyAppIdentity
}
