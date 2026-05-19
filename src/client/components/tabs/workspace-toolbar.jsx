import { useState } from 'react'
import { auto } from 'manate/react'
import { Input, Popover, Tooltip } from 'antd'
import {
  ApiOutlined,
  ClockCircleOutlined,
  CodeOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  SwapOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import QuickConnect from './quick-connect'
import { statusMap } from '../../common/constants'
import dashboardData from '../../common/dashboard-data'

const {
  buildOpsDashboardSnapshot,
  sanitizeDashboardText
} = dashboardData

function openCommandPanel () {
  const { store } = window
  if (store.activeTabId) {
    store.openQuickCommandBar = true
    return
  }
  store.handleOpenQuickCommandsSetting()
}

function containsKeyword (item, keyword) {
  if (!keyword) {
    return true
  }
  return [
    item.title,
    item.endpoint,
    item.typeLabel
  ].some(value => String(value || '').toLowerCase().includes(keyword))
}

function filterLauncherItems (items, query) {
  const keyword = query.trim().toLowerCase()
  return items
    .filter(item => containsKeyword(item, keyword))
    .slice(0, 6)
}

function openBookmark (id, batch, close) {
  const { store } = window
  const item = store.bookmarks.find(bookmark => bookmark.id === id)
  if (!item) {
    return
  }
  window.openTabBatch = batch
  store.onSelectBookmark(id)
  close()
}

function openHistory (id, batch, close) {
  const { store } = window
  const item = store.history.find(history => history.id === id)
  if (!item?.tab) {
    return
  }
  window.openTabBatch = batch
  store.onSelectHistory(item.tab)
  close()
}

function LauncherRow ({ item, icon, onOpen }) {
  return (
    <button type='button' className='workspace-launcher-row' onClick={() => onOpen(item)}>
      <span className={`workspace-launcher-row-dot ${item.healthState || 'unknown'}`} />
      <span className='workspace-launcher-row-icon'>{icon}</span>
      <span className='workspace-launcher-row-main'>
        <b>{item.title}</b>
        <span>{item.endpoint}</span>
      </span>
      <span className='workspace-launcher-row-kind'>{item.typeLabel || 'SSH'}</span>
    </button>
  )
}

function LauncherSection ({ title, icon, items, emptyText, onOpen }) {
  return (
    <section className='workspace-launcher-section'>
      <div className='workspace-launcher-section-title'>
        {icon}
        <span>{title}</span>
      </div>
      {
        items.length
          ? items.map(item => (
            <LauncherRow
              key={item.id}
              item={item}
              icon={icon}
              onOpen={onOpen}
            />
          ))
          : <div className='workspace-launcher-empty'>{emptyText}</div>
      }
    </section>
  )
}

function WorkspaceLauncher ({ batch, close }) {
  const { store } = window
  const [query, setQuery] = useState('')
  const snapshot = buildOpsDashboardSnapshot({
    bookmarks: store.bookmarks,
    history: store.history,
    fileTransfers: store.fileTransfers,
    quickCommands: store.quickCommands,
    config: store.config
  })
  const favoriteHosts = filterLauncherItems(snapshot.favoriteHosts, query)
  const recentConnections = filterLauncherItems(snapshot.recentConnections, query)

  return (
    <div className='workspace-launcher'>
      <div className='workspace-launcher-head'>
        <div>
          <b>全局搜索 / 快速连接</b>
          <span>搜索收藏主机、最近连接，或直接输入 SSH 地址</span>
        </div>
        <button
          type='button'
          className='workspace-launcher-command'
          onClick={() => {
            close()
            openCommandPanel()
          }}
        >
          <CodeOutlined />
          <span>命令面板</span>
        </button>
      </div>
      <Input
        allowClear
        className='workspace-launcher-search-input'
        prefix={<SearchOutlined />}
        placeholder='搜索主机名、地址、协议或标签'
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      <div className='workspace-launcher-quick'>
        <QuickConnect batch={batch} inputOnly />
      </div>
      <div className='workspace-launcher-grid'>
        <LauncherSection
          title='收藏主机'
          icon={<ApiOutlined />}
          items={favoriteHosts}
          emptyText='暂无匹配的收藏主机'
          onOpen={item => openBookmark(item.id, batch, close)}
        />
        <LauncherSection
          title='最近连接'
          icon={<ClockCircleOutlined />}
          items={recentConnections}
          emptyText='暂无匹配的最近连接'
          onOpen={item => openHistory(item.id, batch, close)}
        />
      </div>
    </div>
  )
}

export default auto(function WorkspaceToolbar ({ batch, visible }) {
  const [launcherOpen, setLauncherOpen] = useState(false)
  if (!visible) {
    return null
  }
  const { store } = window
  const tabs = store.tabs || []
  const transfers = store.fileTransfers || []
  const connectedCount = tabs.filter(tab => tab.status === statusMap.success).length
  const transferCount = transfers.length
  const transferErrorCount = transfers.filter(item => item.error).length
  const activeTab = tabs.find(tab => tab.id === store.activeTabId)
  const activeText = sanitizeDashboardText(
    activeTab?.title || activeTab?.host || activeTab?.path,
    '无活动会话'
  )
  const connectionText = connectedCount
    ? `${connectedCount}/${tabs.length || connectedCount} 在线`
    : '未连接'
  const transferText = transferErrorCount
    ? `${transferErrorCount} 异常`
    : transferCount
      ? `${transferCount} 传输中`
      : '无传输'

  return (
    <div className='workspace-toolbar'>
      <Popover
        content={<WorkspaceLauncher batch={batch} close={() => setLauncherOpen(false)} />}
        trigger='click'
        placement='bottomRight'
        open={launcherOpen}
        onOpenChange={setLauncherOpen}
        overlayClassName='workspace-launcher-popover'
      >
        <button type='button' className='workspace-search'>
          <SearchOutlined />
          <span>搜索主机 / 快速连接</span>
          <span className='workspace-search-chip'>SSH</span>
        </button>
      </Popover>

      <Tooltip title='打开快捷命令与脚本片段'>
        <button type='button' className='workspace-command-btn' onClick={openCommandPanel}>
          <CodeOutlined />
          <span>命令面板</span>
        </button>
      </Tooltip>

      <Tooltip title={`当前：${activeText}`}>
        <div className='workspace-status'>
          <span className={`workspace-status-dot ${connectedCount ? 'ok' : ''}`} />
          <span>{connectionText}</span>
        </div>
      </Tooltip>

      <Tooltip title='云同步已移除，配置与凭据仅保存在本机'>
        <div className='workspace-status secure'>
          <SafetyCertificateOutlined />
          <span>仅本地</span>
        </div>
      </Tooltip>

      <Tooltip title={transferErrorCount ? '存在失败或异常的传输任务' : '传输队列状态'}>
        <div className={`workspace-status transfer ${transferErrorCount ? 'danger' : ''}`}>
          {
            transferCount
              ? <SwapOutlined />
              : <ThunderboltOutlined />
          }
          <span>{transferText}</span>
        </div>
      </Tooltip>
    </div>
  )
})
