const { dbAction } = require('./db')
const defaultSetting = require('../common/config-default')
const getPort = require('./get-port')
const { userConfigId, userNoEncryptConfigId } = require('../common/constants')
const generate = require('../common/uid')
const globalState = require('./glob-state')
const {
  needsRiskyFeatureConfigCleanup,
  sanitizePersistedRiskyFeatureConfig,
  sanitizeRiskyFeatureConfig
} = require('../common/risk-feature-policy')

async function cleanupPersistedRiskyFeatureConfig (userConfig) {
  if (!needsRiskyFeatureConfigCleanup(userConfig)) {
    return userConfig
  }
  const cleaned = sanitizePersistedRiskyFeatureConfig({}, userConfig)
  await dbAction('data', 'update', {
    _id: userConfigId
  }, {
    ...cleaned,
    _id: userConfigId
  }, {
    upsert: true
  })
  return cleaned
}

exports.getConfig = async (inited) => {
  const persistedUserConfig = await dbAction('data', 'findOne', {
    _id: userConfigId
  }) || {}
  const userConfig = await cleanupPersistedRiskyFeatureConfig(persistedUserConfig)
  const requireAuth = userConfig.hashedPassword
  delete userConfig._id
  delete userConfig.host
  delete userConfig.terminalTypes
  delete userConfig.tokenElecterm
  delete userConfig.hashedPassword
  delete userConfig.salt
  const port = inited
    ? globalState.get('config').port
    : await getPort()
  const safeUserConfig = sanitizeRiskyFeatureConfig(userConfig)
  const config = sanitizeRiskyFeatureConfig({
    ...defaultSetting,
    ...safeUserConfig,
    requireAuth,
    port,
    tokenElecterm: inited ? globalState.get('config').tokenElecterm : generate()
  })
  return {
    userConfig: safeUserConfig,
    config
  }
}

exports.getDbConfig = async () => {
  const userConfig = await dbAction('data', 'findOne', {
    _id: userConfigId
  }) || {}
  return userConfig
}

exports.getUserConfigNoEnc = async () => {
  const userConfig = await dbAction('data', 'findOne', {
    _id: userNoEncryptConfigId
  }) || {}
  return userConfig
}
