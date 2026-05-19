/**
 * theme related functions
 */

import {
  settingMap
} from '../common/constants'
import { convertTheme } from '../common/terminal-theme'
import {
  defaultThemes
} from '../common/theme-defaults'

export default Store => {
  Store.prototype.getTerminalThemes = function () {
    const themes = defaultThemes()
    const themeIds = themes.map(t => t.id)
    return [
      ...themes,
      ...window.store.getItems(settingMap.terminalThemes).filter(d => {
        return d && !themeIds.includes(d.id)
      })
    ]
  }

  Store.prototype.setTheme = function (id) {
    window.store.updateConfig({
      theme: id
    })
  }

  Store.prototype.addTheme = function (theme) {
    window.store.addItem(theme, settingMap.terminalThemes)
  }

  Store.prototype.editTheme = function (id, updates) {
    return window.store.editItem(
      id, updates, settingMap.terminalThemes
    )
  }

  Store.prototype.delTheme = function ({ id }) {
    window.store.delItem({ id }, settingMap.terminalThemes)
  }

  Store.prototype.getThemeConfig = function () {
    const { store } = window
    const all = store.getSidebarList(settingMap.terminalThemes)
    return (all.find(d => d.id === store.config.theme) || {}).themeConfig || {}
  }

  Store.prototype.fixThemes = function (themes) {
    return themes.map(t => {
      const builtin = defaultThemes().find(d => d.id === t.id)
      if (builtin) {
        Object.assign(t, builtin)
      } else if (!t.uiThemeConfig) {
        t.uiThemeConfig = defaultThemes()[0].uiThemeConfig
      }
      return t
    })
  }

  Store.prototype.setItermThemes = function (arr) {
    window.store.itermThemes = arr
  }

  Store.prototype.fetchItermThemes = async function () {
    const list = await window.pre.runGlobalAsync('listItermThemes')
    window.store.setItermThemes(
      list.map(d => {
        const obj = convertTheme(d)
        return {
          ...obj,
          id: 'iterm#' + obj.name,
          readonly: true,
          type: 'iterm'
        }
      })
    )
  }
}
