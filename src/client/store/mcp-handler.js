/**
 * Internal operation helpers shared by batch operations and transfer flows.
 * External MCP/widget IPC was removed from OpsTerm.
 */

import uid from '../common/uid'
import { settingMap } from '../common/constants'
import { refs, refsTabs } from '../components/common/ref'
import deepCopy from 'json-deep-copy'
import {
  getLocalFileInfo,
  getRemoteFileInfo
} from '../components/sftp/file-read'

export default Store => {
  // ==================== Bookmark APIs ====================

  Store.prototype.mcpListBookmarks = function () {
    return deepCopy(window.store.bookmarks)
  }

  Store.prototype.mcpGetBookmark = function (args) {
    const { store } = window
    const bookmark = store.bookmarks.find(b => b.id === args.id)
    if (!bookmark) {
      throw new Error(`Bookmark not found: ${args.id}`)
    }
    return deepCopy(bookmark)
  }

  Store.prototype.mcpAddBookmark = async function (args) {
    const { store } = window
    const bookmark = {
      id: uid(),
      title: args.title,
      host: args.host || '',
      port: args.port || 22,
      username: args.username || '',
      password: args.password || '',
      type: args.type || 'local',
      term: 'xterm-256color',
      ...args
    }

    store.addItem(bookmark, settingMap.bookmarks)

    return {
      success: true,
      id: bookmark.id,
      message: `Bookmark "${bookmark.title}" created`
    }
  }

  Store.prototype.mcpEditBookmark = function (args) {
    const { store } = window
    const { id, updates } = args

    const bookmark = store.bookmarks.find(b => b.id === id)
    if (!bookmark) {
      throw new Error(`Bookmark not found: ${id}`)
    }

    store.editItem(id, updates, settingMap.bookmarks)

    return {
      success: true,
      message: `Bookmark "${bookmark.title}" updated`
    }
  }

  Store.prototype.mcpDeleteBookmark = function (args) {
    const { store } = window
    store.delItem({ id: args.id }, settingMap.bookmarks)

    return {
      success: true,
      message: `Bookmark "${args.id}" deleted`
    }
  }

  Store.prototype.mcpOpenBookmark = function (args) {
    const { store } = window
    const bookmark = store.bookmarks.find(b => b.id === args.id)
    if (!bookmark) {
      throw new Error(`Bookmark not found: ${args.id}`)
    }

    store.onSelectBookmark(args.id)

    return {
      success: true,
      message: `Opened bookmark "${bookmark.title}"`
    }
  }

  // ==================== Bookmark Group APIs ====================

  Store.prototype.mcpListBookmarkGroups = function () {
    return deepCopy(window.store.bookmarkGroups)
  }

  Store.prototype.mcpAddBookmarkGroup = async function (args) {
    const { store } = window
    const group = {
      id: uid(),
      title: args.title,
      bookmarkIds: [],
      bookmarkGroupIds: [],
      level: args.parentId ? 2 : 1
    }

    await store.addBookmarkGroup(group)

    return {
      success: true,
      id: group.id,
      message: `Bookmark group "${group.title}" created`
    }
  }

  // ==================== Quick Command APIs ====================

  // Store.prototype.mcpListQuickCommands = function () {
  //   return deepCopy(window.store.quickCommands)
  // }

  // Store.prototype.mcpAddQuickCommand = function (args) {
  //   const { store } = window
  //   const qm = {
  //     id: uid(),
  //     name: args.name,
  //     commands: args.commands,
  //     inputOnly: args.inputOnly || false,
  //     labels: args.labels || []
  //   }

  //   store.addQuickCommand(qm)

  //   return {
  //     success: true,
  //     id: qm.id,
  //     message: `Quick command "${qm.name}" created`
  //   }
  // }

  // Store.prototype.mcpRunQuickCommand = function (args) {
  //   const { store } = window
  //   const qm = store.quickCommands.find(q => q.id === args.id)
  //   if (!qm) {
  //     throw new Error(`Quick command not found: ${args.id}`)
  //   }

  //   store.runQuickCommandItem(args.id)

  //   return {
  //     success: true,
  //     message: `Executed quick command "${qm.name}"`
  //   }
  // }

  // Store.prototype.mcpDeleteQuickCommand = function (args) {
  //   const { store } = window
  //   const qm = store.quickCommands.find(q => q.id === args.id)
  //   if (!qm) {
  //     throw new Error(`Quick command not found: ${args.id}`)
  //   }

  //   store.delQuickCommand({ id: args.id })

  //   return {
  //     success: true,
  //     message: `Deleted quick command "${qm.name}"`
  //   }
  // }

  // ==================== Tab APIs ====================

  Store.prototype.mcpListTabs = function () {
    const { store } = window
    return store.tabs.map(t => {
      return {
        id: t.id,
        title: t.title,
        host: t.host,
        type: t.type || 'local',
        status: t.status,
        isTransporting: t.isTransporting,
        onData: refsTabs.get('tab-' + t.id)?.state.terminalOnData,
        batch: t.batch
      }
    })
  }

  Store.prototype.mcpGetActiveTab = function () {
    const { store } = window
    const tab = store.currentTab
    if (!tab) {
      return { activeTabId: null, tab: null }
    }
    return {
      activeTabId: store.activeTabId,
      tab: {
        id: tab.id,
        title: tab.title,
        host: tab.host,
        type: tab.type || 'local',
        status: tab.status
      }
    }
  }

  Store.prototype.mcpSwitchTab = function (args) {
    const { store } = window
    const tab = store.tabs.find(t => t.id === args.tabId)
    if (!tab) {
      throw new Error(`Tab not found: ${args.tabId}`)
    }

    store.activeTabId = args.tabId
    if (tab.batch !== undefined) {
      store[`activeTabId${tab.batch}`] = args.tabId
    }

    return {
      success: true,
      message: `Switched to tab "${tab.title}"`
    }
  }

  Store.prototype.mcpCloseTab = function (args) {
    const { store } = window
    const tab = store.tabs.find(t => t.id === args.tabId)
    if (!tab) {
      throw new Error(`Tab not found: ${args.tabId}`)
    }

    store.delTab(args.tabId)

    return {
      success: true,
      message: `Closed tab "${tab.title}"`
    }
  }

  Store.prototype.mcpReloadTab = function (args) {
    const { store } = window
    const tabId = args.tabId || store.activeTabId
    const tab = store.tabs.find(t => t.id === tabId)
    if (!tab) {
      throw new Error(`Tab not found: ${tabId}`)
    }

    store.reloadTab(tabId)

    return {
      success: true,
      message: `已重新加载标签页 "${tab.title}"`
    }
  }

  Store.prototype.mcpDuplicateTab = function (args) {
    const { store } = window
    const tab = store.tabs.find(t => t.id === args.tabId)
    if (!tab) {
      throw new Error(`Tab not found: ${args.tabId}`)
    }

    store.duplicateTab(args.tabId)

    return {
      success: true,
      message: `Duplicated tab "${tab.title}"`
    }
  }

  Store.prototype.mcpOpenLocalTerminal = function () {
    const { store } = window
    store.addTab()
    const newTabId = store.activeTabId

    return {
      success: true,
      tabId: newTabId,
      message: 'Opened new local terminal'
    }
  }

  // ==================== Terminal APIs ====================

  Store.prototype.mcpSendTerminalCommand = async function (args) {
    const { store } = window
    const tabId = args.tabId || store.activeTabId
    const command = args.command

    if (!tabId) {
      throw new Error('No active terminal')
    }

    if (command === undefined || command === null) {
      throw new Error('No command provided')
    }

    const result = await store.runQuickCommand(command, args.inputOnly || false, [tabId], {
      source: 'mcp-terminal'
    })

    if (result?.cancelled) {
      return {
        success: false,
        cancelled: true,
        message: result.message || 'Command cancelled'
      }
    }

    return {
      success: true,
      message: 'Command sent to terminal'
    }
  }

  Store.prototype.mcpGetTerminalSelection = function (args) {
    const { store } = window
    const tabId = args.tabId || store.activeTabId

    if (!tabId) {
      throw new Error('No active terminal')
    }

    const term = refs.get('term-' + tabId)
    if (!term || !term.term) {
      throw new Error('Terminal not found')
    }

    const selection = term.term.getSelection()

    return {
      selection: selection || '',
      tabId
    }
  }

  Store.prototype.mcpGetTerminalOutput = function (args) {
    const { store } = window
    const tabId = args.tabId || store.activeTabId
    const lineCount = args.lines || 50

    if (!tabId) {
      throw new Error('No active terminal')
    }

    const term = refs.get('term-' + tabId)
    if (!term || !term.term) {
      throw new Error('Terminal not found')
    }

    const buffer = term.term.buffer.active
    if (!buffer) {
      throw new Error('Terminal buffer not available')
    }

    const cursorY = buffer.cursorY || 0
    const baseY = buffer.baseY || 0
    const totalLines = buffer.length || 0

    // Calculate the actual content range
    // baseY is the scroll offset, cursorY is cursor position in viewport
    const actualContentEnd = baseY + cursorY + 1
    const startLine = Math.max(0, actualContentEnd - lineCount)
    const endLine = Math.min(totalLines, actualContentEnd)
    const lines = []

    for (let i = startLine; i < endLine; i++) {
      const line = buffer.getLine(i)
      if (line) {
        const text = line.translateToString(true)
        lines.push(text)
      }
    }

    return {
      output: lines.join('\n'),
      lineCount: lines.length,
      cursorY,
      baseY,
      tabId
    }
  }

  Store.prototype.mcpWaitForTerminalIdle = async function (args) {
    const { store } = window
    const tabId = args.tabId || store.activeTabId
    const timeout = Math.min(args.timeout || 30000, 120000)
    const pollInterval = 500
    const minWait = args.minWait !== undefined ? args.minWait : 1000
    const lineCountToFetch = args.lines || 50

    if (!tabId) {
      throw new Error('No active terminal')
    }

    const start = Date.now()

    // Brief initial wait so the command has time to start producing output
    if (minWait > 0) {
      await new Promise(resolve => setTimeout(resolve, minWait))
    }

    const collectOutput = () => {
      const term = refs.get('term-' + tabId)
      if (!term || !term.term) return { output: '', lineCount: 0 }
      const buffer = term.term.buffer.active
      if (!buffer) return { output: '', lineCount: 0 }
      const cursorY = buffer.cursorY || 0
      const baseY = buffer.baseY || 0
      const totalLines = buffer.length || 0
      const actualContentEnd = baseY + cursorY + 1
      const startLine = Math.max(0, actualContentEnd - lineCountToFetch)
      const endLine = Math.min(totalLines, actualContentEnd)
      const lines = []
      for (let i = startLine; i < endLine; i++) {
        const line = buffer.getLine(i)
        if (line) lines.push(line.translateToString(true))
      }
      return { output: lines.join('\n'), lineCount: lines.length }
    }

    // Poll until onData becomes false (4s idle debounce in tab.jsx)
    while (Date.now() - start < timeout) {
      const tabRef = refsTabs.get('tab-' + tabId)
      const onData = tabRef?.state.terminalOnData
      if (!onData) {
        const { output, lineCount } = collectOutput()
        return {
          tabId,
          elapsed: Date.now() - start,
          timedOut: false,
          output,
          lineCount
        }
      }
      await new Promise(resolve => setTimeout(resolve, pollInterval))
    }

    // Timeout reached — return whatever is currently in the buffer
    const { output, lineCount } = collectOutput()
    return {
      tabId,
      elapsed: Date.now() - start,
      timedOut: true,
      message: `Terminal still active after ${timeout}ms`,
      output,
      lineCount
    }
  }

  // ==================== SFTP APIs ====================

  Store.prototype.mcpGetSshSftpRef = function (tabId) {
    const { store } = window
    const resolvedTabId = tabId || store.activeTabId
    if (!resolvedTabId) {
      throw new Error('No active tab')
    }
    const tab = store.tabs.find(t => t.id === resolvedTabId)
    if (!tab) {
      throw new Error(`Tab not found: ${resolvedTabId}`)
    }
    if (tab.type !== 'ssh' && tab.type !== 'ftp') {
      throw new Error(`Tab "${resolvedTabId}" is not an SSH/SFTP tab (type: ${tab.type || 'local'})`)
    }
    const sftpEntry = refs.get('sftp-' + resolvedTabId)
    if (!sftpEntry || !sftpEntry.sftp) {
      throw new Error(`SFTP not initialized for tab "${resolvedTabId}". Open the SFTP panel first.`)
    }
    return { sftp: sftpEntry.sftp, tab, tabId: resolvedTabId }
  }

  Store.prototype.mcpSftpList = async function (args) {
    const { sftp, tab, tabId } = window.store.mcpGetSshSftpRef(args.tabId)
    const remotePath = args.remotePath
    if (!remotePath) {
      throw new Error('remotePath is required')
    }
    const list = await sftp.list(remotePath)
    return { tabId, host: tab.host, path: remotePath, list }
  }

  Store.prototype.mcpSftpStat = async function (args) {
    const { sftp, tab, tabId } = window.store.mcpGetSshSftpRef(args.tabId)
    const remotePath = args.remotePath
    if (!remotePath) {
      throw new Error('remotePath is required')
    }
    const stat = await sftp.stat(remotePath)
    return { tabId, host: tab.host, path: remotePath, stat }
  }

  Store.prototype.mcpSftpReadFile = async function (args) {
    const { sftp, tab, tabId } = window.store.mcpGetSshSftpRef(args.tabId)
    const remotePath = args.remotePath
    if (!remotePath) {
      throw new Error('remotePath is required')
    }
    const content = await sftp.readFile(remotePath)
    return { tabId, host: tab.host, path: remotePath, content }
  }

  Store.prototype.mcpSftpDel = async function (args) {
    const { sftp, tab, tabId } = window.store.mcpGetSshSftpRef(args.tabId)
    const remotePath = args.remotePath
    if (!remotePath) {
      throw new Error('remotePath is required')
    }
    // Use stat to determine if it's a file or directory
    const stat = await sftp.stat(remotePath)
    const isDirectory = typeof stat.isDirectory === 'function'
      ? stat.isDirectory()
      : !!stat.isDirectory
    if (isDirectory) {
      await sftp.rmdir(remotePath)
    } else {
      await sftp.rm(remotePath)
    }
    return { success: true, tabId, host: tab.host, path: remotePath, type: isDirectory ? 'directory' : 'file' }
  }

  // ==================== File Transfer APIs ====================

  Store.prototype.mcpSftpUpload = async function (args) {
    const { store } = window
    const { tab, tabId } = store.mcpGetSshSftpRef(args.tabId)
    const localPath = args.localPath
    const remotePath = args.remotePath
    if (!localPath) {
      throw new Error('localPath is required')
    }
    if (!remotePath) {
      throw new Error('remotePath is required')
    }

    window._transferConflictPolicy = args.conflictPolicy || 'mergeOrOverwriteAll'

    const fromFile = await getLocalFileInfo(localPath)
    const transferItem = {
      host: tab.host,
      tabType: tab.type || 'ssh',
      typeFrom: 'local',
      typeTo: 'remote',
      fromPath: localPath,
      toPath: remotePath,
      fromFile: {
        ...fromFile,
        host: tab.host,
        tabType: tab.type || 'ssh',
        tabId,
        title: tab.title
      },
      id: uid(),
      title: tab.title,
      tabId,
      operation: ''
    }

    store.addTransferList([transferItem])

    return {
      success: true,
      message: `Upload started: ${localPath} → ${tab.host}:${remotePath}`,
      transferId: transferItem.id,
      tabId
    }
  }

  Store.prototype.mcpSftpDownload = async function (args) {
    const { store } = window
    const { sftp, tab, tabId } = store.mcpGetSshSftpRef(args.tabId) // sftp used for getRemoteFileInfo
    const remotePath = args.remotePath
    const localPath = args.localPath
    if (!remotePath) {
      throw new Error('remotePath is required')
    }
    if (!localPath) {
      throw new Error('localPath is required')
    }

    window._transferConflictPolicy = args.conflictPolicy || 'mergeOrOverwriteAll'

    const fromFile = await getRemoteFileInfo(sftp, remotePath)
    const transferItem = {
      host: tab.host,
      tabType: tab.type || 'ssh',
      typeFrom: 'remote',
      typeTo: 'local',
      fromPath: remotePath,
      toPath: localPath,
      fromFile: {
        ...fromFile,
        id: uid(),
        isSymbolicLink: false
      },
      id: uid(),
      title: tab.title,
      tabId
    }

    store.addTransferList([transferItem])

    return {
      success: true,
      message: `Download started: ${tab.host}:${remotePath} → ${localPath}`,
      transferId: transferItem.id,
      tabId
    }
  }

  // ==================== Transfer List/History APIs ====================

  Store.prototype.mcpSftpTransferList = function () {
    return deepCopy(window.store.fileTransfers)
  }

  Store.prototype.mcpSftpTransferHistory = function () {
    return deepCopy(window.store.transferHistory)
  }

  // ==================== Zmodem (trzsz/rzsz) APIs ====================

  Store.prototype.mcpZmodemUpload = async function (args) {
    const { store } = window
    const tabId = args.tabId || store.activeTabId
    if (!tabId) {
      throw new Error('No active tab')
    }
    const tab = store.tabs.find(t => t.id === tabId)
    if (!tab) {
      throw new Error(`Tab not found: ${tabId}`)
    }

    const files = args.files
    if (!files || !Array.isArray(files) || files.length === 0) {
      throw new Error('files array is required (list of local file paths to upload)')
    }

    const protocol = args.protocol || 'rzsz'
    const uploadCmd = protocol === 'trzsz' ? 'trz' : 'rz'

    // Set the control variable to bypass native file dialog
    window._apiControlSelectFile = files

    const term = refs.get('term-' + tabId)
    if (!term) {
      throw new Error(`Terminal not found for tab: ${tabId}`)
    }
    const result = await store.runQuickCommand(uploadCmd, false, [tabId], {
      source: 'mcp-zmodem-upload'
    })
    if (result?.cancelled) {
      return {
        success: false,
        cancelled: true,
        protocol,
        command: uploadCmd,
        message: result.message || 'Command cancelled',
        files,
        tabId
      }
    }

    return {
      success: true,
      protocol,
      command: uploadCmd,
      message: `${uploadCmd} upload initiated for ${files.length} file(s)`,
      files,
      tabId
    }
  }

  Store.prototype.mcpZmodemDownload = async function (args) {
    const { store } = window
    const tabId = args.tabId || store.activeTabId
    if (!tabId) {
      throw new Error('No active tab')
    }
    const tab = store.tabs.find(t => t.id === tabId)
    if (!tab) {
      throw new Error(`Tab not found: ${tabId}`)
    }

    const saveFolder = args.saveFolder
    if (!saveFolder) {
      throw new Error('saveFolder is required (local folder to save downloaded files)')
    }

    const remoteFiles = args.remoteFiles
    if (!remoteFiles || !Array.isArray(remoteFiles) || remoteFiles.length === 0) {
      throw new Error('remoteFiles array is required (list of remote file paths to download)')
    }

    const protocol = args.protocol || 'rzsz'
    const downloadCmd = protocol === 'trzsz' ? 'tsz' : 'sz'

    // Set the control variable to bypass native folder dialog
    window._apiControlSelectFolder = saveFolder

    const term = refs.get('term-' + tabId)
    if (!term) {
      throw new Error(`Terminal not found for tab: ${tabId}`)
    }
    const quotedFiles = remoteFiles.map(f => `"${f}"`).join(' ')
    const command = `${downloadCmd} ${quotedFiles}`
    const result = await store.runQuickCommand(command, false, [tabId], {
      source: 'mcp-zmodem-download'
    })
    if (result?.cancelled) {
      return {
        success: false,
        cancelled: true,
        protocol,
        command: downloadCmd,
        message: result.message || 'Command cancelled',
        remoteFiles,
        saveFolder,
        tabId
      }
    }

    return {
      success: true,
      protocol,
      command: downloadCmd,
      message: `${downloadCmd} download initiated for ${remoteFiles.length} file(s) to ${saveFolder}`,
      remoteFiles,
      saveFolder,
      tabId
    }
  }
}
