const SECRET_FIELDS = Object.freeze([
  'password',
  'privateKey',
  'passphrase'
])

const PROTECTED_CREDENTIAL_DB_NAMES = Object.freeze([
  'bookmarks',
  'profiles'
])

const CREDENTIAL_REF_PREFIX = 'opsterm-credential:'
const CREDENTIAL_REF_VERSION = 'v1'

function isPlainObject (value) {
  return value && typeof value === 'object' && !Array.isArray(value)
}

function cloneRecord (record) {
  return JSON.parse(JSON.stringify(record || {}))
}

function base64UrlEncode (value) {
  return Buffer.from(String(value), 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

function isCredentialRef (value) {
  return typeof value === 'string' && value.startsWith(CREDENTIAL_REF_PREFIX)
}

function shouldProtectCredentials (dbName) {
  return PROTECTED_CREDENTIAL_DB_NAMES.includes(dbName)
}

function makeCredentialRef ({
  dbName,
  recordId,
  path
}) {
  const encodedDb = encodeURIComponent(dbName)
  const encodedId = encodeURIComponent(recordId)
  const encodedPath = base64UrlEncode((path || []).join('.'))
  return `${CREDENTIAL_REF_PREFIX}${CREDENTIAL_REF_VERSION}:${encodedDb}:${encodedId}:${encodedPath}`
}

function getCredentialRefBucket (node) {
  return isPlainObject(node.credentialRef)
    ? { ...node.credentialRef }
    : {}
}

function walkRecord (node, visitor, path = []) {
  if (!node || typeof node !== 'object') {
    return
  }
  if (Array.isArray(node)) {
    node.forEach((item, index) => walkRecord(item, visitor, path.concat(String(index))))
    return
  }

  visitor(node, path)
  Object.keys(node).forEach(key => {
    if (key === 'credentialRef') {
      return
    }
    walkRecord(node[key], visitor, path.concat(key))
  })
}

function prepareCredentialRecordForStorage (record, {
  dbName,
  credentialStore
} = {}) {
  if (!shouldProtectCredentials(dbName) || !credentialStore) {
    return cloneRecord(record)
  }

  const output = cloneRecord(record)
  const recordId = output._id || output.id
  if (!recordId) {
    throw new Error(`Cannot create credentialRef for ${dbName} without record id`)
  }

  walkRecord(output, (node, path) => {
    const refs = getCredentialRefBucket(node)
    let refsChanged = false

    SECRET_FIELDS.forEach(field => {
      if (!Object.prototype.hasOwnProperty.call(node, field)) {
        return
      }

      const value = node[field]
      const existingRef = isCredentialRef(refs[field]) ? refs[field] : ''
      if (typeof value === 'string' && value && !isCredentialRef(value)) {
        const ref = existingRef || makeCredentialRef({
          dbName,
          recordId,
          path: path.concat(field)
        })
        credentialStore.set(ref, value)
        refs[field] = ref
        refsChanged = true
      } else if (isCredentialRef(value)) {
        refs[field] = value
        refsChanged = true
      } else {
        if (existingRef && typeof credentialStore.remove === 'function') {
          credentialStore.remove(existingRef)
        }
        if (Object.prototype.hasOwnProperty.call(refs, field)) {
          delete refs[field]
          refsChanged = true
        }
      }
      delete node[field]
    })

    if (Object.keys(refs).length) {
      node.credentialRef = refs
    } else if (refsChanged && Object.prototype.hasOwnProperty.call(node, 'credentialRef')) {
      delete node.credentialRef
    }
  })

  return output
}

function resolveCredentialRecordForRuntime (record, {
  dbName,
  credentialStore
} = {}) {
  if (!shouldProtectCredentials(dbName) || !credentialStore) {
    return cloneRecord(record)
  }

  const output = cloneRecord(record)
  walkRecord(output, (node) => {
    const refs = getCredentialRefBucket(node)
    SECRET_FIELDS.forEach(field => {
      const ref = refs[field]
      if (!isCredentialRef(ref) || Object.prototype.hasOwnProperty.call(node, field)) {
        return
      }
      const value = credentialStore.get(ref)
      if (typeof value === 'string' && value) {
        node[field] = value
      }
    })
  })
  return output
}

function hasPlainCredentialFields (record) {
  let found = false
  walkRecord(record, (node) => {
    if (found) {
      return
    }
    found = SECRET_FIELDS.some(field => {
      const value = node[field]
      return typeof value === 'string' && value && !isCredentialRef(value)
    })
  })
  return found
}

function collectCredentialRefs (record) {
  const refs = []
  walkRecord(record, (node) => {
    if (!isPlainObject(node.credentialRef)) {
      return
    }
    SECRET_FIELDS.forEach(field => {
      const ref = node.credentialRef[field]
      if (isCredentialRef(ref)) {
        refs.push(ref)
      }
    })
  })
  return [...new Set(refs)]
}

function removeCredentialRecord (record, {
  dbName,
  credentialStore
} = {}) {
  if (!shouldProtectCredentials(dbName) || !credentialStore || typeof credentialStore.remove !== 'function') {
    return
  }
  collectCredentialRefs(record).forEach(ref => credentialStore.remove(ref))
}

module.exports = {
  CREDENTIAL_REF_PREFIX,
  SECRET_FIELDS,
  PROTECTED_CREDENTIAL_DB_NAMES,
  collectCredentialRefs,
  hasPlainCredentialFields,
  isCredentialRef,
  makeCredentialRef,
  prepareCredentialRecordForStorage,
  removeCredentialRecord,
  resolveCredentialRecordForRuntime,
  shouldProtectCredentials
}
