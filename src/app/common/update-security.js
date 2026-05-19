const crypto = require('crypto')
const fs = require('fs')

const ELECTERM_UPDATE_HOSTS = new Set([
  'electerm.html5beta.com',
  'electerm-mirror.html5beta.com'
])

const ELECTERM_REPO_PATHS = [
  '/electerm/electerm',
  '/github-zxdong262/electerm'
]

const SHA256_RE = /^[a-f0-9]{64}$/i

function assertTrustedUpdateUrl (url, label = 'update URL') {
  let parsed
  try {
    parsed = new URL(url)
  } catch (err) {
    throw new Error(`${label} is not a valid URL`)
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`${label} must use HTTPS`)
  }
  if (parsed.username || parsed.password) {
    throw new Error(`${label} must not include credentials`)
  }
  const host = parsed.hostname.toLowerCase()
  const pathname = parsed.pathname.toLowerCase()
  if (
    ELECTERM_UPDATE_HOSTS.has(host) ||
    ((host === 'github.com' || host === 'gitee.com' || host === 'raw.githubusercontent.com') &&
      ELECTERM_REPO_PATHS.some(p => pathname.includes(p)))
  ) {
    throw new Error(`${label} must not use the Electerm update channel`)
  }
  return parsed
}

function normalizeTrustedBaseUrls (urls = []) {
  if (!Array.isArray(urls)) {
    throw new Error('updateCheckBaseUrls must be an array')
  }
  return urls
    .filter(Boolean)
    .map((url) => {
      const parsed = assertTrustedUpdateUrl(url, 'update base URL')
      return parsed.toString().replace(/\/$/, '')
    })
}

function requireString (obj, key, label = key) {
  const value = obj?.[key]
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`update manifest ${label} is required`)
  }
  return value.trim()
}

function normalizeAsset (asset, index) {
  const name = requireString(asset, 'name', `asset[${index}].name`)
  const platform = requireString(asset, 'platform', `asset[${index}].platform`)
  const arch = requireString(asset, 'arch', `asset[${index}].arch`)
  const url = requireString(asset, 'url', `asset[${index}].url`)
  const sha256 = requireString(asset, 'sha256', `asset[${index}].sha256`).toLowerCase()
  const signature = requireString(asset, 'signature', `asset[${index}].signature`)
  assertTrustedUpdateUrl(url, `asset[${index}].url`)
  if (!SHA256_RE.test(sha256)) {
    throw new Error(`update manifest asset[${index}].sha256 must be a SHA256 hex digest`)
  }
  return {
    name,
    platform,
    arch,
    url,
    browser_download_url: url,
    sha256,
    signature,
    signatureAlgorithm: asset.signatureAlgorithm || 'ed25519-sha256',
    size: Number.isSafeInteger(asset.size) && asset.size > 0 ? asset.size : undefined
  }
}

function normalizeUpdateManifest (manifest) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('update manifest must be an object')
  }
  const version = requireString(manifest, 'version', 'version')
  const publishedAt = requireString(manifest, 'published_at', 'published_at')
  const assets = manifest.assets
  if (!Array.isArray(assets) || !assets.length) {
    throw new Error('update manifest assets must be a non-empty array')
  }
  const normalizedAssets = assets.map(normalizeAsset)
  return {
    version,
    tag_name: version.startsWith('v') ? version : `v${version}`,
    release: {
      body: typeof manifest.body === 'string' ? manifest.body : '',
      published_at: publishedAt,
      assets: normalizedAssets
    }
  }
}

function selectUpdateAsset (manifest, opts = {}) {
  const normalized = manifest.release ? manifest : normalizeUpdateManifest(manifest)
  const assets = normalized.release.assets
  const {
    platform = process.platform,
    arch = process.arch,
    installSrc
  } = opts
  return assets.find((asset) => {
    return asset.platform === platform &&
      asset.arch === arch &&
      (!installSrc || asset.name.endsWith(installSrc))
  })
}

function verifyAssetSignature (asset, publicKeys = []) {
  if (!Array.isArray(publicKeys) || !publicKeys.length) {
    throw new Error('update signature public key is not configured')
  }
  const signatureAlgorithm = asset.signatureAlgorithm || 'ed25519-sha256'
  if (signatureAlgorithm !== 'ed25519-sha256') {
    throw new Error(`unsupported update signature algorithm: ${signatureAlgorithm}`)
  }
  const payload = Buffer.from(asset.sha256.toLowerCase(), 'utf8')
  const signature = Buffer.from(asset.signature, 'base64')
  const ok = publicKeys.some((key) => {
    try {
      return crypto.verify(null, payload, key, signature)
    } catch (err) {
      return false
    }
  })
  if (!ok) {
    throw new Error('update package signature verification failed')
  }
}

function verifyDownloadedAsset (filePath, asset, publicKeys) {
  const actual = crypto.createHash('sha256')
    .update(fs.readFileSync(filePath))
    .digest('hex')
  if (actual !== asset.sha256.toLowerCase()) {
    throw new Error('update package SHA256 verification failed')
  }
  verifyAssetSignature(asset, publicKeys)
  return true
}

module.exports = {
  assertTrustedUpdateUrl,
  normalizeTrustedBaseUrls,
  normalizeUpdateManifest,
  selectUpdateAsset,
  verifyDownloadedAsset,
  verifyAssetSignature
}
