const test = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {
  assertTrustedUpdateUrl,
  normalizeTrustedBaseUrls,
  normalizeUpdateManifest,
  selectUpdateAsset,
  verifyDownloadedAsset
} = require('../../src/app/common/update-security')

function signedAsset (payload, opts = {}) {
  const {
    publicKey,
    privateKey
  } = crypto.generateKeyPairSync('ed25519')
  const sha256 = crypto.createHash('sha256').update(payload).digest('hex')
  const signature = crypto.sign(null, Buffer.from(sha256, 'utf8'), privateKey).toString('base64')
  return {
    publicKey: publicKey.export({ type: 'spki', format: 'pem' }),
    asset: {
      name: opts.name || 'OpsTerm-3.9.26-win-x64.tar.gz',
      platform: opts.platform || process.platform,
      arch: opts.arch || process.arch,
      url: opts.url || 'https://updates.example.com/opsterm/OpsTerm-3.9.26-win-x64.tar.gz',
      sha256,
      signature,
      size: payload.length
    }
  }
}

test('update source policy rejects non-HTTPS and Electerm channels', () => {
  assert.throws(
    () => assertTrustedUpdateUrl('http://updates.example.com/opsterm/release.json'),
    /HTTPS/
  )
  assert.throws(
    () => assertTrustedUpdateUrl('https://electerm.html5beta.com/version.html'),
    /Electerm update channel/
  )
  assert.throws(
    () => assertTrustedUpdateUrl('https://github.com/electerm/electerm/releases/latest'),
    /Electerm update channel/
  )
  assert.deepEqual(
    normalizeTrustedBaseUrls(['https://updates.example.com/opsterm/']),
    ['https://updates.example.com/opsterm']
  )
})

test('update manifest requires platform, arch, SHA256 and signature for assets', () => {
  const { asset } = signedAsset(Buffer.from('payload'))
  const manifest = normalizeUpdateManifest({
    version: '3.9.26',
    published_at: '2026-05-18T10:00:00.000Z',
    body: 'release notes',
    assets: [asset]
  })
  assert.equal(manifest.tag_name, 'v3.9.26')
  assert.equal(manifest.release.assets[0].sha256, asset.sha256)
  assert.equal(selectUpdateAsset(manifest, {
    platform: process.platform,
    arch: process.arch
  }).name, asset.name)

  assert.throws(
    () => normalizeUpdateManifest({
      version: '3.9.26',
      published_at: '2026-05-18T10:00:00.000Z',
      assets: [{
        ...asset,
        sha256: 'bad'
      }]
    }),
    /SHA256/
  )
  assert.throws(
    () => normalizeUpdateManifest({
      version: '3.9.26',
      published_at: '2026-05-18T10:00:00.000Z',
      assets: [{
        ...asset,
        signature: ''
      }]
    }),
    /signature/
  )
})

test('downloaded update package must match SHA256 and Ed25519 signature', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'opsterm-update-security-'))
  const file = path.join(dir, 'update.tar.gz')
  const payload = Buffer.from('trusted update package')
  fs.writeFileSync(file, payload)
  try {
    const {
      asset,
      publicKey
    } = signedAsset(payload)
    assert.equal(verifyDownloadedAsset(file, asset, [publicKey]), true)

    assert.throws(
      () => verifyDownloadedAsset(file, {
        ...asset,
        sha256: '0'.repeat(64)
      }, [publicKey]),
      /SHA256/
    )

    const other = signedAsset(Buffer.from('different payload'))
    assert.throws(
      () => verifyDownloadedAsset(file, {
        ...asset,
        signature: other.asset.signature
      }, [publicKey]),
      /signature/
    )

    assert.throws(
      () => verifyDownloadedAsset(file, asset, []),
      /public key/
    )
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
