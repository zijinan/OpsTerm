const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const repoRoot = path.resolve(__dirname, '../..')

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

test('new installs land on the ops dashboard instead of opening a terminal tab', () => {
  const appDefaults = require('../../src/app/common/default-setting')
  const clientDefaults = fs.readFileSync(
    path.join(repoRoot, 'src/client/common/default-setting.js'),
    'utf8'
  )

  assert.equal(appDefaults.initDefaultTabOnStart, false)
  assert.match(clientDefaults, /initDefaultTabOnStart:\s*false/)
})

test('legacy startup config is migrated from local terminal to dashboard', async () => {
  const getConfigPath = require.resolve('../../src/app/lib/get-config')
  const dbPath = require.resolve('../../src/app/lib/db')
  const getPortPath = require.resolve('../../src/app/lib/get-port')
  const globalStatePath = require.resolve('../../src/app/lib/glob-state')
  const oldGetConfig = require.cache[getConfigPath]
  let stored = {
    _id: 'userConfig',
    language: 'zh_cn',
    onStartSessions: [],
    initDefaultTabOnStart: true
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
    const { config, userConfig } = await getConfig(false)

    assert.equal(config.initDefaultTabOnStart, false)
    assert.equal(userConfig.initDefaultTabOnStart, false)
    assert.equal(stored.initDefaultTabOnStart, false)
    assert.equal(stored.opsDashboardStartupMigrated, true)
    assert.deepEqual(config.onStartSessions, [])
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

test('configured startup workspace or bookmarks are preserved', async () => {
  const getConfigPath = require.resolve('../../src/app/lib/get-config')
  const dbPath = require.resolve('../../src/app/lib/db')
  const getPortPath = require.resolve('../../src/app/lib/get-port')
  const globalStatePath = require.resolve('../../src/app/lib/glob-state')
  const oldGetConfig = require.cache[getConfigPath]
  let stored = {
    _id: 'userConfig',
    language: 'zh_cn',
    onStartSessions: ['bookmark-1'],
    initDefaultTabOnStart: true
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
    const { config } = await getConfig(false)

    assert.equal(config.initDefaultTabOnStart, true)
    assert.deepEqual(config.onStartSessions, ['bookmark-1'])
    assert.equal(stored.opsDashboardStartupMigrated, true)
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
