import { osResolve } from './resolve'
import { productIdentity } from './constants'

export default function () {
  return window.et.sessionLogPath || osResolve(window.store.appPath, productIdentity.dataDirName, 'session_logs')
}
