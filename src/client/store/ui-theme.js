/**
 * ui theme functions
 */

import {
  settingMap
} from '../common/constants'
import {
  designTokenKeys,
  defaultTheme
} from '../common/theme-defaults'

import copy from 'json-deep-copy'

function normalizeUiThemeConfig (uiThemeConfig = {}) {
  const fallback = defaultTheme().uiThemeConfig
  const merged = {
    ...fallback,
    ...copy(uiThemeConfig || {})
  }
  designTokenKeys.forEach(key => {
    if (!merged[key]) {
      merged[key] = fallback[key]
    }
  })
  return merged
}

export default Store => {
  Store.prototype.getUiThemeConfig = function () {
    const { store } = window
    const theme = store.getSidebarList(settingMap.terminalThemes)
      .find(d => d.id === store.config.theme)
    return normalizeUiThemeConfig(theme?.uiThemeConfig)
  }
}
