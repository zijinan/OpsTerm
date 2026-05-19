/**
 * database default should init
 */

function parsor (themeTxt) {
  return themeTxt.split('\n').reduce((prev, line) => {
    let [key = '', value = ''] = line.split('=')
    key = key.trim()
    value = value.trim()
    if (!key || !value) {
      return prev
    }
    prev[key] = value
    return prev
  }, {})
}

export const designTokenKeys = [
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

const defaultThemeDark = () => {
  return parsor(`
main=#080b12
main-dark=#03050a
main-light=#121826
text=#e6edf7
text-light=#ffffff
text-dark=#9aa7b8
text-disabled=#647084
primary=#4de3d0
info=#7cb7ff
success=#3ddc97
error=#ff5f7a
warn=#f4bd62
background=#070a10
surface=#0d111a
surfaceElevated=#131a26
borderSubtle=#223044
textPrimary=#edf4ff
textSecondary=#9aa7b8
accent=#4de3d0
accentGlow=rgba(77, 227, 208, 0.28)
danger=#ff5f7a
warning=#f4bd62
  `)
}

const defaultThemeLightFunc = () => {
  return parsor(`
main=#f6f8fb
main-dark=#e8edf4
main-light=#ffffff
text=#18202d
text-light=#0d1320
text-dark=#5f6b7a
text-disabled=#8b95a5
primary=#0f8fb8
info=#2563eb
success=#087f5b
error=#d92d20
warn=#b45f06
background=#f5f7fb
surface=#ffffff
surfaceElevated=#ffffff
borderSubtle=#d9e1ec
textPrimary=#111827
textSecondary=#667085
accent=#0f8fb8
accentGlow=rgba(15, 143, 184, 0.18)
danger=#d92d20
warning=#b45f06
    `)
}

const defaultThemeLightTerminal = () => {
  return parsor(`
background=#f6f8fb
foreground=#18202d
cursor=#0f8fb8
selectionBackground=rgba(15, 143, 184, 0.22)
cursorAccent=#ffffff
black=#4b5563
red=#b42318
green=#067647
yellow=#a15c07
blue=#175cd3
magenta=#7f56d9
cyan=#0e9384
white=#344054
brightBlack=#667085
brightRed=#d92d20
brightGreen=#079455
brightYellow=#dc6803
brightBlue=#1570ef
brightMagenta=#9e77ed
brightCyan=#15b79e
brightWhite=#111827
    `
  )
}

const defaultThemeDarkTerminal = () => {
  return {
    foreground: '#e6edf7',
    background: '#080b12',
    cursor: '#4de3d0',
    cursorAccent: '#080b12',
    selectionBackground: 'rgba(77, 227, 208, 0.2)',
    black: '#3d4758',
    red: '#ff5f7a',
    green: '#3ddc97',
    yellow: '#f4bd62',
    blue: '#7cb7ff',
    magenta: '#c7a4ff',
    cyan: '#4de3d0',
    white: '#e6edf7',
    brightBlack: '#6f7d91',
    brightRed: '#ff8297',
    brightGreen: '#70e7b3',
    brightYellow: '#ffd98f',
    brightBlue: '#9fcaff',
    brightMagenta: '#ddc5ff',
    brightCyan: '#86fff1',
    brightWhite: '#ffffff'
  }
}

const focusDarkUi = () => {
  return parsor(`
main=#080816
main-dark=#03040c
main-light=#15172b
text=#e5e9ff
text-light=#ffffff
text-dark=#9ca7c7
text-disabled=#616b87
primary=#6ee7ff
info=#8da2ff
success=#72f1b8
error=#ff6b8b
warn=#ffd166
background=#050612
surface=#0b0d1c
surfaceElevated=#12162a
borderSubtle=#27304c
textPrimary=#f4f7ff
textSecondary=#9ca7c7
accent=#6ee7ff
accentGlow=rgba(110, 231, 255, 0.3)
danger=#ff6b8b
warning=#ffd166
  `)
}

const focusDarkTerminal = () => {
  return {
    foreground: '#e5e9ff',
    background: '#080816',
    cursor: '#6ee7ff',
    cursorAccent: '#080816',
    selectionBackground: 'rgba(110, 231, 255, 0.2)',
    black: '#414868',
    red: '#ff6b8b',
    green: '#72f1b8',
    yellow: '#ffd166',
    blue: '#8da2ff',
    magenta: '#c792ff',
    cyan: '#6ee7ff',
    white: '#e5e9ff',
    brightBlack: '#5f6b99',
    brightRed: '#ff8fa3',
    brightGreen: '#9bf7cc',
    brightYellow: '#ffe29a',
    brightBlue: '#aebcff',
    brightMagenta: '#dab6ff',
    brightCyan: '#a5f2ff',
    brightWhite: '#ffffff'
  }
}

const highContrastDarkUi = () => {
  return parsor(`
main=#020611
main-dark=#000308
main-light=#0d1b2c
text=#f8fbff
text-light=#ffffff
text-dark=#b5c4d8
text-disabled=#708095
primary=#65fff1
info=#7cc7ff
success=#5cffb1
error=#ff4d6d
warn=#ffe066
background=#00040b
surface=#050b16
surfaceElevated=#0b1524
borderSubtle=#28415f
textPrimary=#f8fbff
textSecondary=#b5c4d8
accent=#65fff1
accentGlow=rgba(101, 255, 241, 0.34)
danger=#ff4d6d
warning=#ffe066
  `)
}

const highContrastDarkTerminal = () => {
  return {
    foreground: '#f8fbff',
    background: '#020611',
    cursor: '#65fff1',
    cursorAccent: '#020611',
    selectionBackground: 'rgba(101, 255, 241, 0.22)',
    black: '#56657a',
    red: '#ff4d6d',
    green: '#5cffb1',
    yellow: '#ffe066',
    blue: '#7cc7ff',
    magenta: '#ff8bd1',
    cyan: '#65fff1',
    white: '#f8fbff',
    brightBlack: '#7c8da6',
    brightRed: '#ff7790',
    brightGreen: '#8affc8',
    brightYellow: '#fff2a3',
    brightBlue: '#a8dcff',
    brightMagenta: '#ffb3e3',
    brightCyan: '#a0fff8',
    brightWhite: '#ffffff'
  }
}

export function defaultTheme () {
  return {
    id: 'default',
    name: 'Dark Pro',
    type: 'builtin',
    readonly: true,
    themeConfig: defaultThemeDarkTerminal(),
    uiThemeConfig: defaultThemeDark()
  }
}

export function defaultThemeLight () {
  return {
    id: 'defaultLight',
    name: 'Light Clean',
    type: 'builtin',
    readonly: true,
    themeConfig: defaultThemeLightTerminal(),
    uiThemeConfig: defaultThemeLightFunc()
  }
}

export function defaultThemeFocusDark () {
  return {
    id: 'opstermFocusDark',
    name: 'Midnight Neon',
    type: 'builtin',
    readonly: true,
    themeConfig: focusDarkTerminal(),
    uiThemeConfig: focusDarkUi()
  }
}

export function defaultThemeHighContrastDark () {
  return {
    id: 'opstermHighContrastDark',
    name: 'Dark Pro High Contrast',
    type: 'builtin',
    readonly: true,
    themeConfig: highContrastDarkTerminal(),
    uiThemeConfig: highContrastDarkUi()
  }
}

export function defaultThemes () {
  return [
    defaultTheme(),
    defaultThemeFocusDark(),
    defaultThemeHighContrastDark(),
    defaultThemeLight()
  ]
}
