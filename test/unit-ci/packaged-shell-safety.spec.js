const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const repoRoot = path.resolve(__dirname, '../..')
const fileServerPath = path.join(repoRoot, 'src/app/lib/file-server.js')
const createWindowPath = path.join(repoRoot, 'src/app/lib/create-window.js')
const errorWrapperPath = path.join(repoRoot, 'src/client/components/main/error-wrapper.jsx')
const errorPage = require('../../src/app/lib/error-page')

test('打包本地资源禁用长缓存并在启动时清理 HTTP 缓存', () => {
  const fileServer = fs.readFileSync(fileServerPath, 'utf8')
  assert.match(fileServer, /Cache-Control/)
  assert.match(fileServer, /no-store/)
  assert.match(fileServer, /maxAge:\s*0/)

  const createWindow = fs.readFileSync(createWindowPath, 'utf8')
  assert.match(createWindow, /clearCache/)
  assert.match(createWindow, /Date\.now\(\)/)
})

test('兜底错误页使用中文且不再加载 Electerm 远程二维码', () => {
  const html = errorPage(30975)
  assert.match(html, /OpsTerm 本地服务连接失败/)
  assert.match(html, /建议的解决方法/)
  assert.equal(/electerm-wechat-group-qr/i.test(html), false)
  assert.equal(/zxdong@gmail\.com/i.test(html), false)
  assert.equal(/Connection Issue Detected/i.test(html), false)

  const errorWrapper = fs.readFileSync(errorWrapperPath, 'utf8')
  assert.match(errorWrapper, /页面加载出错/)
  assert.match(errorWrapper, /排查信息/)
  assert.equal(/electerm-wechat-group-qr/i.test(errorWrapper), false)
  assert.equal(/zxdong@gmail\.com/i.test(errorWrapper), false)
})
