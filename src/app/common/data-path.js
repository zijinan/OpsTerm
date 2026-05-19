const { resolve } = require('path')
const { productIdentity } = require('./product-identity')

function getAppDataPath (appPath) {
  return process.env.DATA_PATH || resolve(appPath, productIdentity.dataDirName)
}

function getDbFileName (name) {
  return `${productIdentity.dbFileBaseName}.${name}.nedb`
}

module.exports = {
  getAppDataPath,
  getDbFileName
}
