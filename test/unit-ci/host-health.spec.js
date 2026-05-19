const test = require('node:test')
const assert = require('node:assert/strict')
const {
  buildHostHealthMeta,
  buildHostHealthPatch,
  classifyHealthError
} = require('../../src/client/common/host-health')

test('host health success records latency and last connection time', () => {
  const now = Date.parse('2026-05-18T12:00:00.000Z')
  const patch = buildHostHealthPatch({
    status: 'ok',
    latencyMs: 234
  }, now)

  assert.equal(patch.healthState, 'ok')
  assert.equal(patch.lastConnectLatencyMs, 234)
  assert.equal(patch.lastConnectedAt, '2026-05-18T12:00:00.000Z')
  assert.equal(patch.lastHealthErrorKind, '')

  const meta = buildHostHealthMeta(patch, { now })
  assert.equal(meta.healthState, 'ok')
  assert.equal(meta.healthLabel, '正常')
  assert.equal(meta.latencyLabel, '234ms')
})

test('host health failure stores only a safe error kind', () => {
  const now = Date.parse('2026-05-18T12:00:00.000Z')
  const patch = buildHostHealthPatch({
    status: 'error',
    error: new Error('Permission denied for password=hunter2 at root@10.1.2.3')
  }, now)

  assert.equal(patch.healthState, 'error')
  assert.equal(patch.lastHealthErrorKind, 'auth')
  assert.equal(patch.lastConnectLatencyMs, 0)
  assert.equal(JSON.stringify(patch).includes('hunter2'), false)
  assert.equal(JSON.stringify(patch).includes('10.1.2.3'), false)

  const meta = buildHostHealthMeta(patch, { now })
  assert.equal(meta.healthState, 'error')
  assert.equal(meta.healthLabel, '认证失败')
  assert.equal(meta.healthTitle.includes('hunter2'), false)
})

test('host health expires cached state without deleting last success time', () => {
  const patch = buildHostHealthPatch({
    status: 'ok',
    latencyMs: 80
  }, Date.parse('2026-05-17T12:00:00.000Z'))

  const meta = buildHostHealthMeta(patch, {
    now: Date.parse('2026-05-19T12:00:01.000Z')
  })

  assert.equal(meta.healthState, 'stale')
  assert.equal(meta.healthLabel, '已过期')
  assert.equal(meta.lastConnectionTime, '2026-05-17T12:00:00.000Z')
})

test('host health can be disabled by config', () => {
  const meta = buildHostHealthMeta({
    healthState: 'ok',
    hostHealthCheckedAt: '2026-05-18T12:00:00.000Z'
  }, {
    showHealth: false
  })

  assert.equal(meta.healthState, 'disabled')
  assert.equal(meta.healthLabel, '已关闭')
})

test('host health classifies timeout and network failures without raw text', () => {
  assert.equal(classifyHealthError('Timed out while connecting'), 'timeout')
  assert.equal(classifyHealthError('ECONNREFUSED 10.0.0.1'), 'network')
  assert.equal(classifyHealthError('Host key verification failed'), 'host-key')
})
