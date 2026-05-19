/**
 * server init script
 */

const createChildServer = require('../server/child-process')
const globalState = require('./glob-state')

module.exports = async (config, env, sysLocale) => {
  return new Promise((resolve, reject) => {
    let settled = false
    const done = (fn, value) => {
      if (settled) {
        return
      }
      settled = true
      fn(value)
    }
    const child = createChildServer(config, env, sysLocale)
    child.on('exit', (code, signal) => {
      globalState.set('childPid', null)
      done(
        reject,
        new Error(`local server exited before ready, code=${code}, signal=${signal}`)
      )
    })
    child.on('error', (error) => {
      globalState.set('childPid', null)
      done(reject, error)
    })
    globalState.set('childPid', child.pid)
    child.on('message', (m) => {
      if (m && m.serverInited) {
        done(resolve, child)
      }
    })
  })
}
