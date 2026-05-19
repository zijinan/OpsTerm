const test = require('node:test')
const assert = require('node:assert/strict')
process.env.NODE_ENV = 'development'

const defaultSetting = require('../../src/app/common/default-setting')
const runtimeConstants = require('../../src/app/common/runtime-constants')
const { getLang } = require('../../src/app/lib/locales')

test('OpsTerm 默认界面语言为简体中文', () => {
  assert.equal(runtimeConstants.defaultLang, 'zh_cn')
  assert.equal(defaultSetting.language, 'zh_cn')
  assert.equal('languageAI' in defaultSetting, false)
})

test('未设置语言时不会跟随系统语言回退到英文', () => {
  assert.equal(getLang({}, 'en_US', [{ id: 'en_us' }]), 'zh_cn')
})

test('已有英文配置会被规范为简体中文', () => {
  assert.equal(getLang({ language: 'en_us' }), 'zh_cn')
})
