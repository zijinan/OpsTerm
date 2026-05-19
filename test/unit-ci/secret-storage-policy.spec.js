const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')

const {
  getSafeStorageStatus,
  safeEncrypt
} = require('../../src/app/lib/safe-storage')
const { createDb } = require('../../src/app/lib/sqlite')
const { CREDENTIAL_REF_PREFIX } = require('../../src/app/common/credential-ref')

function makeTmpDir () {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'opsterm-secret-policy-'))
}

const encOpts = {
  enc: value => Buffer.from(value, 'utf8').toString('base64'),
  dec: value => Buffer.from(value, 'base64').toString('utf8')
}

function createMemoryCredentialStore () {
  const values = new Map()
  return {
    get: ref => values.get(ref) || '',
    set: (ref, value) => {
      if (value) {
        values.set(ref, value)
      } else {
        values.delete(ref)
      }
    },
    remove: ref => values.delete(ref),
    has: ref => values.has(ref),
    size: () => values.size
  }
}

function readStoredRow (dbPath, table, id) {
  const rawDb = new DatabaseSync(dbPath)
  try {
    return rawDb
      .prepare(`SELECT data FROM \`${table}\` WHERE _id = ? LIMIT 1`)
      .get(id)
  } finally {
    rawDb.close()
  }
}

test('safe storage fails closed when OS keyring encryption is unavailable', () => {
  const status = getSafeStorageStatus()
  if (status.available) {
    return
  }

  assert.throws(
    () => safeEncrypt('do-not-store-plaintext'),
    /Safe storage is unavailable/
  )
})

test('bookmark secrets are encrypted on insert, update and removable from the database', async () => {
  const tmpDir = makeTmpDir()
  const credentialStore = createMemoryCredentialStore()
  let db
  try {
    db = createDb(tmpDir, 'testuser', {
      ...encOpts,
      credentialStore
    })
    const dbPath = path.join(tmpDir, 'opsterm', 'users', 'testuser', 'opsterm.db')
    const inserted = await db.dbAction('bookmarks', 'insert', {
      host: 'db.internal',
      password: 'first-password',
      privateKey: 'first-private-key',
      passphrase: 'first-passphrase'
    })

    let raw = fs.readFileSync(dbPath, 'latin1')
    assert.equal(raw.includes('first-password'), false)
    assert.equal(raw.includes('first-private-key'), false)
    assert.equal(raw.includes('first-passphrase'), false)

    await db.dbAction('bookmarks', 'update', {
      _id: inserted._id
    }, {
      $set: {
        host: 'db.internal',
        password: 'second-password',
        privateKey: 'second-private-key',
        passphrase: 'second-passphrase'
      }
    })
    const found = await db.dbAction('bookmarks', 'findOne', {
      _id: inserted._id
    })
    assert.equal(found.password, 'second-password')

    raw = fs.readFileSync(dbPath, 'latin1')
    assert.equal(raw.includes('first-password'), false)
    assert.equal(raw.includes('second-password'), false)
    assert.equal(raw.includes('second-private-key'), false)
    assert.equal(raw.includes('second-passphrase'), false)

    await db.dbAction('bookmarks', 'remove', {
      _id: inserted._id
    })
    assert.equal(await db.dbAction('bookmarks', 'findOne', {
      _id: inserted._id
    }), null)
    assert.equal(credentialStore.size(), 0)
  } finally {
    if (db && typeof db.close === 'function') {
      db.close()
    }
    fs.rmSync(tmpDir, {
      recursive: true,
      force: true
    })
  }
})

test('bookmark and profile records store credentialRef instead of plaintext credentials', async () => {
  const tmpDir = makeTmpDir()
  const credentialStore = createMemoryCredentialStore()
  let db
  try {
    db = createDb(tmpDir, 'testuser', {
      credentialStore
    })
    const dbPath = path.join(tmpDir, 'opsterm', 'users', 'testuser', 'opsterm.db')
    const bookmark = await db.dbAction('bookmarks', 'insert', {
      host: 'prod.internal',
      port: 22,
      username: 'ops',
      authType: 'password',
      password: 'prod-password',
      privateKey: 'prod-private-key',
      passphrase: 'prod-passphrase',
      connectionHoppings: [{
        host: 'jump.internal',
        username: 'jump',
        password: 'jump-password'
      }]
    })
    const profile = await db.dbAction('profiles', 'insert', {
      name: 'shared-profile',
      password: 'profile-password',
      privateKey: 'profile-private-key',
      passphrase: 'profile-passphrase',
      ftp: {
        user: 'ftp-user',
        password: 'ftp-password'
      }
    })

    const rawBookmark = readStoredRow(dbPath, 'bookmarks', bookmark._id)
    const rawProfile = readStoredRow(dbPath, 'profiles', profile._id)
    const storedBookmark = JSON.parse(rawBookmark.data)
    const storedProfile = JSON.parse(rawProfile.data)
    const storedText = JSON.stringify([storedBookmark, storedProfile])

    assert.equal(storedText.includes('prod-password'), false)
    assert.equal(storedText.includes('prod-private-key'), false)
    assert.equal(storedText.includes('jump-password'), false)
    assert.equal(storedText.includes('profile-password'), false)
    assert.equal(Object.hasOwn(storedBookmark, 'password'), false)
    assert.equal(Object.hasOwn(storedBookmark, 'privateKey'), false)
    assert.equal(Object.hasOwn(storedBookmark, 'passphrase'), false)
    assert.equal(Object.hasOwn(storedBookmark.connectionHoppings[0], 'password'), false)
    assert.match(storedBookmark.credentialRef.password, new RegExp(`^${CREDENTIAL_REF_PREFIX}`))
    assert.match(storedBookmark.connectionHoppings[0].credentialRef.password, new RegExp(`^${CREDENTIAL_REF_PREFIX}`))
    assert.match(storedProfile.credentialRef.password, new RegExp(`^${CREDENTIAL_REF_PREFIX}`))
    assert.match(storedProfile.ftp.credentialRef.password, new RegExp(`^${CREDENTIAL_REF_PREFIX}`))

    const foundBookmark = await db.dbAction('bookmarks', 'findOne', {
      _id: bookmark._id
    })
    const foundProfile = await db.dbAction('profiles', 'findOne', {
      _id: profile._id
    })

    assert.equal(foundBookmark.host, 'prod.internal')
    assert.equal(foundBookmark.password, 'prod-password')
    assert.equal(foundBookmark.privateKey, 'prod-private-key')
    assert.equal(foundBookmark.passphrase, 'prod-passphrase')
    assert.equal(foundBookmark.connectionHoppings[0].password, 'jump-password')
    assert.equal(foundProfile.password, 'profile-password')
    assert.equal(foundProfile.ftp.password, 'ftp-password')
  } finally {
    if (db && typeof db.close === 'function') {
      db.close()
    }
    fs.rmSync(tmpDir, {
      recursive: true,
      force: true
    })
  }
})

test('legacy plaintext bookmark credentials migrate to credentialRef on read', async () => {
  const tmpDir = makeTmpDir()
  const credentialStore = createMemoryCredentialStore()
  let db
  try {
    db = createDb(tmpDir, 'testuser', {
      credentialStore
    })
    const dbPath = path.join(tmpDir, 'opsterm', 'users', 'testuser', 'opsterm.db')
    const id = 'legacy-bookmark'
    const rawDb = new DatabaseSync(dbPath)
    try {
      rawDb
        .prepare('INSERT OR REPLACE INTO `bookmarks` (_id, data) VALUES (?, ?)')
        .run(id, JSON.stringify({
          host: 'legacy.internal',
          username: 'root',
          password: 'legacy-password'
        }))
    } finally {
      rawDb.close()
    }

    const found = await db.dbAction('bookmarks', 'findOne', {
      _id: id
    })
    assert.equal(found.password, 'legacy-password')

    const rawRow = readStoredRow(dbPath, 'bookmarks', id)
    const stored = JSON.parse(rawRow.data)
    assert.equal(Object.hasOwn(stored, 'password'), false)
    assert.equal(JSON.stringify(stored).includes('legacy-password'), false)
    assert.match(stored.credentialRef.password, new RegExp(`^${CREDENTIAL_REF_PREFIX}`))
    assert.equal(credentialStore.has(stored.credentialRef.password), true)
  } finally {
    if (db && typeof db.close === 'function') {
      db.close()
    }
    fs.rmSync(tmpDir, {
      recursive: true,
      force: true
    })
  }
})
