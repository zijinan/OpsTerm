const REDACTED = '[已脱敏]'
const HIGH_RISK_CONFIRM_PHRASE = 'CONFIRM'

const SECRET_KEY_PATTERN = 'password|passwd|passphrase|token|secret|credential|private[_-]?key|api[_-]?key|access[_-]?key|auth[_-]?token'
const PRIVATE_KEY_RE = /-----BEGIN [^-]+ PRIVATE KEY-----[\s\S]*?-----END [^-]+ PRIVATE KEY-----/gi
const SECRET_ASSIGNMENT_RE = new RegExp(
  '\\b([a-z0-9_./-]*(?:' + SECRET_KEY_PATTERN + ')[a-z0-9_./-]*\\s*=\\s*)("[^"]*"|\'[^\']*\'|[^\\s;&|]+)',
  'gi'
)
const SECRET_OPTION_RE = new RegExp(
  '(--(?:' + SECRET_KEY_PATTERN + ')(?:=|\\s+))("[^"]*"|\'[^\']*\'|[^\\s;&|]+)',
  'gi'
)
const URI_SECRET_RE = /([a-z][a-z0-9+.-]*:\/\/[^:\s/@]+:)([^@\s/]+)(@)/gi

const HIGH_RISK_RULES = [
  {
    id: 'rm-root',
    reason: '尝试删除文件系统根目录或根级通配符',
    pattern: /(^|[;&|]\s*)(?:sudo\s+)?rm\s+-[^\n;&|]*r[^\n;&|]*f[^\n;&|]*(?:\s+--no-preserve-root)?\s+(?:\/|\/\*|\*)\s*($|[;&|])/i
  },
  {
    id: 'filesystem-format',
    reason: '尝试格式化或擦除块设备',
    pattern: /\b(?:mkfs(?:\.[a-z0-9]+)?|wipefs|shred)\b/i
  },
  {
    id: 'raw-disk-write',
    reason: '尝试向块设备写入原始数据',
    pattern: /\bdd\s+[\s\S]*\bof=\/dev\/(?:sd|hd|vd|nvme|mapper|disk)\S*/i
  },
  {
    id: 'fork-bomb',
    reason: '匹配 Shell fork bomb 模式',
    pattern: /:\s*\(\s*\)\s*{\s*:\s*\|\s*:\s*&\s*}\s*;?\s*:/i
  },
  {
    id: 'recursive-root-permission-change',
    reason: '尝试递归修改根目录下的权限或属主',
    pattern: /\b(?:chmod|chown)\s+-[^\n;&|]*R[^\n;&|]*\s+[^\n;&|]*\s+\/\s*($|[;&|])/i
  },
  {
    id: 'host-power-action',
    reason: '尝试重启或关闭主机',
    pattern: /\b(?:systemctl\s+(?:reboot|poweroff|halt)|shutdown|poweroff|halt|reboot|init\s+0)\b/i
  },
  {
    id: 'firewall-flush',
    reason: '尝试清空防火墙规则',
    pattern: /\b(?:iptables\s+-F|nft\s+flush\s+ruleset)\b/i
  }
]

const DANGEROUS_RULES = [
  {
    id: 'recursive-or-forced-remove',
    reason: '尝试递归或强制删除文件',
    pattern: /\brm\s+-[^\n;&|]*(?:r|f)[^\n;&|]*\s+\S+/i
  },
  {
    id: 'recursive-permission-change',
    reason: '尝试递归修改权限或属主',
    pattern: /\b(?:chmod|chown)\s+-[^\n;&|]*R[^\n;&|]*\b/i
  },
  {
    id: 'process-kill',
    reason: '尝试强制结束进程或按模式结束进程',
    pattern: /\b(?:kill\s+-9|pkill|killall)\b/i
  },
  {
    id: 'service-disruption',
    reason: '尝试停止或重启服务',
    pattern: /\b(?:systemctl|service)\s+(?:stop|restart|reload)\b/i
  },
  {
    id: 'container-delete',
    reason: '尝试删除容器或清理容器数据',
    pattern: /\bdocker\s+(?:rm|rmi|system\s+prune)\b/i
  },
  {
    id: 'cluster-delete',
    reason: '尝试删除集群资源',
    pattern: /\b(?:kubectl\s+delete|helm\s+(?:delete|uninstall))\b/i
  }
]

function unique (arr) {
  return [...new Set(arr.filter(Boolean))]
}

function normalizeCommandText (command) {
  return String(command || '').replace(/\r\n/g, '\n').trim()
}

function toCommandString (command) {
  return String(command || '').replace(/\r\n/g, '\n')
}

function unquote (value) {
  return String(value || '').trim().replace(/^(['"])([\s\S]*)\1$/, '$2')
}

function isSecretReference (value) {
  const clean = unquote(value)
  return /^{{[a-z0-9_-]+}}$/i.test(clean) ||
    /^\$[a-z_][a-z0-9_]*$/i.test(clean) ||
    /^\$\{[a-z_][a-z0-9_]*\}$/i.test(clean) ||
    /^%[a-z_][a-z0-9_]*%$/i.test(clean) ||
    clean === REDACTED
}

function redactSecretValue (prefix, value) {
  return isSecretReference(value)
    ? prefix + value
    : prefix + REDACTED
}

function redactCommandSecrets (command) {
  return toCommandString(command)
    .replace(PRIVATE_KEY_RE, '[私钥已脱敏]')
    .replace(SECRET_ASSIGNMENT_RE, (match, prefix, value) => {
      return redactSecretValue(prefix, value)
    })
    .replace(SECRET_OPTION_RE, (match, prefix, value) => {
      return redactSecretValue(prefix, value)
    })
    .replace(URI_SECRET_RE, '$1' + REDACTED + '$3')
}

function detectCommandSecrets (command) {
  const text = toCommandString(command)
  const redacted = redactCommandSecrets(text)
  return {
    hasSecret: redacted !== text,
    redacted
  }
}

function buildCommandSummary (command, maxLength = 180) {
  const text = redactCommandSecrets(command)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .join(' && ')

  return text.length > maxLength
    ? text.slice(0, maxLength - 1) + '...'
    : text
}

function getRuleMatches (command, rules, severity) {
  return rules
    .filter(rule => rule.pattern.test(command))
    .map(rule => ({
      id: rule.id,
      reason: rule.reason,
      severity
    }))
}

function normalizeTargetCount (targetCount) {
  const count = Number(targetCount)
  return Number.isFinite(count) && count > 0
    ? Math.floor(count)
    : 1
}

function getTargetLabel (target) {
  if (!target) {
    return ''
  }
  return target.title ||
    target.name ||
    target.host ||
    target.hostname ||
    target.id ||
    ''
}

function summarizeCommandTargets (targets = [], targetCount) {
  const labels = unique((targets || []).map(getTargetLabel)).slice(0, 5)
  const count = normalizeTargetCount(targetCount || labels.length)
  const more = count > labels.length
    ? ` +${count - labels.length} 个`
    : ''

  return {
    count,
    labels,
    text: labels.length
      ? labels.join(', ') + more
      : String(count)
  }
}

function analyzeCommandSafety (command, options = {}) {
  const text = normalizeCommandText(command)
  const targetCount = normalizeTargetCount(options.targetCount)
  const matches = [
    ...getRuleMatches(text, HIGH_RISK_RULES, 'high'),
    ...getRuleMatches(text, DANGEROUS_RULES, 'danger')
  ]
  const dangerous = matches.length > 0
  const batchHighRisk = dangerous && targetCount > 1
  const highRisk = batchHighRisk || matches.some(match => match.severity === 'high')
  const reasons = unique(matches.map(match => match.reason))

  if (batchHighRisk) {
    reasons.push('危险命令将发送到多个会话')
  }

  return {
    dangerous,
    highRisk,
    requiresTypedConfirm: highRisk,
    confirmPhrase: HIGH_RISK_CONFIRM_PHRASE,
    targetCount,
    matchedRules: unique(matches.map(match => match.id)),
    reasons,
    summary: buildCommandSummary(text),
    secrets: detectCommandSecrets(text)
  }
}

function sanitizeQuickCommandForStorage (quickCommand = {}) {
  const next = {
    ...quickCommand
  }

  if (typeof next.command === 'string') {
    next.command = redactCommandSecrets(next.command)
  }

  if (Array.isArray(next.commands)) {
    next.commands = next.commands.map(item => {
      if (!item || typeof item.command !== 'string') {
        return item
      }
      return {
        ...item,
        command: redactCommandSecrets(item.command)
      }
    })
  }

  return next
}

module.exports = {
  HIGH_RISK_CONFIRM_PHRASE,
  analyzeCommandSafety,
  buildCommandSummary,
  detectCommandSecrets,
  redactCommandSecrets,
  sanitizeQuickCommandForStorage,
  summarizeCommandTargets
}
