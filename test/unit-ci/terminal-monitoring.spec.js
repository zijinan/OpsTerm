const test = require('node:test')
const assert = require('node:assert/strict')
const {
  STATUS_TOKEN,
  buildMonitorCommand,
  parseMonitorCommandResult,
  sanitizeMonitorError,
  formatCpu,
  formatDisks,
  formatMem,
  formatMonitorResult,
  getMonitorOptions
} = require('../../src/client/components/terminal-info/monitoring')

test('monitor commands are fixed templates wrapped with exit status marker', () => {
  const options = getMonitorOptions()

  assert.equal(options.some(option => option.name === 'cpu'), true)
  assert.equal(options.every(option => option.cmd || option.cmds), true)
  assert.equal(options.every(option => option.interval >= 30000), true)

  const wrapped = buildMonitorCommand('uptime -p')
  assert.match(wrapped, /uptime -p/)
  assert.match(wrapped, new RegExp(STATUS_TOKEN))
  assert.doesNotMatch(wrapped, /\$\{|\$\(cat/)
})

test('parses monitor command success and failure without exposing raw shell noise', () => {
  const ok = parseMonitorCommandResult(`up 1 hour\n${STATUS_TOKEN}0\n`)
  assert.equal(ok.ok, true)
  assert.equal(ok.stdout, 'up 1 hour')
  assert.equal(ok.exitCode, 0)

  const failed = parseMonitorCommandResult(`df: command not found\n${STATUS_TOKEN}127\n`)
  assert.equal(failed.ok, false)
  assert.equal(failed.exitCode, 127)
  assert.equal(failed.error, 'df: command not found')
})

test('monitor error sanitizer redacts secret-looking environment values and private keys', () => {
  const msg = sanitizeMonitorError([
    'TOKEN=abc123 PASSWORD=hunter2',
    '-----BEGIN OPENSSH PRIVATE KEY-----',
    'secret-bytes',
    '-----END OPENSSH PRIVATE KEY-----'
  ].join('\n'))

  assert.match(msg, /TOKEN=\[redacted\]/)
  assert.match(msg, /PASSWORD=\[redacted\]/)
  assert.doesNotMatch(msg, /hunter2|secret-bytes/)
})

test('formats core linux monitor outputs and degrades on unknown output', () => {
  assert.deepEqual(formatCpu('CPU 12.8%'), { cpu: '13%' })
  assert.deepEqual(formatMem([
    '              total        used        free',
    'Mem:          7.7Gi       2.1Gi       3.8Gi',
    'Swap:         2.0Gi          0B       2.0Gi'
  ].join('\n')), {
    mem: {
      total: '7.7Gi',
      used: '2.1Gi',
      free: '3.8Gi'
    },
    swap: {
      total: '2.0Gi',
      used: '0B',
      free: '2.0Gi'
    }
  })

  assert.deepEqual(formatDisks([
    'Filesystem      Size  Used Avail Use% Mounted on',
    '/dev/sda1        80G   20G   60G  25% /'
  ].join('\n')), {
    disks: [{
      filesystem: '/dev/sda1',
      size: '80G',
      used: '20G',
      avail: '60G',
      usedPercent: '25%',
      mount: '/'
    }]
  })

  const degraded = formatMonitorResult({
    name: 'disks',
    formatter: formatDisks
  }, ['not df output'])

  assert.equal(degraded.status.state, 'error')
  assert.deepEqual(degraded.update, { disks: [] })
})
