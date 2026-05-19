const STATUS_TOKEN = '__OPSTERM_MONITOR_EXIT__:'
const DEFAULT_REFRESH_INTERVAL = 30000
const SLOW_REFRESH_INTERVAL = 60000

function parseInt10 (value) {
  return parseInt(value, 10)
}

function clampPercent (value) {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    throw new Error('invalid percent')
  }
  return Math.max(0, Math.min(100, Math.round(num)))
}

function buildMonitorCommand (cmd) {
  return `(${cmd}) 2>&1\nprintf '\\n${STATUS_TOKEN}%s\\n' "$?"`
}

function stripAnsi (value) {
  const esc = String.fromCharCode(27)
  return value.replace(new RegExp(esc + '\\[[0-9;]*m', 'g'), '')
}

function redactSecrets (value) {
  return value
    .replace(/-----BEGIN [^-]+ PRIVATE KEY-----[\s\S]*?-----END [^-]+ PRIVATE KEY-----/gi, '[redacted-private-key]')
    .replace(/\b([a-z0-9_]*(?:password|passphrase|token|secret|credential|private_key|apikey|api_key)[a-z0-9_]*=)([^\s]+)/gi, '$1[redacted]')
}

function sanitizeMonitorError (value) {
  const text = redactSecrets(stripAnsi(String(value || '')))
    .split('')
    .filter(char => {
      const code = char.charCodeAt(0)
      return code === 9 ||
        code === 10 ||
        code === 13 ||
        (code >= 32 && code !== 127)
    })
    .join('')
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
  const message = lines.slice(0, 2).join(' | ')
  return (message || '命令不可用或未返回监控数据')
    .slice(0, 180)
}

function parseMonitorCommandResult (raw) {
  const output = String(raw || '').replace(/\r\n/g, '\n')
  const index = output.lastIndexOf(STATUS_TOKEN)

  if (index === -1) {
    return {
      ok: false,
      stdout: '',
      exitCode: null,
      error: sanitizeMonitorError(output || '不支持的监控输出')
    }
  }

  const stdout = output.slice(0, index).replace(/\n+$/, '')
  const tail = output.slice(index + STATUS_TOKEN.length)
  const match = tail.match(/-?\d+/)
  const exitCode = match ? parseInt10(match[0]) : null

  if (exitCode !== 0) {
    return {
      ok: false,
      stdout,
      exitCode,
      error: sanitizeMonitorError(stdout || `命令退出码：${exitCode}`)
    }
  }

  return {
    ok: true,
    stdout,
    exitCode,
    error: ''
  }
}

function formatActivities (str) {
  if (!str) {
    return {
      activities: []
    }
  }
  const activities = str.split('\n')
    .map(a => a.trim())
    .filter(Boolean)
    .map(st => {
      const arr = st.split(/ +/)
      return {
        pid: arr[0],
        user: arr[1],
        cpu: parseFloat(arr[2]),
        mem: parseInt10(arr[3]),
        cmd: arr.slice(4).join(' ')
      }
    })
    .filter(d => /^\d+$/.test(d.pid))

  return {
    activities
  }
}

function formatDisks (str) {
  const lines = String(str || '')
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean)
  if (lines.length < 2 || !/^filesystem\s+/i.test(lines[0])) {
    throw new Error('df output not recognized')
  }
  const disks = lines
    .slice(1)
    .map(s => {
      const arr = s.split(/ +/)
      return {
        filesystem: arr[0],
        size: arr[1],
        used: arr[2],
        avail: arr[3],
        usedPercent: arr[4],
        mount: arr.slice(5).join(' ')
      }
    })
    .filter(d => d.filesystem && d.mount)
  return {
    disks
  }
}

function formatCpu (str) {
  const match = String(str || '').match(/CPU\s+([0-9.]+)/i)
  if (!match) {
    throw new Error('cpu output not recognized')
  }
  return {
    cpu: clampPercent(match[1]) + '%'
  }
}

function formatMem (str) {
  const lines = String(str || '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
  const memLine = lines.find(line => /^mem:/i.test(line))
  const swapLine = lines.find(line => /^swap:/i.test(line))
  if (!memLine) {
    throw new Error('free output not recognized')
  }
  const parseLine = line => {
    const arr = line.split(/\s+/)
    return {
      total: arr[1],
      used: arr[2],
      free: arr[3]
    }
  }
  return {
    mem: parseLine(memLine),
    swap: swapLine ? parseLine(swapLine) : {}
  }
}

const ipSplitReg = /\n[\d]{1,5}:\s+/
const ipNameReg = /inet\s+([\d]{1,3}\.[\d]{1,3}\.[\d]{1,3}\.[\d]{1,3})\/\d/

function formatIps (ips) {
  if (!ips) {
    return {}
  }
  const arr = ips.split(ipSplitReg)
  return arr.reduce((p, s) => {
    const name = s.replace(/^[\d]{1,5}:\s+/, '').split(/:\s+/)[0]
    if (!name) {
      return p
    }
    const arr1 = s.match(ipNameReg)
    return {
      ...p,
      [name]: {
        ip: arr1 ? arr1[1] : ''
      }
    }
  }, {})
}

function formatTraffic (traffic, ipObj) {
  if (!traffic) {
    return ipObj
  }
  const arr = traffic.split(ipSplitReg)
  return arr.reduce((p, s) => {
    const name = s.replace(/^[\d]{1,5}:\s+/, '').split(/:\s+/)[0]
    if (!name) {
      return p
    }
    const arr1 = s.split('\n')
    let download = 0
    let upload = 0
    const len = arr1.length
    for (let i = 0; i < len; i++) {
      const line = arr1[i]
      if (line.toLowerCase().trim().startsWith('rx')) {
        download = Number(arr1[i + 1]?.trim().split(/\s+/)[0])
      } else if (line.trim().toLowerCase().startsWith('tx')) {
        upload = Number(arr1[i + 1]?.trim().split(/\s+/)[0])
      }
    }
    if (!p[name]) {
      p[name] = {}
    }
    Object.assign(p[name], {
      download, upload
    })
    return p
  }, ipObj)
}

function formatNetwork (traffic, ips) {
  const ipObj = formatIps(ips)
  const network = formatTraffic(traffic, ipObj)
  if (!Object.keys(network).length) {
    throw new Error('ip output not recognized')
  }
  return {
    network
  }
}

function emptyMonitorUpdate (name) {
  const mapper = {
    uptime: { uptime: '' },
    activities: { activities: [] },
    disks: { disks: [] },
    cpu: { cpu: '' },
    mem: { mem: {}, swap: {} },
    network: { network: {} }
  }
  return mapper[name] || {}
}

function buildMonitorStatus (name, state, ext = {}) {
  return {
    name,
    state,
    message: '',
    updatedAt: Date.now(),
    ...ext
  }
}

function createMonitorSuccess (name, update) {
  return {
    update,
    status: buildMonitorStatus(name, 'ok')
  }
}

function createMonitorFailure (name, message) {
  return {
    update: emptyMonitorUpdate(name),
    status: buildMonitorStatus(name, 'error', {
      message: sanitizeMonitorError(message)
    })
  }
}

function formatMonitorResult (option, outputs) {
  try {
    const update = option.formatter(...outputs)
    return createMonitorSuccess(option.name, update)
  } catch (err) {
    return createMonitorFailure(option.name, err.message)
  }
}

function getMonitorOptions () {
  return [
    {
      name: 'uptime',
      cmd: 'uptime -p',
      interval: SLOW_REFRESH_INTERVAL,
      delay: 0,
      formatter: d => {
        const uptime = String(d || '').trim()
        if (!uptime) {
          throw new Error('uptime output not recognized')
        }
        return { uptime }
      }
    },
    {
      name: 'activities',
      cmd: 'ps --no-headers -o pid,user,%cpu,size,command ax | sort -b -k3 -r',
      interval: DEFAULT_REFRESH_INTERVAL,
      delay: 800,
      formatter: formatActivities
    },
    {
      name: 'disks',
      cmd: 'df -h',
      interval: SLOW_REFRESH_INTERVAL,
      delay: 1600,
      formatter: formatDisks
    },
    {
      name: 'cpu',
      cmd: '(grep \'cpu \' /proc/stat;sleep 0.1;grep \'cpu \' /proc/stat)|awk -v RS="" \'{print "CPU "($13-$2+$15-$4)*100/($13-$2+$15-$4+$16-$5)"%"}\'',
      interval: DEFAULT_REFRESH_INTERVAL,
      formatter: formatCpu,
      delay: 2400
    },
    {
      name: 'mem',
      cmd: 'free -h',
      interval: DEFAULT_REFRESH_INTERVAL,
      delay: 3200,
      formatter: formatMem
    },
    {
      name: 'network',
      cmds: [
        'ip -s link',
        'ip addr'
      ],
      delay: 4000,
      formatter: formatNetwork,
      interval: DEFAULT_REFRESH_INTERVAL
    }
  ]
}

module.exports = {
  STATUS_TOKEN,
  DEFAULT_REFRESH_INTERVAL,
  SLOW_REFRESH_INTERVAL,
  buildMonitorCommand,
  parseMonitorCommandResult,
  sanitizeMonitorError,
  formatActivities,
  formatDisks,
  formatCpu,
  formatMem,
  formatNetwork,
  emptyMonitorUpdate,
  buildMonitorStatus,
  createMonitorFailure,
  formatMonitorResult,
  getMonitorOptions
}
