export const defaultLayoutPresetId = 'opsWorkbench'

export const layoutPresets = [
  {
    id: defaultLayoutPresetId,
    name: '专业工作台',
    desc: '主机树、终端/SFTP 双栏与服务器监控同时在线。',
    config: {
      sshSftpSplitView: true,
      enableHostHealthStatus: true,
      showCmdSuggestions: false,
      terminalInfos: [
        'uptime',
        'cpu',
        'mem',
        'activities',
        'network',
        'disks'
      ]
    }
  },
  {
    id: 'focusTerminal',
    name: '专注终端',
    desc: '减少辅助面板干扰，保留主机健康与核心监控。',
    config: {
      sshSftpSplitView: false,
      enableHostHealthStatus: true,
      showCmdSuggestions: false,
      terminalInfos: [
        'uptime',
        'cpu',
        'mem'
      ]
    }
  },
  {
    id: 'transferOps',
    name: '传输运维',
    desc: '优先保持终端/SFTP 双栏，适合文件传输与巡检并行。',
    config: {
      sshSftpSplitView: true,
      enableHostHealthStatus: true,
      showCmdSuggestions: true,
      terminalInfos: [
        'uptime',
        'cpu',
        'mem',
        'network',
        'disks'
      ]
    }
  }
]

export function getLayoutPreset (id) {
  return layoutPresets.find(item => item.id === id) || layoutPresets[0]
}
