const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {
  analyzeCommandSafety,
  detectCommandSecrets,
  redactCommandSecrets,
  sanitizeQuickCommandForStorage,
  summarizeCommandTargets
} = require('../../src/client/common/command-safety')

test('普通只读命令无需确认', () => {
  const risk = analyzeCommandSafety('uptime && df -h')

  assert.equal(risk.dangerous, false)
  assert.equal(risk.requiresTypedConfirm, false)
})

test('rm -rf test path requires confirmation while ls remains safe', () => {
  const dangerous = analyzeCommandSafety('rm -rf /tmp/test')
  const normal = analyzeCommandSafety('ls -la')

  assert.equal(dangerous.dangerous, true)
  assert.equal(dangerous.matchedRules.includes('recursive-or-forced-remove'), true)
  assert.equal(normal.dangerous, false)
})

test('删除根文件系统会被标记为高危', () => {
  const risk = analyzeCommandSafety('sudo rm -rf /')

  assert.equal(risk.dangerous, true)
  assert.equal(risk.highRisk, true)
  assert.equal(risk.requiresTypedConfirm, true)
  assert.equal(risk.confirmPhrase, 'CONFIRM')
  assert.ok(risk.matchedRules.includes('rm-root'))
})

test('多目标危险命令会升级为高危', () => {
  const risk = analyzeCommandSafety('rm -rf /tmp/release-cache', {
    targetCount: 3
  })

  assert.equal(risk.dangerous, true)
  assert.equal(risk.highRisk, true)
  assert.ok(risk.reasons.includes('危险命令将发送到多个会话'))
})

test('命令敏感值会脱敏，模板和环境变量引用不受影响', () => {
  assert.equal(detectCommandSecrets('PASSWORD=hunter2 deploy').hasSecret, true)
  assert.equal(detectCommandSecrets('PASSWORD={{clipboard}} deploy').hasSecret, false)
  assert.equal(detectCommandSecrets('curl --token $API_TOKEN https://api.example.com').hasSecret, false)

  const redacted = redactCommandSecrets('curl --token abc https://ops:hunter2@example.com')

  assert.equal(redacted.includes('abc'), false)
  assert.equal(redacted.includes('hunter2'), false)
  assert.match(redacted, /\[已脱敏\]/)
})

test('快捷命令存储载荷会脱敏', () => {
  const sanitized = sanitizeQuickCommandForStorage({
    command: 'PASSWORD=hunter2 deploy',
    commands: [{
      id: 'a',
      command: 'curl --api-key abc'
    }, {
      id: 'b',
      command: 'PASSWORD={{clipboard}} deploy'
    }]
  })

  assert.equal(sanitized.command, 'PASSWORD=[已脱敏] deploy')
  assert.equal(sanitized.commands[0].command, 'curl --api-key [已脱敏]')
  assert.equal(sanitized.commands[1].command, 'PASSWORD={{clipboard}} deploy')
})

test('已选命令目标摘要不会暴露过多细节', () => {
  const summary = summarizeCommandTargets([
    { id: 'a', title: 'prod-a' },
    { id: 'b', title: 'prod-b' }
  ], 5)

  assert.equal(summary.count, 5)
  assert.equal(summary.text, 'prod-a, prod-b +3 个')
})

test('terminal command sinks use the unified safety runner', () => {
  const repoRoot = path.resolve(__dirname, '../..')
  const quickCommand = fs.readFileSync(path.join(repoRoot, 'src/client/store/quick-command.js'), 'utf8')
  const footer = fs.readFileSync(path.join(repoRoot, 'src/client/components/footer/footer-entry.jsx'), 'utf8')
  const terminal = fs.readFileSync(path.join(repoRoot, 'src/client/components/terminal/terminal.jsx'), 'utf8')
  const batchRunner = fs.readFileSync(path.join(repoRoot, 'src/client/components/batch-op/batch-op-runner.jsx'), 'utf8')
  const mcpHandler = fs.readFileSync(path.join(repoRoot, 'src/client/store/mcp-handler.js'), 'utf8')
  const safetyRunner = fs.readFileSync(path.join(repoRoot, 'src/client/store/terminal-command-safety.js'), 'utf8')

  assert.match(safetyRunner, /runCommandWithSafetyCheck/)
  assert.match(safetyRunner, /confirmCommandExecution\(command, confirmOptions\)/)
  assert.match(quickCommand, /Store\.prototype\.runQuickCommand = function/)
  assert.match(quickCommand, /runCommandWithSafetyCheck\(window\.store, cmd/)
  assert.match(quickCommand, /source: 'quick-command'/)
  assert.match(footer, /source: 'batch-input'/)
  assert.match(terminal, /source: 'startup-script'/)
  assert.match(terminal, /source: 'sftp-path-follow'/)
  assert.match(batchRunner, /store\.runQuickCommand\(step\.command, false, \[tabId\]/)
  assert.match(batchRunner, /source: 'batch-operation'/)
  assert.doesNotMatch(batchRunner, /term\.runQuickCommand\(step\.command/)
  assert.match(mcpHandler, /mcpSendTerminalCommand = async function/)
  assert.match(mcpHandler, /source: 'mcp-terminal'/)
  assert.match(mcpHandler, /mcpZmodemUpload = async function/)
  assert.match(mcpHandler, /mcpZmodemDownload = async function/)
  assert.match(mcpHandler, /source: 'mcp-zmodem-upload'/)
  assert.match(mcpHandler, /source: 'mcp-zmodem-download'/)
  assert.doesNotMatch(mcpHandler, /term\.runQuickCommand\(/)
})
