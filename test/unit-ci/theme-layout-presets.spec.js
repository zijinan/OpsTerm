const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const dbDefaults = require('../../src/app/upgrade/db-defaults')
const configDefault = require('../../src/app/common/config-default')
const defaultSetting = require('../../src/app/common/default-setting')

const repoRoot = path.resolve(__dirname, '../..')
const themeDefaultsPath = path.join(repoRoot, 'src/client/common/theme-defaults.js')
const storePath = path.join(repoRoot, 'src/client/store/store.js')
const uiThemeStorePath = path.join(repoRoot, 'src/client/store/ui-theme.js')
const cssOverwritePath = path.join(repoRoot, 'src/client/components/bg/css-overwrite.jsx')
const customCssPath = path.join(repoRoot, 'src/client/components/bg/custom-css.jsx')
const settingCommonPath = path.join(repoRoot, 'src/client/components/setting-panel/setting-common.jsx')
const settingTerminalPath = path.join(repoRoot, 'src/client/components/setting-panel/setting-terminal.jsx')
const terminalBgConfigPath = path.join(repoRoot, 'src/client/components/setting-panel/terminal-bg-config.jsx')

const terminalThemes = dbDefaults.find(item => item.db === 'terminalThemes').data
const darkThemeIds = ['default', 'opstermFocusDark', 'opstermHighContrastDark']
const requiredDesignTokens = [
  'background',
  'surface',
  'surfaceElevated',
  'borderSubtle',
  'textPrimary',
  'textSecondary',
  'accent',
  'accentGlow',
  'danger',
  'warning',
  'success'
]
const ansiReadableKeys = [
  'foreground',
  'red',
  'green',
  'yellow',
  'blue',
  'magenta',
  'cyan',
  'white',
  'brightBlack',
  'brightRed',
  'brightGreen',
  'brightYellow',
  'brightBlue',
  'brightMagenta',
  'brightCyan',
  'brightWhite'
]

function hexToRgb (hex) {
  const value = hex.replace('#', '')
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16)
  }
}

function channelToLinear (channel) {
  const value = channel / 255
  return value <= 0.03928
    ? value / 12.92
    : Math.pow((value + 0.055) / 1.055, 2.4)
}

function luminance (hex) {
  const { r, g, b } = hexToRgb(hex)
  return 0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
}

function contrastRatio (fg, bg) {
  const first = luminance(fg)
  const second = luminance(bg)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)
  return (lighter + 0.05) / (darker + 0.05)
}

function walkValues (value, visitor) {
  if (Array.isArray(value)) {
    value.forEach(item => walkValues(item, visitor))
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach(item => walkValues(item, visitor))
  } else {
    visitor(value)
  }
}

test('内置主题预设保持本地资源、只读并具备终端可读对比度', () => {
  for (const id of darkThemeIds) {
    const theme = terminalThemes.find(item => item._id === id)
    assert.ok(theme, `missing theme ${id}`)
    assert.equal(theme.type, 'builtin')
    assert.equal(theme.readonly, true)

    const background = theme.themeConfig.background
    for (const key of ansiReadableKeys) {
      const ratio = contrastRatio(theme.themeConfig[key], background)
      assert.ok(
        ratio >= 3,
        `${id}.${key} contrast ${ratio.toFixed(2)} is too low`
      )
    }

    walkValues(theme, value => {
      if (typeof value !== 'string') {
        return
      }
      assert.equal(/https?:\/\//i.test(value), false, `${id} has remote URL`)
      assert.equal(/@import/i.test(value), false, `${id} has CSS import`)
      assert.equal(/url\s*\(/i.test(value), false, `${id} has CSS url()`)
    })
  }
})

test('主题系统提供必需 design token 并默认使用 Dark Pro', () => {
  const namesById = Object.fromEntries(terminalThemes.map(item => [item._id, item.name]))

  assert.equal(configDefault.theme, 'default')
  assert.equal(namesById.default, 'Dark Pro')
  assert.equal(namesById.opstermFocusDark, 'Midnight Neon')
  assert.equal(namesById.defaultLight, 'Light Clean')

  for (const theme of terminalThemes) {
    for (const token of requiredDesignTokens) {
      assert.ok(
        theme.uiThemeConfig[token],
        `${theme._id} missing ui token ${token}`
      )
    }
  }

  const themeDefaults = fs.readFileSync(themeDefaultsPath, 'utf8')
  assert.match(themeDefaults, /export const designTokenKeys/)
  for (const token of requiredDesignTokens) {
    assert.match(themeDefaults, new RegExp(`'${token}'`))
  }

  const uiThemeStore = fs.readFileSync(uiThemeStorePath, 'utf8')
  assert.match(uiThemeStore, /normalizeUiThemeConfig/)
  assert.match(uiThemeStore, /designTokenKeys/)

  const store = fs.readFileSync(storePath, 'utf8')
  assert.match(store, /colorPrimary: themeConf\.accent \|\| themeConf\.primary/)
  assert.match(store, /colorError: themeConf\.danger \|\| themeConf\.error/)
  assert.match(store, /colorWarning: themeConf\.warning \|\| themeConf\.warn/)
})

test('默认主题和布局保持兼容，终端背景纹理不默认覆盖终端', () => {
  assert.equal(configDefault.theme, 'default')
  assert.equal(defaultSetting.layoutPreset, 'opsWorkbench')
  assert.equal(defaultSetting.terminalBackgroundImagePath, '')
  assert.ok(defaultSetting.terminalBackgroundFilterOpacity <= 0.12)

  const cssOverwrite = fs.readFileSync(cssOverwritePath, 'utf8')
  assert.equal(
    cssOverwrite.includes('background-image: url("./images/dark-tech-background.png")'),
    false
  )
})

test('客户端主题和背景入口暴露安全提示与本地预设', () => {
  const themeDefaults = fs.readFileSync(themeDefaultsPath, 'utf8')
  assert.match(themeDefaults, /opstermFocusDark/)
  assert.match(themeDefaults, /opstermHighContrastDark/)
  assert.match(themeDefaults, /Light Clean/)

  const customCss = fs.readFileSync(customCssPath, 'utf8')
  assert.match(customCss, /sanitizeCustomCss/)
  assert.match(customCss, /@import/)
  assert.match(customCss, /\(\?:https\?:\)\?\\\/\\\//)

  const settingCommon = fs.readFileSync(settingCommonPath, 'utf8')
  assert.match(settingCommon, /请勿粘贴远程 @import、url\(\)/)

  const terminalBgConfig = fs.readFileSync(terminalBgConfigPath, 'utf8')
  assert.match(terminalBgConfig, /darkTechTextureBgValue/)
  assert.match(terminalBgConfig, /isRemoteBackgroundPath/)
  assert.match(terminalBgConfig, /不加载远程 URL/)

  const settingTerminal = fs.readFileSync(settingTerminalPath, 'utf8')
  assert.match(settingTerminal, /布局预设/)
  assert.match(settingTerminal, /darkTechTextureBgValue/)
  assert.match(settingTerminal, /不加载远程 URL/)
})
