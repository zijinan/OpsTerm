const test = require('node:test')
const assert = require('node:assert/strict')
const {
  buildOpsDashboardSnapshot,
  sanitizeDashboardText
} = require('../../src/client/common/dashboard-data')

test('dashboard empty state keeps actionable summaries without data', () => {
  const snapshot = buildOpsDashboardSnapshot()

  assert.equal(snapshot.isEmpty, true)
  assert.equal(snapshot.stats.hosts, 0)
  assert.equal(snapshot.stats.sshHosts, 0)
  assert.deepEqual(snapshot.recentConnections, [])
  assert.deepEqual(snapshot.favoriteHosts, [])
  assert.deepEqual(snapshot.transferItems, [])
})

test('dashboard masks endpoints and usernames for recent and saved hosts', () => {
  const snapshot = buildOpsDashboardSnapshot({
    bookmarks: [{
      id: 'b1',
      title: 'root@10.20.30.40',
      type: 'ssh',
      host: '10.20.30.40',
      port: 22,
      username: 'root',
      password: 'plain-password',
      privateKey: '-----BEGIN PRIVATE KEY-----abc',
      hostKeyState: 'trusted'
    }],
    history: [{
      id: 'h1',
      tab: {
        title: 'admin@172.16.8.9',
        type: 'ssh',
        host: '172.16.8.9',
        port: 2222,
        username: 'admin',
        password: 'history-password',
        privateKey: '-----BEGIN PRIVATE KEY-----history'
      },
      count: 2,
      time: 1779100000000
    }],
    config: {
      hideIP: false
    }
  })

  assert.equal(snapshot.isEmpty, false)
  assert.equal(snapshot.favoriteHosts[0].endpoint, '10.20.*.*:22')
  assert.equal(snapshot.recentConnections[0].endpoint, '172.16.*.*:2222')
  assert.equal(snapshot.favoriteHosts[0].title.includes('root'), false)
  assert.equal(snapshot.recentConnections[0].title.includes('admin'), false)
  assert.equal(JSON.stringify(snapshot).includes('plain-password'), false)
  assert.equal(JSON.stringify(snapshot).includes('history-password'), false)
  assert.equal(JSON.stringify(snapshot).includes('BEGIN PRIVATE KEY'), false)
})

test('dashboard exposes today connection history with sanitized rows', () => {
  const snapshot = buildOpsDashboardSnapshot({
    history: [{
      id: 'today-1',
      tab: {
        title: 'ops@10.3.4.5',
        type: 'ssh',
        host: '10.3.4.5',
        port: 22,
        username: 'ops',
        password: 'today-password'
      },
      count: 1,
      time: Date.now()
    }]
  })

  assert.equal(snapshot.stats.todayConnections, 1)
  assert.equal(snapshot.todayConnections.length, 1)
  assert.equal(snapshot.todayConnections[0].endpoint, '10.3.*.*:22')
  assert.equal(JSON.stringify(snapshot.todayConnections).includes('today-password'), false)
})

test('dashboard limits large lists and summarizes security warnings', () => {
  const bookmarks = Array.from({ length: 12 }).map((_, index) => ({
    id: 'b' + index,
    title: 'prod-' + index,
    type: index % 2 ? 'ssh' : 'rdp',
    host: `192.168.1.${index + 1}`,
    port: index % 2 ? 22 : 3389,
    hostKeyState: index < 3 ? 'unknown' : 'trusted'
  }))
  const quickCommands = Array.from({ length: 9 }).map((_, index) => ({
    id: 'q' + index,
    name: `restart-service-${index}`,
    command: 'systemctl restart demo'
  }))
  const fileTransfers = Array.from({ length: 6 }).map((_, index) => ({
    id: 't' + index,
    type: 'download',
    remotePath: `/secret/path/file-${index}.tgz`,
    percent: index * 10
  }))

  const snapshot = buildOpsDashboardSnapshot({
    bookmarks,
    quickCommands,
    fileTransfers,
    config: {
      saveTerminalLogToFile: true,
      syncSetting: {
        autoSync: true
      }
    }
  })

  assert.equal(snapshot.favoriteHosts.length, 6)
  assert.equal(snapshot.quickCommands.length, 6)
  assert.equal(snapshot.transferItems.length, 4)
  assert.equal(snapshot.stats.hosts, 12)
  assert.equal(snapshot.stats.sshHosts, 6)
  assert.equal(snapshot.securityAlerts.some(item => item.key === 'host-fingerprint'), true)
  assert.equal(snapshot.securityAlerts.some(item => item.key === 'terminal-log'), true)
  assert.equal(snapshot.securityAlerts.some(item => item.key === 'cloud-sync'), false)
  assert.equal(snapshot.securityAlerts.some(item => item.key === 'cloud-sync-removed'), true)
})

test('dashboard text sanitizer redacts secret-looking values', () => {
  const text = sanitizeDashboardText('deploy password=hunter2 token=abc123 from root@10.1.2.3')

  assert.equal(text.includes('hunter2'), false)
  assert.equal(text.includes('abc123'), false)
  assert.equal(text.includes('root@'), false)
  assert.equal(text.includes('10.1.2.3'), false)
})
