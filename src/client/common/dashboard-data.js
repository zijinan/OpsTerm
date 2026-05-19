const {
  getBookmarkHostMeta,
  maskHost
} = require('./host-tree-view')

const MAX_RECENT = 5
const MAX_HOSTS = 6
const MAX_TRANSFERS = 4
const MAX_COMMANDS = 6
const MAX_TEXT_LENGTH = 48

const IPV4_PATTERN = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g
const USER_AT_PATTERN = /\b[A-Za-z0-9._%+-]+@(?=[A-Za-z0-9.-]+|\d{1,3}\.)/g
const PRIVATE_KEY_PATTERN = /-----BEGIN[\s\S]*?PRIVATE KEY-----/gi
const SECRET_PAIR_PATTERN = /\b(password|passphrase|token|secret|credential)\s*[:=]\s*("[^"]*"|'[^']*'|[^\s,;]+)/gi

const TRANSFER_TYPE_LABELS = {
  download: '下载',
  upload: '上传',
  remote: '远程',
  local: '本地',
  compressAndDownload: '打包下载',
  compressAndUpload: '打包上传'
}

function toArray (value) {
  return Array.isArray(value) ? value : []
}

function limitText (text, max = MAX_TEXT_LENGTH) {
  if (text.length <= max) {
    return text
  }
  return text.slice(0, max - 1) + '...'
}

function sanitizeDashboardText (value, fallback = '未命名') {
  const source = String(value || '').trim()
  if (!source) {
    return fallback
  }

  const sanitized = source
    .replace(PRIVATE_KEY_PATTERN, '[已脱敏]')
    .replace(SECRET_PAIR_PATTERN, '$1=[已脱敏]')
    .replace(IPV4_PATTERN, match => maskHost(match))
    .replace(USER_AT_PATTERN, '用户@')

  return limitText(sanitized || fallback)
}

function toTime (value) {
  if (!value) {
    return 0
  }
  if (typeof value === 'number') {
    return value
  }
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

function isToday (value, now = new Date()) {
  const time = toTime(value)
  if (!time) {
    return false
  }
  const date = new Date(time)
  return date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
}

function getConnectionTime (item) {
  return item?.lastConnectionTime ||
    item?.lastConnectedAt ||
    item?.lastConnectTime ||
    item?.lastUseTime ||
    item?.time ||
    0
}

function summarizeConnection (item, index = 0, options = {}) {
  const meta = getBookmarkHostMeta(item, {
    hideSensitive: true,
    showHealth: options.showHealth
  })
  const title = sanitizeDashboardText(
    item?.title || item?.name || item?.host || item?.url || item?.path,
    '未命名主机'
  )
  return {
    id: item?.id || item?.srcId || `connection-${index}`,
    title,
    endpoint: sanitizeDashboardText(meta.endpoint || '本地会话', '本地会话'),
    typeLabel: meta.typeLabel || 'SSH',
    healthState: meta.healthState || 'unknown',
    securityState: meta.securityState || 'unknown',
    lastConnectionTime: getConnectionTime(item)
  }
}

function summarizeHistory (item, index = 0, options = {}) {
  const tab = item?.tab || {}
  return {
    ...summarizeConnection(tab, index, options),
    id: item?.id || tab.id || `history-${index}`,
    count: item?.count || 1,
    lastConnectionTime: item?.time || getConnectionTime(tab)
  }
}

function sortByRecent (a, b) {
  return toTime(getConnectionTime(b)) - toTime(getConnectionTime(a))
}

function getFavoriteSource (bookmarks) {
  const pinned = bookmarks.filter(item => item.favorite || item.isFavorite || item.pinned)
  return pinned.length ? pinned : bookmarks
}

function getPathBaseName (value) {
  const text = String(value || '').trim()
  if (!text) {
    return ''
  }
  const normalized = text.replace(/\\/g, '/')
  const parts = normalized.split('/').filter(Boolean)
  return parts[parts.length - 1] || normalized
}

function clampPercent (value) {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) {
    return 0
  }
  return Math.max(0, Math.min(100, Math.round(parsed)))
}

function summarizeTransfer (item, index = 0) {
  const name = getPathBaseName(
    item?.name ||
    item?.fileName ||
    item?.remotePath ||
    item?.localPath ||
    item?.from ||
    item?.to
  )

  return {
    id: item?.id || `transfer-${index}`,
    title: sanitizeDashboardText(name || '传输任务', '传输任务'),
    typeLabel: TRANSFER_TYPE_LABELS[item?.type] || '传输',
    status: item?.error ? '失败' : item?.pausing ? '暂停' : item?.inited ? '传输中' : '排队',
    percent: clampPercent(item?.percent ?? item?.progress ?? item?.transferredPercent)
  }
}

function summarizeQuickCommand (item, index = 0) {
  return {
    id: item?.id || `quick-${index}`,
    name: sanitizeDashboardText(item?.name || item?.title, '未命名命令'),
    clickCount: item?.clickCount || 0
  }
}

function isTrustedHostKey (bookmark) {
  const state = getBookmarkHostMeta(bookmark, { hideSensitive: true }).securityState
  return ['trusted', 'verified', 'known', 'ok', 'success'].includes(String(state).toLowerCase())
}

function summarizeHealth (items) {
  return items.reduce((prev, item) => {
    const state = item.healthState || 'unknown'
    if (state === 'ok' || state === 'success') {
      prev.ok += 1
    } else if (state === 'warning') {
      prev.warning += 1
    } else if (state === 'error') {
      prev.error += 1
    } else {
      prev.unknown += 1
    }
    return prev
  }, {
    ok: 0,
    warning: 0,
    error: 0,
    unknown: 0
  })
}

function buildSecurityAlerts (bookmarks, config = {}) {
  const alerts = []
  const unknownFingerprintCount = bookmarks.filter(item => {
    return (item?.type || 'ssh') === 'ssh' && !isTrustedHostKey(item)
  }).length

  if (unknownFingerprintCount) {
    alerts.push({
      key: 'host-fingerprint',
      level: 'warning',
      title: '主机指纹待确认',
      detail: `${unknownFingerprintCount} 个 SSH 主机尚未标记为可信`
    })
  }

  if (config.saveTerminalLogToFile) {
    alerts.push({
      key: 'terminal-log',
      level: 'warning',
      title: '终端日志已开启',
      detail: '请确认日志目录权限与脱敏策略'
    })
  }

  alerts.push({
    key: 'cloud-sync-removed',
    level: 'ok',
    title: '云同步已移除',
    detail: '配置、主机与凭据不会通过内置同步离开本机'
  })

  if (!config.checkUpdateOnStart) {
    alerts.push({
      key: 'update-off',
      level: 'ok',
      title: '自动更新检查关闭',
      detail: '发布通道启用前保持本地可控'
    })
  }

  return alerts.slice(0, 4)
}

function buildOpsDashboardSnapshot (input = {}) {
  const config = input.config || {}
  const bookmarks = toArray(input.bookmarks)
  const history = config.disableConnectionHistory ? [] : toArray(input.history)
  const fileTransfers = toArray(input.fileTransfers)
  const quickCommands = toArray(input.quickCommands)
  const healthOptions = {
    showHealth: config.enableHostHealthStatus !== false
  }
  const recentConnections = history
    .filter(item => item?.tab)
    .sort((a, b) => toTime(b.time) - toTime(a.time))
    .slice(0, MAX_RECENT)
    .map((item, index) => summarizeHistory(item, index, healthOptions))
  const todayConnections = history
    .filter(item => item?.tab && isToday(item?.time))
    .sort((a, b) => toTime(b.time) - toTime(a.time))
    .slice(0, MAX_RECENT)
    .map((item, index) => summarizeHistory(item, index, healthOptions))
  const favoriteHosts = getFavoriteSource(bookmarks)
    .slice()
    .sort(sortByRecent)
    .slice(0, MAX_HOSTS)
    .map((item, index) => summarizeConnection(item, index, healthOptions))
  const transferItems = fileTransfers
    .slice(0, MAX_TRANSFERS)
    .map(summarizeTransfer)
  const commandItems = quickCommands
    .slice()
    .sort((a, b) => (b.clickCount || 0) - (a.clickCount || 0))
    .slice(0, MAX_COMMANDS)
    .map(summarizeQuickCommand)
  const sshHosts = bookmarks.filter(item => (item?.type || 'ssh') === 'ssh').length
  const securityAlerts = buildSecurityAlerts(bookmarks, config)
  const healthSummary = summarizeHealth(favoriteHosts)
  const todayHistory = history.filter(item => item?.tab && isToday(item?.time)).length

  return {
    isEmpty: !bookmarks.length && !recentConnections.length && !fileTransfers.length && !quickCommands.length,
    stats: {
      hosts: bookmarks.length,
      sshHosts,
      transfers: fileTransfers.length,
      quickCommands: quickCommands.length,
      securityAlerts: securityAlerts.filter(item => item.level === 'warning').length,
      todayConnections: todayHistory
    },
    recentConnections,
    todayConnections,
    favoriteHosts,
    transferItems,
    quickCommands: commandItems,
    securityAlerts,
    healthSummary
  }
}

module.exports = {
  buildOpsDashboardSnapshot,
  sanitizeDashboardText
}
