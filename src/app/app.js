/**
 * app entry
 */
const { applyAppIdentity } = require('./common/app-identity')
const { productIdentity } = require('./common/product-identity')

applyAppIdentity()

const log = require('./common/log')
const { createApp } = require('./lib/create-app')
const globalState = require('./lib/glob-state')

globalState.set('initTime', Date.now())

log.debug(`${productIdentity.productName} start`)

const app = createApp()
globalState.set('app', app)
