const HOST_HEALTH_TTL_MS = 24 * 60 * 60 * 1000

const ERROR_KIND_LABELS = {
  auth: '认证失败',
  timeout: '连接超时',
  network: '网络异常',
  'host-key': '指纹异常',
  canceled: '已取消',
  unknown: '连接失败'
}

function toIso (time) {
  return new Date(time).toISOString()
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

function normalizeLatency (value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0
  }
  return Math.round(parsed)
}

function errorText (error) {
  if (!error) {
    return ''
  }
  if (typeof error === 'string') {
    return error
  }
  return error.message || String(error)
}

function classifyHealthError (error) {
  const text = errorText(error).toLowerCase()

  if (/permission denied|authentication|auth fail|all configured authentication methods failed|password|passphrase|keyboard-interactive/.test(text)) {
    return 'auth'
  }

  if (/timeout|timed out|ready timeout|etimedout/.test(text)) {
    return 'timeout'
  }

  if (/host key|fingerprint|known_hosts|man-in-the-middle|mismatch|revoked/.test(text)) {
    return 'host-key'
  }

  if (/cancel|canceled|cancelled/.test(text)) {
    return 'canceled'
  }

  if (/econnrefused|econnreset|enotfound|ehostunreach|enetunreach|network|socket|dns|unreachable/.test(text)) {
    return 'network'
  }

  return 'unknown'
}

function getHealthCheckedAt (bookmark) {
  return bookmark?.hostHealthCheckedAt ||
    bookmark?.healthCheckedAt ||
    bookmark?.lastHealthCheckAt ||
    ''
}

function getLastConnectionTime (bookmark) {
  return bookmark?.lastConnectedAt ||
    bookmark?.lastConnectionTime ||
    bookmark?.lastConnectTime ||
    bookmark?.lastUseTime ||
    ''
}

function buildHostHealthPatch (result = {}, now = Date.now()) {
  const status = result.status === 'ok' || result.ok === true ? 'ok' : 'error'
  const checkedAt = toIso(now)
  const base = {
    healthState: status,
    hostHealthCheckedAt: checkedAt
  }

  if (status === 'ok') {
    return {
      ...base,
      lastConnectedAt: checkedAt,
      lastConnectionTime: checkedAt,
      lastConnectLatencyMs: normalizeLatency(result.latencyMs),
      lastHealthErrorKind: '',
      lastHealthFailedAt: ''
    }
  }

  return {
    ...base,
    lastHealthErrorKind: classifyHealthError(result.error || result.message),
    lastHealthFailedAt: checkedAt,
    lastConnectLatencyMs: 0
  }
}

function getLatencyLabel (bookmark) {
  const latency = normalizeLatency(bookmark?.lastConnectLatencyMs)
  return latency ? `${latency}ms` : ''
}

function buildHealthTitle (label, latencyLabel, lastConnectionTime) {
  const parts = [`健康状态：${label}`]
  if (latencyLabel) {
    parts.push(`延迟：${latencyLabel}`)
  }
  if (lastConnectionTime) {
    parts.push(`最近连接：${lastConnectionTime}`)
  }
  return parts.join('；')
}

function buildHostHealthMeta (bookmark = {}, options = {}) {
  if (options.showHealth === false) {
    return {
      healthState: 'disabled',
      healthLabel: '已关闭',
      healthTitle: '主机健康标签已关闭',
      latencyLabel: '',
      lastConnectionTime: getLastConnectionTime(bookmark)
    }
  }

  const now = options.now || Date.now()
  const checkedAt = getHealthCheckedAt(bookmark)
  const checkedAtTime = toTime(checkedAt)
  const ttl = options.ttlMs || HOST_HEALTH_TTL_MS
  const lastConnectionTime = getLastConnectionTime(bookmark)
  const latencyLabel = getLatencyLabel(bookmark)

  if (!checkedAtTime) {
    return {
      healthState: bookmark.healthState || 'unknown',
      healthLabel: '未检测',
      healthTitle: '尚无连接结果缓存',
      latencyLabel: '',
      lastConnectionTime
    }
  }

  if (now - checkedAtTime > ttl) {
    return {
      healthState: 'stale',
      healthLabel: '已过期',
      healthTitle: buildHealthTitle('缓存已过期', latencyLabel, lastConnectionTime),
      latencyLabel,
      lastConnectionTime
    }
  }

  const state = bookmark.healthState || 'unknown'
  const label = state === 'ok' || state === 'success'
    ? '正常'
    : state === 'error'
      ? ERROR_KIND_LABELS[bookmark.lastHealthErrorKind] || ERROR_KIND_LABELS.unknown
      : '未检测'

  return {
    healthState: state,
    healthLabel: label,
    healthTitle: buildHealthTitle(label, latencyLabel, lastConnectionTime),
    latencyLabel,
    lastConnectionTime
  }
}

module.exports = {
  HOST_HEALTH_TTL_MS,
  buildHostHealthMeta,
  buildHostHealthPatch,
  classifyHealthError
}
