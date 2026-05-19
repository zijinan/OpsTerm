/**
 * ui theme
 */

import { useEffect } from 'react'

const themeDomId = 'custom-css'

export function sanitizeCustomCss (customCss = '') {
  return (customCss || '')
    .replace(/@import/gi, '#')
    .replace(/url\s*\(\s*(['"]?)(?:https?:)?\/\/[^)]*\1\s*\)/gi, 'url()')
}

export default function CustomCss (props) {
  const { customCss, configLoaded } = props

  useEffect(() => {
    if (configLoaded) {
      const style = document.getElementById(themeDomId)
      if (style) {
        const safeCss = sanitizeCustomCss(customCss)
        style.innerHTML = safeCss
      }
    }
  }, [customCss, configLoaded])

  return null
}
