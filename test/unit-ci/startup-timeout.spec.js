const test = require('node:test')
const assert = require('node:assert/strict')
const { waitForStartupTask } = require('../../src/app/lib/startup-timeout')

test('waitForStartupTask returns ok for a resolved startup task', async () => {
  const result = await waitForStartupTask(
    'resolved task',
    Promise.resolve('ready'),
    100
  )

  assert.equal(result.ok, true)
  assert.equal(result.value, 'ready')
})

test('waitForStartupTask returns timeout result instead of hanging', async () => {
  const started = Date.now()
  const result = await waitForStartupTask(
    'hung task',
    new Promise(() => {}),
    10
  )

  assert.equal(result.ok, false)
  assert.equal(result.timedOut, true)
  assert.match(result.error.message, /hung task timed out/)
  assert.ok(Date.now() - started < 1000)
})

test('waitForStartupTask captures rejected startup task errors', async () => {
  const result = await waitForStartupTask(
    'rejected task',
    Promise.reject(new Error('boom')),
    100
  )

  assert.equal(result.ok, false)
  assert.equal(result.timedOut, false)
  assert.equal(result.error.message, 'boom')
})
