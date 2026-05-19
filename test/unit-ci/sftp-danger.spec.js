const test = require('node:test')
const assert = require('node:assert/strict')
const {
  buildSftpDeleteRisk,
  getSftpDeleteTargetPath,
  isEmptyPathInput,
  isProtectedRemotePath,
  isRootLikePath,
  normalizeRemotePath
} = require('../../src/client/components/sftp/sftp-danger')

function remoteFile (overrides = {}) {
  return {
    type: 'remote',
    path: '/home/deploy',
    name: 'release.log',
    isDirectory: false,
    ...overrides
  }
}

test('normalizes remote delete targets consistently', () => {
  assert.equal(normalizeRemotePath('/var//log///'), '/var/log')
  assert.equal(normalizeRemotePath('/home/deploy/../..'), '/')
  assert.equal(getSftpDeleteTargetPath(remoteFile({
    path: '/var/log/',
    name: 'app.log'
  })), '/var/log/app.log')
  assert.equal(getSftpDeleteTargetPath(remoteFile({
    path: '/',
    name: 'etc'
  })), '/etc')
})

test('detects empty and root-like remote paths as blocked delete targets', () => {
  assert.equal(isEmptyPathInput('  '), true)
  assert.equal(isRootLikePath('/'), true)
  assert.equal(isRootLikePath('C:/'), true)

  const risk = buildSftpDeleteRisk([
    remoteFile({
      path: '/',
      name: ''
    })
  ])

  assert.equal(risk.blocked, true)
  assert.equal(risk.risky, true)
  assert.deepEqual(risk.reasons, ['empty-or-root-path', 'protected-directory'])
  assert.deepEqual(risk.blockedPaths, ['/'])
})

test('flags protected key directories and recursive directory deletes', () => {
  assert.equal(isProtectedRemotePath('/etc'), true)
  assert.equal(isProtectedRemotePath('/home/deploy'), false)

  const risk = buildSftpDeleteRisk([
    remoteFile({
      path: '/',
      name: 'etc',
      isDirectory: true
    }),
    remoteFile({
      path: '/home/deploy',
      name: 'logs',
      isDirectory: true
    })
  ])

  assert.equal(risk.blocked, false)
  assert.equal(risk.requiresExtraConfirm, true)
  assert.deepEqual(risk.protectedPaths, ['/etc'])
  assert.deepEqual(risk.recursivePaths, ['/etc', '/home/deploy/logs'])
})

test('does not flag ordinary remote file deletes or local files', () => {
  const risk = buildSftpDeleteRisk([
    remoteFile(),
    {
      type: 'local',
      path: 'C:/tmp',
      name: 'local.txt',
      isDirectory: false
    }
  ])

  assert.equal(risk.risky, false)
  assert.equal(risk.requiresExtraConfirm, false)
  assert.deepEqual(risk.paths, ['/home/deploy/release.log'])
})
