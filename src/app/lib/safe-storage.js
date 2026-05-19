/**
 * Safe storage wrapper using Electron's safeStorage API.
 * Provides OS-level encryption:
 *   - macOS:   Keychain
 *   - Windows: DPAPI (Data Protection API, bound to current user account)
 *   - Linux:   libsecret / gnome-keyring
 *
 * Encrypted values are stored as base64 strings prefixed with SAFE_PREFIX so
 * they can be distinguished from plain-text or legacy-encrypted values.
 * Encryption must be available and backed by the OS/keyring. This module fails
 * closed instead of silently returning plaintext.
 */

const SAFE_PREFIX = 'v2:safe:'
const UNSAFE_BACKENDS = new Set(['basic_text'])

let _ss = null

function getSS () {
  if (_ss === null) {
    try {
      const { safeStorage } = require('electron')
      _ss = safeStorage
    } catch (_) {
      _ss = undefined
    }
  }
  return _ss
}

function getBackend (ss) {
  if (!ss || typeof ss.getSelectedStorageBackend !== 'function') {
    return ''
  }
  try {
    return ss.getSelectedStorageBackend() || ''
  } catch (_) {
    return ''
  }
}

function getSafeStorageStatus () {
  const ss = getSS()
  if (!ss) {
    return {
      available: false,
      backend: '',
      reason: 'Electron safeStorage is unavailable'
    }
  }

  const backend = getBackend(ss)
  if (typeof ss.isEncryptionAvailable === 'function' && !ss.isEncryptionAvailable()) {
    return {
      available: false,
      backend,
      reason: 'Electron safeStorage encryption is unavailable'
    }
  }

  if (UNSAFE_BACKENDS.has(backend)) {
    return {
      available: false,
      backend,
      reason: `Electron safeStorage selected unsafe backend: ${backend}`
    }
  }

  return {
    available: true,
    backend,
    reason: ''
  }
}

function requireSafeStorage () {
  const status = getSafeStorageStatus()
  if (!status.available) {
    throw new Error(`Safe storage is unavailable: ${status.reason}`)
  }
  return getSS()
}

/**
 * Encrypt a string using the OS-level secure storage.
 * Throws when safeStorage is unavailable or unsafe.
 * @param {string} str
 * @returns {string}
 */
exports.safeEncrypt = function (str) {
  if (typeof str !== 'string' || !str) return str
  const ss = requireSafeStorage()
  try {
    const buf = ss.encryptString(str)
    return SAFE_PREFIX + buf.toString('base64')
  } catch (e) {
    throw new Error(`Safe storage encryption failed: ${e.message}`)
  }
}

/**
 * Decrypt a string that was encrypted with safeEncrypt.
 * Returns the original string unchanged when it was not produced by safeEncrypt.
 * Throws when an encrypted value cannot be decrypted because safeStorage is
 * unavailable or unsafe.
 * @param {string} str
 * @returns {string}
 */
exports.safeDecrypt = function (str) {
  if (typeof str !== 'string' || !str) return str
  if (!str.startsWith(SAFE_PREFIX)) return str
  const ss = requireSafeStorage()
  try {
    const base64 = str.slice(SAFE_PREFIX.length)
    const buf = Buffer.from(base64, 'base64')
    return ss.decryptString(buf)
  } catch (e) {
    throw new Error(`Safe storage decryption failed: ${e.message}`)
  }
}

exports.getSafeStorageStatus = getSafeStorageStatus
exports.requireSafeStorage = requireSafeStorage
exports.SAFE_PREFIX = SAFE_PREFIX
