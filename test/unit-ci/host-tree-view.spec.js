const test = require('node:test')
const assert = require('node:assert/strict')
const {
  buildSafeBookmarkExport,
  bookmarkMatchesKeyword,
  getBookmarkHostMeta,
  getGroupHostStats,
  redactSecretText,
  sanitizeBookmarkForExport
} = require('../../src/client/common/host-tree-view')

test('bookmark export strips secret-bearing fields recursively', () => {
  const bookmark = {
    id: 'b1',
    type: 'ssh',
    host: '10.10.20.30',
    port: 22,
    username: 'ops',
    password: 'plain-password',
    privateKey: '-----BEGIN PRIVATE KEY-----',
    passphrase: 'key-passphrase',
    serverHostKey: ['ssh-ed25519'],
    connectionHoppings: [{
      host: 'jump.example.com',
      username: 'jump',
      password: 'jump-password',
      privateKey: 'jump-private-key'
    }],
    proxy: {
      type: 'socks5',
      password: 'proxy-password'
    }
  }

  const sanitized = sanitizeBookmarkForExport(bookmark)

  assert.equal(sanitized.id, 'b1')
  assert.equal(sanitized.host, '10.10.20.30')
  assert.deepEqual(sanitized.serverHostKey, ['ssh-ed25519'])
  assert.equal(Object.hasOwn(sanitized, 'password'), false)
  assert.equal(Object.hasOwn(sanitized, 'privateKey'), false)
  assert.equal(Object.hasOwn(sanitized, 'passphrase'), false)
  assert.equal(Object.hasOwn(sanitized.connectionHoppings[0], 'password'), false)
  assert.equal(Object.hasOwn(sanitized.connectionHoppings[0], 'privateKey'), false)
  assert.equal(Object.hasOwn(sanitized.proxy, 'password'), false)
})

test('safe bookmark export preserves groups and sanitizes bookmarks', () => {
  const exported = buildSafeBookmarkExport(
    [{
      id: 'b1',
      host: 'db.internal',
      password: 'secret'
    }],
    [{
      id: 'g1',
      title: 'prod',
      bookmarkIds: ['b1']
    }]
  )

  assert.deepEqual(exported.bookmarkGroups, [{
    id: 'g1',
    title: 'prod',
    bookmarkIds: ['b1']
  }])
  assert.equal(exported.bookmarks[0].host, 'db.internal')
  assert.equal(Object.hasOwn(exported.bookmarks[0], 'password'), false)
})

test('host meta masks endpoint when hide sensitive mode is enabled', () => {
  const bookmark = {
    type: 'ssh',
    host: '192.168.56.101',
    port: 2222,
    authType: 'privateKey',
    healthState: 'warning',
    hostKeyState: 'trusted',
    lastConnectedAt: '2026-05-18T10:00:00.000Z'
  }

  const meta = getBookmarkHostMeta(bookmark, { hideSensitive: true })

  assert.equal(meta.endpoint, '192.168.*.*:2222')
  assert.equal(meta.typeLabel, 'SSH')
  assert.equal(meta.authLabel, 'privateKey')
  assert.equal(meta.healthState, 'warning')
  assert.equal(meta.securityState, 'trusted')
  assert.equal(meta.lastConnectionTime, '2026-05-18T10:00:00.000Z')
})

test('host meta exposes cached health label without raw failure reason', () => {
  const bookmark = {
    type: 'ssh',
    host: '192.168.56.101',
    healthState: 'error',
    hostHealthCheckedAt: '2026-05-18T10:00:00.000Z',
    lastHealthErrorKind: 'timeout',
    lastHealthErrorMessage: 'Timed out with password=hunter2'
  }

  const meta = getBookmarkHostMeta(bookmark, {
    hideSensitive: true,
    now: Date.parse('2026-05-18T11:00:00.000Z')
  })

  assert.equal(meta.healthState, 'error')
  assert.equal(meta.healthLabel, '连接超时')
  assert.equal(meta.healthTitle.includes('hunter2'), false)
})

test('host meta respects disabled health labels', () => {
  const meta = getBookmarkHostMeta({
    type: 'ssh',
    host: '10.20.30.40',
    healthState: 'ok',
    hostHealthCheckedAt: '2026-05-18T10:00:00.000Z'
  }, {
    showHealth: false
  })

  assert.equal(meta.healthState, 'disabled')
  assert.equal(meta.healthLabel, '已关闭')
})

test('host tree stats include nested groups without changing source data', () => {
  const group = {
    id: 'root',
    bookmarkIds: ['b1'],
    bookmarkGroupIds: ['child']
  }
  const child = {
    id: 'child',
    bookmarkIds: ['b2'],
    bookmarkGroupIds: []
  }
  const groups = {
    root: group,
    child
  }
  const bookmarks = new Map([
    ['b1', { id: 'b1', type: 'ssh' }],
    ['b2', { id: 'b2', type: 'rdp' }]
  ])

  const stats = getGroupHostStats(group, groups, bookmarks)

  assert.deepEqual(stats, {
    hostCount: 2,
    sshCount: 1,
    groupCount: 1
  })
  assert.deepEqual(group.bookmarkGroupIds, ['child'])
})

test('search respects hide sensitive mode for raw host values', () => {
  const bookmark = {
    title: 'prod-db',
    type: 'ssh',
    host: '10.20.30.40',
    port: 22
  }

  assert.equal(bookmarkMatchesKeyword(bookmark, '10.20.30', { hideSensitive: false }), true)
  assert.equal(bookmarkMatchesKeyword(bookmark, '10.20.30', { hideSensitive: true }), false)
  assert.equal(bookmarkMatchesKeyword(bookmark, '10.20.*.*', { hideSensitive: true }), true)
})

test('redacts secret values from UI error text', () => {
  const bookmark = {
    password: 'hunter2',
    privateKey: '-----BEGIN PRIVATE KEY-----abc',
    passphrase: 'key-pass',
    connectionHoppings: [{
      password: 'jump-password'
    }]
  }
  const text = 'Login failed with hunter2 and jump-password; key-pass did not unlock -----BEGIN PRIVATE KEY-----abc'
  const redacted = redactSecretText(text, bookmark)

  assert.equal(redacted.includes('hunter2'), false)
  assert.equal(redacted.includes('jump-password'), false)
  assert.equal(redacted.includes('key-pass'), false)
  assert.equal(redacted.includes('BEGIN PRIVATE KEY'), false)
  assert.equal(redacted, 'Login failed with [redacted] and [redacted]; [redacted] did not unlock [redacted]')
})
