const PROTECTED_REMOTE_PATHS = [
  '/',
  '/bin',
  '/boot',
  '/dev',
  '/etc',
  '/home',
  '/lib',
  '/lib64',
  '/opt',
  '/proc',
  '/root',
  '/sbin',
  '/sys',
  '/usr',
  '/var'
]

function toPathText (value) {
  return typeof value === 'string'
    ? value.trim()
    : ''
}

function normalizeRemotePath (path) {
  let value = toPathText(path).replace(/\\/g, '/')
  if (!value) {
    return ''
  }

  value = value.replace(/\/+/g, '/')
  const driveMatch = value.match(/^([a-zA-Z]:)(\/|$)/)
  const drive = driveMatch ? driveMatch[1] : ''
  const rawPath = drive
    ? value.slice(drive.length).replace(/^\//, '')
    : value
  const absolute = Boolean(drive) || rawPath.startsWith('/')
  const parts = []

  rawPath.split('/').forEach(part => {
    if (!part || part === '.') {
      return
    }
    if (part === '..') {
      if (parts.length && parts[parts.length - 1] !== '..') {
        parts.pop()
      } else if (!absolute) {
        parts.push(part)
      }
      return
    }
    parts.push(part)
  })

  if (drive) {
    return drive + '/' + parts.join('/')
  }

  if (absolute) {
    return '/' + parts.join('/')
  }

  return parts.join('/')
}

function resolveRemotePath (basePath, name) {
  const base = normalizeRemotePath(basePath)
  const fileName = toPathText(name)

  if (!fileName) {
    return base
  }

  if (fileName.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(fileName)) {
    return normalizeRemotePath(fileName)
  }

  if (!base || base === '/') {
    return normalizeRemotePath('/' + fileName)
  }

  return normalizeRemotePath(base + '/' + fileName)
}

function isRootLikePath (path) {
  const value = normalizeRemotePath(path)
  return !value ||
    value === '/' ||
    /^[a-zA-Z]:\/?$/.test(value)
}

function isProtectedRemotePath (path) {
  const value = normalizeRemotePath(path).toLowerCase()
  return PROTECTED_REMOTE_PATHS.includes(value)
}

function isRemoteFile (file) {
  return file && file.type === 'remote'
}

function getSftpDeleteTargetPath (file) {
  if (!file) {
    return ''
  }
  return resolveRemotePath(file.path, file.name)
}

function uniqueList (items) {
  return [...new Set(items.filter(Boolean))]
}

function buildSftpDeleteRisk (files = []) {
  const remoteFiles = (files || []).filter(isRemoteFile)
  const targets = remoteFiles.map(file => {
    return {
      file,
      path: getSftpDeleteTargetPath(file)
    }
  })
  const blockedPaths = uniqueList(
    targets
      .filter(item => isRootLikePath(item.path))
      .map(item => item.path || '[empty]')
  )
  const protectedPaths = uniqueList(
    targets
      .filter(item => isProtectedRemotePath(item.path))
      .map(item => item.path)
  )
  const recursivePaths = uniqueList(
    targets
      .filter(item => item.file.isDirectory)
      .map(item => item.path)
  )
  const reasons = []

  if (blockedPaths.length) {
    reasons.push('empty-or-root-path')
  }
  if (protectedPaths.length) {
    reasons.push('protected-directory')
  }
  if (recursivePaths.length) {
    reasons.push('recursive-directory')
  }

  return {
    hasRemoteFiles: remoteFiles.length > 0,
    risky: reasons.length > 0,
    blocked: blockedPaths.length > 0,
    requiresExtraConfirm: protectedPaths.length > 0 || recursivePaths.length > 0,
    reasons,
    paths: uniqueList(targets.map(item => item.path)),
    blockedPaths,
    protectedPaths,
    recursivePaths
  }
}

function isEmptyPathInput (path) {
  return !toPathText(path)
}

module.exports = {
  PROTECTED_REMOTE_PATHS,
  normalizeRemotePath,
  resolveRemotePath,
  isRootLikePath,
  isProtectedRemotePath,
  getSftpDeleteTargetPath,
  buildSftpDeleteRisk,
  isEmptyPathInput
}
