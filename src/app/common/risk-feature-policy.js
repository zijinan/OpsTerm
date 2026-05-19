const AI_CONFIG_KEYS = [
  'apiKeyAI',
  'baseURLAI',
  'modelAI',
  'roleAI',
  'languageAI',
  'apiPathAI',
  'proxyAI'
]

const MCP_CONFIG_KEYS = [
  'mcp',
  'mcpConfig',
  'mcpEnabled',
  'mcpServer',
  'mcpServers',
  'mcpApiKey',
  'mcpAccessToken',
  'mcpToken',
  'mcpSecret'
]

const HIGH_RISK_CONFIG_KEYS = [
  ...AI_CONFIG_KEYS,
  ...MCP_CONFIG_KEYS
]

const disabledSyncSetting = Object.freeze({
  autoSync: false,
  autoSyncInterval: 0,
  autoSyncDirection: 'upload'
})

function sanitizeRiskyFeatureConfig (config = {}) {
  const next = { ...config }
  for (const key of HIGH_RISK_CONFIG_KEYS) {
    delete next[key]
  }
  next.syncSetting = { ...disabledSyncSetting }
  return next
}

function sanitizePersistedRiskyFeatureConfig (existingConfig = {}, userConfig = {}) {
  return sanitizeRiskyFeatureConfig({
    ...existingConfig,
    ...userConfig
  })
}

function needsRiskyFeatureConfigCleanup (config = {}) {
  const hasHighRiskKey = HIGH_RISK_CONFIG_KEYS.some(key => Object.prototype.hasOwnProperty.call(config, key))
  const hasRiskySyncSetting = config.syncSetting &&
    JSON.stringify(config.syncSetting) !== JSON.stringify(disabledSyncSetting)
  return hasHighRiskKey || hasRiskySyncSetting
}

module.exports = {
  AI_CONFIG_KEYS,
  HIGH_RISK_CONFIG_KEYS,
  MCP_CONFIG_KEYS,
  disabledSyncSetting,
  needsRiskyFeatureConfigCleanup,
  sanitizePersistedRiskyFeatureConfig,
  sanitizeRiskyFeatureConfig
}
