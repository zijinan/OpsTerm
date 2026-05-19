/**
 * after data loaded, init menu and other things
 */

const {
  Menu,
  Notification
} = require('electron')
const globalState = require('./glob-state')
const {
  productIdentity
} = require('../common/runtime-constants')
const buildMenu = require('./menu')

function capitalizeFirstLetter (string) {
  return string.charAt(0).toUpperCase() + string.slice(1)
}

function getRuntimeLang (langMap, lang = 'zh_cn') {
  return (langMap[lang] && langMap[lang].lang) ||
    (langMap.zh_cn && langMap.zh_cn.lang) ||
    (langMap.en_us && langMap.en_us.lang) ||
    {}
}

function initApp (langMap, config) {
  globalState.set('langMap', langMap)
  globalState.set('getLang', (lang = config.language || 'zh_cn') => {
    return getRuntimeLang(langMap, lang)
  })
  globalState.set('translate', txt => {
    const config = globalState.get('config')
    if (config.language === 'en_us') {
      return capitalizeFirstLetter(
        globalState.get('getLang')()[txt] || txt
      )
    }
    return globalState.get('getLang')()[txt] || txt
  })
  const menu = buildMenu()
  Menu.setApplicationMenu(menu)
  const e = globalState.get('translate')
  // handle autohide flag
  if (process.argv.includes('--autohide')) {
    globalState.set('timer', setTimeout(() => globalState.get('win').minimize(), 500))
    if (Notification.isSupported()) {
      const notice = new Notification({
        title: `${productIdentity.productName} ${e('isRunning')}, ${e('press')} ${config.hotkey} ${e('toShow')}`
      })
      notice.show()
    }
  }
}

module.exports = initApp
