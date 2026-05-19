import {
  ApiOutlined,
  CodeOutlined,
  DashboardOutlined,
  FolderOpenOutlined,
  HistoryOutlined,
  HddOutlined,
  ImportOutlined,
  PlusCircleOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import { Button, Progress } from 'antd'
import getInitItem from '../../common/init-setting-item'
import { settingMap } from '../../common/constants'
import dashboardData from '../../common/dashboard-data'
import dashboardServerNodesRef from '../../assets/brand/dashboard-server-nodes-v2.png'
import darkTechBackgroundRef from '../../assets/brand/dark-tech-background-v2.png'
import emptyStateRef from '../../assets/brand/empty-state-v2.png'
import sshSecureConnectionRef from '../../assets/brand/ssh-secure-connection-v2.png'
import './ops-dashboard.styl'

const {
  buildOpsDashboardSnapshot
} = dashboardData

const dashboardServerNodes = dashboardServerNodesRef.replace(/^\//, '')
const darkTechBackground = darkTechBackgroundRef.replace(/^\//, '')
const emptyState = emptyStateRef.replace(/^\//, '')
const sshSecureConnection = sshSecureConnectionRef.replace(/^\//, '')

function openBookmarkManager () {
  const { store } = window
  store.storeAssign({
    settingTab: settingMap.bookmarks
  })
  store.setSettingItem(getInitItem([], settingMap.bookmarks))
  store.openSettingModal()
}

function openQuickCommands () {
  window.store.handleOpenQuickCommandsSetting()
}

function EmptyBlock ({ title, actionText, onAction }) {
  return (
    <div className='ops-dashboard-empty-block'>
      <img src={emptyState} alt='' />
      <div>
        <div className='ops-dashboard-empty-title'>{title}</div>
        {
          actionText
            ? (
              <Button size='small' type='text' onClick={onAction}>
                {actionText}
              </Button>
              )
            : null
        }
      </div>
    </div>
  )
}

function StatCard ({ icon, title, value, tone }) {
  return (
    <div className={`ops-dashboard-stat ${tone || ''}`}>
      <span className='ops-dashboard-stat-icon'>{icon}</span>
      <span className='ops-dashboard-stat-body'>
        <b>{value}</b>
        <span>{title}</span>
      </span>
    </div>
  )
}

function Section ({ title, icon, extra, children, className = '' }) {
  return (
    <section className={`ops-dashboard-section ${className}`}>
      <div className='ops-dashboard-section-head'>
        <div>
          {icon}
          <span>{title}</span>
        </div>
        {extra}
      </div>
      {children}
    </section>
  )
}

function ConnectionList ({ items, emptyTitle, onOpen, onEmptyAction }) {
  if (!items.length) {
    return (
      <EmptyBlock
        title={emptyTitle}
        actionText='新建 SSH'
        onAction={onEmptyAction}
      />
    )
  }

  return (
    <div className='ops-dashboard-list'>
      {
        items.map(item => (
          <button
            type='button'
            className='ops-dashboard-row'
            key={item.id}
            onClick={() => onOpen(item.id)}
          >
            <span className={`ops-dashboard-dot health-${item.healthState}`} />
            <span className='ops-dashboard-row-main'>
              <span className='ops-dashboard-row-title'>{item.title}</span>
              <span className='ops-dashboard-row-meta'>{item.endpoint}</span>
            </span>
            <span className='ops-dashboard-row-type'>{item.typeLabel}</span>
          </button>
        ))
      }
    </div>
  )
}

function TransferList ({ items }) {
  if (!items.length) {
    return (
      <EmptyBlock title='暂无传输任务' />
    )
  }

  return (
    <div className='ops-dashboard-transfer-list'>
      {
        items.map(item => (
          <div className='ops-dashboard-transfer' key={item.id}>
            <div className='ops-dashboard-transfer-line'>
              <span>{item.title}</span>
              <b>{item.status}</b>
            </div>
            <Progress percent={item.percent} showInfo={false} size='small' />
            <div className='ops-dashboard-row-meta'>{item.typeLabel}</div>
          </div>
        ))
      }
    </div>
  )
}

function QuickCommandList ({ items }) {
  if (!items.length) {
    return (
      <EmptyBlock
        title='暂无快捷命令'
        actionText='管理命令'
        onAction={openQuickCommands}
      />
    )
  }

  return (
    <div className='ops-dashboard-command-grid'>
      {
        items.map(item => (
          <button
            type='button'
            key={item.id}
            className='ops-dashboard-command'
            onClick={openQuickCommands}
          >
            <CodeOutlined />
            <span>{item.name}</span>
          </button>
        ))
      }
    </div>
  )
}

function SecurityAlerts ({ items }) {
  return (
    <div className='ops-dashboard-security-list'>
      {
        items.map(item => (
          <div className={`ops-dashboard-security ${item.level}`} key={item.key}>
            <SafetyCertificateOutlined />
            <span>
              <b>{item.title}</b>
              <small>{item.detail}</small>
            </span>
          </div>
        ))
      }
    </div>
  )
}

function ActionGrid ({ onNewSsh, onNewTab }) {
  const localTerminal = window.store.hasNodePty
    ? (
      <button type='button' className='ops-dashboard-action' onClick={onNewTab}>
        <ThunderboltOutlined />
        <span>
          <b>本地终端</b>
          <small>打开本机 Shell</small>
        </span>
      </button>
      )
    : null

  return (
    <div className='ops-dashboard-action-grid'>
      <button type='button' className='ops-dashboard-action primary' onClick={onNewSsh}>
        <PlusCircleOutlined />
        <span>
          <b>快速新建 SSH</b>
          <small>创建安全连接配置</small>
        </span>
      </button>
      <button type='button' className='ops-dashboard-action' onClick={onNewSsh}>
        <FolderOpenOutlined />
        <span>
          <b>SFTP 入口</b>
          <small>连接后进入终端 + SFTP 双栏工作流</small>
        </span>
      </button>
      <button type='button' className='ops-dashboard-action' onClick={openQuickCommands}>
        <CodeOutlined />
        <span>
          <b>快捷命令</b>
          <small>管理常用命令与脚本片段</small>
        </span>
      </button>
      <button type='button' className='ops-dashboard-action' onClick={openBookmarkManager}>
        <ImportOutlined />
        <span>
          <b>导入配置</b>
          <small>导入前检查敏感字段</small>
        </span>
      </button>
      {localTerminal}
    </div>
  )
}

function HealthOverview ({ summary }) {
  const items = [
    ['ok', '正常', summary.ok],
    ['warning', '关注', summary.warning],
    ['error', '异常', summary.error],
    ['unknown', '未检测', summary.unknown]
  ]
  return (
    <div className='ops-dashboard-health'>
      {
        items.map(([state, label, value]) => (
          <div className={`ops-dashboard-health-item ${state}`} key={state}>
            <span>{value}</span>
            <small>{label}</small>
          </div>
        ))
      }
    </div>
  )
}

function TodayHistory ({ items, count, onOpen, onEmptyAction }) {
  if (!count) {
    return (
      <EmptyBlock
        title='今天还没有连接记录'
        actionText='新建 SSH'
        onAction={onEmptyAction}
      />
    )
  }

  return (
    <div className='ops-dashboard-today'>
      <div className='ops-dashboard-today-count'>
        <b>{count}</b>
        <span>今日连接</span>
      </div>
      <ConnectionList
        items={items}
        emptyTitle='暂无可展示的今日连接'
        onOpen={onOpen}
        onEmptyAction={onEmptyAction}
      />
    </div>
  )
}

export default function OpsDashboard ({ height, onNewTab, onNewSsh, batch }) {
  const { store } = window
  const snapshot = buildOpsDashboardSnapshot({
    bookmarks: store.bookmarks,
    history: store.history,
    fileTransfers: store.fileTransfers,
    quickCommands: store.quickCommands,
    config: store.config
  })

  const openRecent = (id) => {
    const item = store.history.find(history => history.id === id)
    if (!item?.tab) {
      return
    }
    window.openTabBatch = batch
    store.onSelectHistory(item.tab)
  }

  const openHost = (id) => {
    window.openTabBatch = batch
    store.onSelectBookmark(id)
  }

  return (
    <div
      className='ops-dashboard'
      style={{
        height: height + 'px',
        '--ops-dashboard-texture': `url("${darkTechBackground}")`
      }}
    >
      <div className='ops-dashboard-inner'>
        <header className='ops-dashboard-head'>
          <div className='ops-dashboard-title-wrap'>
            <div className='ops-dashboard-kicker'>
              <DashboardOutlined />
              <span>生产运维工作台</span>
            </div>
            <h1>运维仪表盘</h1>
            <p>主机、传输、命令与安全状态集中在一个低干扰入口。</p>
          </div>
          <div className='ops-dashboard-actions'>
            <Button type='primary' icon={<PlusCircleOutlined />} onClick={onNewSsh}>
              新建 SSH
            </Button>
            <Button icon={<ImportOutlined />} onClick={openBookmarkManager}>
              导入配置
            </Button>
          </div>
          <img className='ops-dashboard-hero-img' src={dashboardServerNodes} alt='' />
        </header>

        <div className='ops-dashboard-stats'>
          <StatCard icon={<HddOutlined />} title='主机资产' value={snapshot.stats.hosts} />
          <StatCard icon={<ApiOutlined />} title='SSH 主机' value={snapshot.stats.sshHosts} />
          <StatCard icon={<HistoryOutlined />} title='今日连接' value={snapshot.stats.todayConnections} />
          <StatCard
            icon={<SafetyCertificateOutlined />}
            title='安全提醒'
            value={snapshot.stats.securityAlerts}
            tone={snapshot.stats.securityAlerts ? 'warning' : 'ok'}
          />
        </div>

        <div className='ops-dashboard-grid'>
          <Section title='快速操作' icon={<ThunderboltOutlined />} className='span-2'>
            <ActionGrid onNewSsh={onNewSsh} onNewTab={onNewTab} />
          </Section>

          <Section title='服务器健康概览' icon={<HddOutlined />}>
            <HealthOverview summary={snapshot.healthSummary} />
            <img className='ops-dashboard-security-img' src={sshSecureConnection} alt='' />
          </Section>

          <Section title='最近连接' icon={<HistoryOutlined />}>
            <ConnectionList
              items={snapshot.recentConnections}
              emptyTitle={store.config.disableConnectionHistory ? '连接历史已关闭' : '暂无最近连接'}
              onOpen={openRecent}
              onEmptyAction={onNewSsh}
            />
          </Section>

          <Section title='收藏主机' icon={<FolderOpenOutlined />}>
            <ConnectionList
              items={snapshot.favoriteHosts}
              emptyTitle='暂无收藏主机'
              onOpen={openHost}
              onEmptyAction={onNewSsh}
            />
          </Section>

          <Section title='今日连接历史' icon={<HistoryOutlined />}>
            <TodayHistory
              items={snapshot.todayConnections}
              count={snapshot.stats.todayConnections}
              onOpen={openRecent}
              onEmptyAction={onNewSsh}
            />
          </Section>

          <Section title='传输队列' icon={<SwapOutlined />}>
            <TransferList items={snapshot.transferItems} />
          </Section>

          <Section
            title='快捷命令'
            icon={<CodeOutlined />}
            extra={<Button size='small' type='text' onClick={openQuickCommands}>管理</Button>}
          >
            <QuickCommandList items={snapshot.quickCommands} />
          </Section>

          <Section title='安全提醒' icon={<SafetyCertificateOutlined />} className='span-2'>
            <SecurityAlerts items={snapshot.securityAlerts} />
          </Section>
        </div>
      </div>
    </div>
  )
}
