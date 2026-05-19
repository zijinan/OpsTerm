const SECRET_KEY_PATTERNS = [
  /password/i,
  /passphrase/i,
  /private.*key/i,
  /token/i,
  /secret/i,
  /credential/i,
  /^certificate$/i,
  /^__auth__$/
]

const NON_SECRET_KEY_PATTERNS = [
  /^serverHostKey$/i
]

const DEFAULT_PORTS = {
  ssh: 22,
  telnet: 23,
  ftp: 21,
  vnc: 5900,
  rdp: 3389,
  spice: 5900
}

const {
  buildHostHealthMeta
} = require('./host-health')

function isPlainObject (value) {
  return value &&
    typeof value === 'object' &&
    !Array.isArray(value)
}

function isSensitiveKey (key) {
  return SECRET_KEY_PATTERNS.some(pattern => pattern.test(key)) &&
    !NON_SECRET_KEY_PATTERNS.some(pattern => pattern.test(key))
}

function sanitizeValueForExport (value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValueForExport)
  }

  if (!isPlainObject(value)) {
    return value
  }

  return Object.entries(value).reduce((memo, [key, val]) => {
    if (!isSensitiveKey(key)) {
      memo[key] = sanitizeValueForExport(val)
    }
    return memo
  }, {})
}

function sanitizeBookmarkForExport (bookmark) {
  return sanitizeValueForExport(bookmark || {})
}

function collectSecretValues (source, values = new Set(), seen = new Set()) {
  if (!source || typeof source !== 'object' || seen.has(source)) {
    return values
  }

  seen.add(source)

  for (const [key, value] of Object.entries(source)) {
    if (isSensitiveKey(key) && typeof value === 'string' && value) {
      values.add(value)
      continue
    }
    if (value && typeof value === 'object') {
      collectSecretValues(value, values, seen)
    }
  }

  return values
}

function escapeRegExp (value) {
  return value.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')
}

function redactSecretText (text, source, replacement = '[redacted]') {
  if (typeof text !== 'string' || !text) {
    return text
  }

  const values = [...collectSecretValues(source)]
    .filter(value => value && value.length >= 3)
    .sort((a, b) => b.length - a.length)

  return values.reduce((memo, value) => {
    return memo.replace(new RegExp(escapeRegExp(value), 'g'), replacement)
  }, text)
}

function buildSafeBookmarkExport (bookmarks, bookmarkGroups) {
  return {
    bookmarkGroups: sanitizeValueForExport(bookmarkGroups || []),
    bookmarks: (bookmarks || []).map(sanitizeBookmarkForExport)
  }
}

function maskHost (hostOrIp = '') {
  const value = String(hostOrIp)

  if (!value) {
    return ''
  }

  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(value)) {
    const arr = value.split('.')
    return arr.slice(0, 2).join('.') + '.*.*'
  }

  if (value.includes(':') && /^[a-f0-9:]+$/i.test(value)) {
    return value.split(':').slice(0, 2).join(':') + ':****'
  }

  if (value.length <= 3) {
    return '***'
  }

  return value.replace(/^.{3}/, '***')
}

function displayHost (host, hideSensitive) {
  return hideSensitive ? maskHost(host) : (host || '')
}

function getMapValue (mapLike, key) {
  if (!mapLike) {
    return undefined
  }

  if (typeof mapLike.get === 'function') {
    return mapLike.get(key)
  }

  return mapLike[key]
}

function getType (bookmark) {
  return bookmark?.type || 'ssh'
}

function getDefaultPort (type) {
  return DEFAULT_PORTS[type] || ''
}

function getEndpoint (bookmark, hideSensitive = false) {
  const type = getType(bookmark)
  const host = bookmark?.host || bookmark?.path || bookmark?.url || ''
  const hostText = displayHost(host, hideSensitive)
  const port = bookmark?.port || getDefaultPort(type)

  if (!hostText) {
    return ''
  }

  if (bookmark?.url || bookmark?.path) {
    return hostText
  }

  return port ? `${hostText}:${port}` : hostText
}

function getAuthLabel (bookmark) {
  if (!bookmark) {
    return ''
  }

  if (bookmark.profile) {
    return 'profile'
  }

  if (bookmark.authType) {
    return bookmark.authType
  }

  if (bookmark.useSshAgent) {
    return 'agent'
  }

  return ''
}

function getSecurityState (bookmark) {
  if (!bookmark) {
    return 'unknown'
  }

  return bookmark.securityState ||
    bookmark.hostFingerprintState ||
    bookmark.hostKeyState ||
    'unknown'
}

function getLastConnectionTime (bookmark) {
  return bookmark?.lastConnectionTime ||
    bookmark?.lastConnectedAt ||
    bookmark?.lastConnectTime ||
    bookmark?.lastUseTime ||
    ''
}

function getBookmarkHostMeta (bookmark, options = {}) {
  const hideSensitive = Boolean(options.hideSensitive)
  const healthMeta = buildHostHealthMeta(bookmark, {
    showHealth: options.showHealth,
    now: options.now
  })
  const type = getType(bookmark)

  return {
    endpoint: getEndpoint(bookmark, hideSensitive),
    typeLabel: type.toUpperCase(),
    authLabel: getAuthLabel(bookmark),
    healthState: healthMeta.healthState,
    healthLabel: healthMeta.healthLabel,
    healthTitle: healthMeta.healthTitle,
    latencyLabel: healthMeta.latencyLabel,
    securityState: getSecurityState(bookmark),
    lastConnectionTime: healthMeta.lastConnectionTime || getLastConnectionTime(bookmark)
  }
}

function getGroupHostStats (group, groupTree, bookmarksMap, seen = new Set()) {
  if (!group || seen.has(group.id)) {
    return {
      hostCount: 0,
      sshCount: 0,
      groupCount: 0
    }
  }

  seen.add(group.id)

  const bookmarks = (group.bookmarkIds || [])
    .map(id => getMapValue(bookmarksMap, id))
    .filter(Boolean)

  const ownStats = bookmarks.reduce((memo, bookmark) => {
    memo.hostCount += 1
    if (getType(bookmark) === 'ssh') {
      memo.sshCount += 1
    }
    return memo
  }, {
    hostCount: 0,
    sshCount: 0,
    groupCount: 0
  })

  return (group.bookmarkGroupIds || []).reduce((memo, groupId) => {
    const child = getMapValue(groupTree, groupId)
    const childStats = getGroupHostStats(child, groupTree, bookmarksMap, seen)
    memo.hostCount += childStats.hostCount
    memo.sshCount += childStats.sshCount
    memo.groupCount += childStats.groupCount + (child ? 1 : 0)
    return memo
  }, ownStats)
}

function bookmarkMatchesKeyword (bookmark, keyword, options = {}) {
  const lowerKeyword = (keyword || '').trim().toLowerCase()
  if (!lowerKeyword) {
    return true
  }

  const hideSensitive = Boolean(options.hideSensitive)
  const meta = getBookmarkHostMeta(bookmark, { hideSensitive })
  const host = hideSensitive
    ? displayHost(bookmark?.host, true)
    : bookmark?.host

  const values = [
    bookmark?.title,
    bookmark?.description,
    bookmark?.username,
    host,
    bookmark?.url,
    bookmark?.path,
    meta.endpoint,
    meta.typeLabel,
    meta.authLabel
  ]

  return values.some(value => {
    return value &&
      String(value).toLowerCase().includes(lowerKeyword)
  })
}

module.exports = {
  SECRET_KEY_PATTERNS,
  isSensitiveKey,
  sanitizeBookmarkForExport,
  redactSecretText,
  buildSafeBookmarkExport,
  maskHost,
  getBookmarkHostMeta,
  getGroupHostStats,
  bookmarkMatchesKeyword
}
