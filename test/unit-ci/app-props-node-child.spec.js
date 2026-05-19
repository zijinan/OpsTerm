const test = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { resolve } = require('node:path')

test('app-props can load in a node child process without electron.app', () => {
  const appPath = resolve('temp', 'opsterm-app-props-appdata')
  const sshKeysPath = resolve('temp', 'opsterm-app-props-ssh')
  const script = `
    const props = require('./src/app/common/app-props')
    console.log(JSON.stringify({
      appPath: props.appPath,
      userDataPath: props.userDataPath,
      logsPath: props.logsPath,
      sshKeysPath: props.sshKeysPath,
      productName: props.productIdentity.productName
    }))
  `
  const result = spawnSync(process.execPath, ['-e', script], {
    cwd: resolve(__dirname, '..', '..'),
    env: {
      ...process.env,
      NODE_ENV: 'development',
      appPath,
      sshKeysPath
    },
    encoding: 'utf8'
  })

  assert.equal(result.status, 0, result.stderr)
  const props = JSON.parse(result.stdout)
  assert.equal(props.appPath, appPath)
  assert.equal(props.userDataPath, resolve(appPath, 'opsterm'))
  assert.equal(props.logsPath, resolve(appPath, 'opsterm', 'logs'))
  assert.equal(props.sshKeysPath, sshKeysPath)
  assert.equal(props.productName, 'OpsTerm')
})
