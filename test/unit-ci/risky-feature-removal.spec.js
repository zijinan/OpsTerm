const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const repoRoot = path.resolve(__dirname, '../..')
const {
  AI_CONFIG_KEYS,
  HIGH_RISK_CONFIG_KEYS,
  MCP_CONFIG_KEYS,
  needsRiskyFeatureConfigCleanup,
  sanitizePersistedRiskyFeatureConfig,
  sanitizeRiskyFeatureConfig
} = require('../../src/app/common/risk-feature-policy')

function installRequireMock (modulePath, exports) {
  const old = require.cache[modulePath]
  require.cache[modulePath] = {
    id: modulePath,
    filename: modulePath,
    loaded: true,
    exports
  }
  return () => {
    if (old) {
      require.cache[modulePath] = old
    } else {
      delete require.cache[modulePath]
    }
  }
}

test('sanitizes AI and cloud sync settings before config is used or saved', () => {
  const sanitized = sanitizeRiskyFeatureConfig({
    theme: 'default',
    apiKeyAI: 'sk-secret',
    baseURLAI: 'https://example.invalid',
    modelAI: 'model',
    syncSetting: {
      autoSync: true,
      githubAccessToken: 'ghp_secret',
      webdavPassword: 'webdav-secret'
    }
  })

  assert.equal(sanitized.theme, 'default')
  for (const key of AI_CONFIG_KEYS) {
    assert.equal(key in sanitized, false)
  }
  assert.deepEqual(sanitized.syncSetting, {
    autoSync: false,
    autoSyncInterval: 0,
    autoSyncDirection: 'upload'
  })
  assert.equal(JSON.stringify(sanitized).includes('secret'), false)
})

test('sanitizes legacy MCP automation secrets with AI config fields', () => {
  const sanitized = sanitizeRiskyFeatureConfig({
    theme: 'default',
    mcpEnabled: true,
    mcpServers: [{ name: 'old', token: 'secret' }],
    mcpAccessToken: 'mcp-secret',
    mcpToken: 'mcp-token'
  })

  assert.equal(sanitized.theme, 'default')
  for (const key of MCP_CONFIG_KEYS) {
    assert.equal(key in sanitized, false)
  }
  assert.equal(needsRiskyFeatureConfigCleanup({
    mcpToken: 'mcp-token'
  }), true)
})

test('persisted risky config cleanup removes old AI and cloud sync secrets after merge', () => {
  const persisted = sanitizePersistedRiskyFeatureConfig({
    _id: 'config',
    theme: 'default',
    apiKeyAI: 'sk-old-secret',
    baseURLAI: 'https://old-ai.example.invalid',
    syncSetting: {
      autoSync: true,
      githubAccessToken: 'ghp_old_secret',
      webdavPassword: 'webdav-old-secret'
    }
  }, {
    theme: 'opstermFocusDark'
  })

  assert.equal(persisted.theme, 'opstermFocusDark')
  for (const key of HIGH_RISK_CONFIG_KEYS) {
    assert.equal(key in persisted, false)
  }
  assert.deepEqual(persisted.syncSetting, {
    autoSync: false,
    autoSyncInterval: 0,
    autoSyncDirection: 'upload'
  })
  assert.equal(JSON.stringify(persisted).includes('secret'), false)
})

test('saveUserConfig removes old AI and MCP fields from the persisted database document', async () => {
  const controllerPath = require.resolve('../../src/app/lib/user-config-controller')
  const dbPath = require.resolve('../../src/app/lib/db')
  const getConfigPath = require.resolve('../../src/app/lib/get-config')
  const globalStatePath = require.resolve('../../src/app/lib/glob-state')
  const oldController = require.cache[controllerPath]
  let stored
  const restoreDb = installRequireMock(dbPath, {
    dbAction: async (dbName, op, query, doc) => {
      if (dbName === 'data' && op === 'update') {
        stored = { ...doc }
        return stored
      }
      return null
    }
  })
  const restoreGetConfig = installRequireMock(getConfigPath, {
    getDbConfig: async () => ({
      _id: 'userConfig',
      theme: 'default',
      apiKeyAI: 'sk-old',
      baseURLAI: 'https://old-ai.example.invalid',
      mcpAccessToken: 'mcp-old',
      syncSetting: {
        autoSync: true,
        githubAccessToken: 'ghp-old'
      },
      bookmarks: [{
        id: 'ssh-1',
        host: '10.0.0.10',
        username: 'root'
      }]
    })
  })
  const restoreGlobalState = installRequireMock(globalStatePath, {
    update: () => {}
  })
  delete require.cache[controllerPath]

  try {
    const { saveUserConfig } = require(controllerPath)
    await saveUserConfig({
      theme: 'opstermFocusDark'
    })

    assert.equal(stored.theme, 'opstermFocusDark')
    assert.equal(stored.bookmarks[0].host, '10.0.0.10')
    assert.equal(stored.apiKeyAI, undefined)
    assert.equal(stored.baseURLAI, undefined)
    assert.equal(stored.mcpAccessToken, undefined)
    assert.equal(JSON.stringify(stored).includes('old'), false)
  } finally {
    restoreDb()
    restoreGetConfig()
    restoreGlobalState()
    if (oldController) {
      require.cache[controllerPath] = oldController
    } else {
      delete require.cache[controllerPath]
    }
  }
})

test('startup config loading migrates old AI and MCP fields out of the database', async () => {
  const getConfigPath = require.resolve('../../src/app/lib/get-config')
  const dbPath = require.resolve('../../src/app/lib/db')
  const getPortPath = require.resolve('../../src/app/lib/get-port')
  const globalStatePath = require.resolve('../../src/app/lib/glob-state')
  const oldGetConfig = require.cache[getConfigPath]
  let stored = {
    _id: 'userConfig',
    theme: 'default',
    apiKeyAI: 'sk-old',
    baseURLAI: 'https://old-ai.example.invalid',
    mcpToken: 'mcp-old',
    hashedPassword: 'hash',
    salt: 'salt',
    syncSetting: {
      autoSync: true,
      webdavPassword: 'webdav-old'
    },
    bookmarks: [{
      id: 'ssh-1',
      host: '10.0.0.10',
      username: 'root'
    }]
  }
  const restoreDb = installRequireMock(dbPath, {
    dbAction: async (dbName, op, query, doc) => {
      if (dbName === 'data' && op === 'findOne') {
        return { ...stored }
      }
      if (dbName === 'data' && op === 'update') {
        stored = { ...doc }
        return stored
      }
      return null
    }
  })
  const restoreGetPort = installRequireMock(getPortPath, async () => 30975)
  const restoreGlobalState = installRequireMock(globalStatePath, {
    get: () => ({ port: 30975, tokenElecterm: 'token' })
  })
  delete require.cache[getConfigPath]

  try {
    const { getConfig } = require(getConfigPath)
    const { userConfig, config } = await getConfig(false)

    assert.equal(stored.apiKeyAI, undefined)
    assert.equal(stored.baseURLAI, undefined)
    assert.equal(stored.mcpToken, undefined)
    assert.equal(stored.hashedPassword, 'hash')
    assert.equal(userConfig.hashedPassword, undefined)
    assert.equal(userConfig.bookmarks[0].host, '10.0.0.10')
    assert.equal(config.requireAuth, 'hash')
    assert.equal(JSON.stringify(stored).includes('old'), false)
  } finally {
    restoreDb()
    restoreGetPort()
    restoreGlobalState()
    if (oldGetConfig) {
      require.cache[getConfigPath] = oldGetConfig
    } else {
      delete require.cache[getConfigPath]
    }
  }
})

test('AI, setting sync, and widget panels are no longer bundled as product UI', () => {
  const removedPaths = [
    'src/client/components/ai',
    'src/client/components/setting-sync',
    'src/client/components/widgets',
    'src/app/widgets',
    'src/app/mcp',
    'src/app/lib/ai.js',
    'src/app/server/sync.js'
  ]

  for (const rel of removedPaths) {
    assert.equal(fs.existsSync(path.join(repoRoot, rel)), false, rel)
  }

  const packageJson = fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')
  assert.equal(packageJson.includes('electerm-sync'), false)

  const main = fs.readFileSync(path.join(repoRoot, 'src/client/components/main/main.jsx'), 'utf8')
  assert.equal(/AIChat|AIConfigModal|AutoSync/.test(main), false)

  const sidebar = fs.readFileSync(path.join(repoRoot, 'src/client/components/sidebar/index.jsx'), 'utf8')
  assert.equal(/CloudSyncOutlined|AppstoreOutlined|openWidgetsModal|openSettingSync/.test(sidebar), false)
})

test('terminal password prompt does not enumerate or auto-send saved passwords', () => {
  const terminal = fs.readFileSync(path.join(repoRoot, 'src/client/components/terminal/terminal.jsx'), 'utf8')
  const dropdown = fs.readFileSync(path.join(repoRoot, 'src/client/components/terminal/terminal-command-dropdown.jsx'), 'utf8')
  const sshAuthSelector = fs.readFileSync(path.join(repoRoot, 'src/client/components/bookmark-form/common/ssh-auth-selector.jsx'), 'utf8')
  const settingPasswords = fs.readFileSync(path.join(repoRoot, 'src/client/components/setting-panel/setting-passwords.jsx'), 'utf8')
  const credentialStrategy = fs.readFileSync(path.join(repoRoot, 'docs/credential-strategy.md'), 'utf8')

  assert.equal(/openPasswordSuggestions|passwordMode|getPasswordSuggestions/.test(terminal + dropdown), false)
  assert.equal(/b\.password|item\.type === 'PW'|_sendData\(item\.command \+ '\\r'\)/.test(dropdown), false)
  assert.equal(/store\.bookmarks\s*[\s\S]*\.filter\(d => d\.password\)|AutoComplete/.test(sshAuthSelector), false)
  assert.equal(/copyToClipboard|groupBookmarksByPassword|bookmark\.password/.test(settingPasswords), false)
  assert.match(credentialStrategy, /credentialRef/)
  assert.match(credentialStrategy, /Credential Manager \/ DPAPI/)
  assert.match(credentialStrategy, /Keychain/)
  assert.match(credentialStrategy, /libsecret \/ Secret Service/)
  assert.match(credentialStrategy, /不允许静默降级为明文保存/)
  /*
  assert.match(credentialStrategy, /不得静默降级为明文保存/)
  */
})

test('product UI no longer links to Electerm docs or issue trackers', () => {
  const checkedFiles = [
    'src/client/common/constants.js',
    'src/app/lib/menu.js',
    'src/client/components/tabs/quick-connect.jsx',
    'src/client/components/tabs/layout-menu.jsx',
    'src/client/components/batch-op/batch-op-alert.jsx',
    'src/client/components/quick-commands/quick-commands-form-elem.jsx',
    'src/client/components/terminal/terminal.jsx',
    'src/client/components/sidebar/info-modal.jsx',
    'package.json',
    'build/web-app/package.json'
  ]

  for (const rel of checkedFiles) {
    const content = fs.readFileSync(path.join(repoRoot, rel), 'utf8')
    assert.equal(content.includes('github.com/electerm/electerm'), false, rel)
    assert.equal(content.includes('github.com/electerm/electerm-locales'), false, rel)
    assert.equal(content.includes('please Select Workspace'), false, rel)
  }
})
