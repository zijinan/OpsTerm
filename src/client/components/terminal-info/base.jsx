/**
 * show base terminal info, id sessionID
 */
import { Component } from 'react'
import {
  Switch,
  Space,
  Button,
  Alert,
  Tag
} from 'antd'
import defaults from '../../common/default-setting'
import { toggleTerminalLog, toggleTerminalLogTimestamp, setTerminalLogPath } from '../terminal/terminal-apis'
import {
  ClockCircleOutlined,
  BorderlessTableOutlined,
  DatabaseOutlined,
  BarsOutlined,
  ApiOutlined,
  PartitionOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import { refs } from '../common/ref'
import LogPathEdit from './log-path-edit'

const e = window.translate

const mapper = {
  uptime: <ClockCircleOutlined />,
  cpu: <BorderlessTableOutlined />,
  mem: <DatabaseOutlined />,
  activities: <BarsOutlined />,
  network: <ApiOutlined />,
  disks: <PartitionOutlined />
}

export default class TerminalInfoBase extends Component {
  state = {
    saveTerminalLogToFile: false,
    addTimeStampToTermLog: false,
    logPath: ''
  }

  componentDidMount () {
    this.getState()
  }

  componentWillUnmount () {
    clearTimeout(this.timer)
  }

  handleToggleTimestamp = () => {
    const { saveTerminalLogToFile, addTimeStampToTermLog } = this.state
    const {
      pid
    } = this.props
    toggleTerminalLogTimestamp(
      pid
    )
    const nv = !addTimeStampToTermLog
    this.setState({
      addTimeStampToTermLog: nv
    })
    refs.get('term-' + pid)?.setState({
      addTimeStampToTermLog: nv,
      saveTerminalLogToFile
    })
  }

  toggleTerminalLogInfo = (h) => {
    const { terminalInfos } = this.props
    const nv = terminalInfos.includes(h)
      ? terminalInfos.filter(f => f !== h)
      : [...terminalInfos, h]
    window.store.setConfig({
      terminalInfos: nv
    })
  }

  onLogPathChange = (v) => {
    const { pid } = this.props
    setTerminalLogPath(pid, v)
    refs.get('term-' + pid)?.setState({
      logPath: v
    })
    this.setState({
      logPath: v
    })
  }

  handleToggle = () => {
    const { saveTerminalLogToFile, addTimeStampToTermLog } = this.state
    const {
      pid
    } = this.props
    toggleTerminalLog(
      pid
    )
    const nv = !saveTerminalLogToFile
    this.setState({
      saveTerminalLogToFile: nv
    })
    refs.get('term-' + pid)?.setState({
      saveTerminalLogToFile: nv,
      addTimeStampToTermLog
    })
  }

  getState = () => {
    const {
      pid
    } = this.props
    const term = refs.get('term-' + pid)
    if (term) {
      this.setState({
        saveTerminalLogToFile: term.state.saveTerminalLogToFile,
        addTimeStampToTermLog: term.state.addTimeStampToTermLog,
        logPath: term.state.logPath
      })
    } else {
      this.timer = setTimeout(this.getState, 100)
    }
  }

  renderTimestamp () {
    const { saveTerminalLogToFile, addTimeStampToTermLog } = this.state
    if (!saveTerminalLogToFile) {
      return null
    }
    const name = e('addTimeStampToTermLog')
    return (
      <Switch
        checkedChildren={name}
        unCheckedChildren={name}
        checked={addTimeStampToTermLog}
        onChange={this.handleToggleTimestamp}
        className='mg1b'
      />
    )
  }

  renderInfoSelection () {
    const {
      terminalInfos
    } = this.props
    return (
      <Space.Compact className='width-100'>
        {
          defaults.terminalInfos.map(f => {
            const type = terminalInfos.includes(f) ? 'primary' : 'default'
            return (
              <Button
                key={f + 'term-info-sel'}
                type={type}
                size='small'
                onClick={() => this.toggleTerminalLogInfo(f)}
                className='cap'
                icon={mapper[f]}
              >
                {f}
              </Button>
            )
          })
        }
      </Space.Compact>
    )
  }

  renderMonitorStatus () {
    const {
      isRemote,
      terminalInfos,
      monitorStatus = {}
    } = this.props
    if (!isRemote) {
      return null
    }
    const names = (terminalInfos || []).filter(name => defaults.terminalInfos.includes(name))
    const statuses = names
      .map(name => monitorStatus[name])
      .filter(Boolean)
    const errors = statuses.filter(status => status.state === 'error')
    const okCount = statuses.filter(status => status.state === 'ok').length
    const loadingCount = names.length - statuses.length +
      statuses.filter(status => status.state === 'loading').length

    return (
      <div className='terminal-info-monitor-status'>
        <div className='terminal-info-monitor-tags'>
          <Tag color={errors.length ? 'warning' : 'green'}>
            监控 {okCount}/{names.length}
          </Tag>
          {
            loadingCount > 0
              ? <Tag>加载中 {loadingCount}</Tag>
              : null
          }
        </div>
        {
          errors.length
            ? (
              <Alert
                showIcon
                type='warning'
                message='监控已降级'
                description={
                  <ul className='terminal-info-monitor-errors'>
                    {
                      errors.map(status => (
                        <li key={status.name}>
                          <b>{status.name}</b>: {status.message}
                        </li>
                      ))
                    }
                  </ul>
                }
              />
              )
            : null
        }
      </div>
    )
  }

  renderMonitorToolbar () {
    const {
      isRemote,
      refreshMonitor
    } = this.props
    if (!isRemote) {
      return null
    }
    return (
      <div className='terminal-info-monitor-toolbar'>
        <Button
          size='small'
          icon={<ReloadOutlined />}
          onClick={refreshMonitor}
        >
          {e('reload')}
        </Button>
        {this.renderMonitorStatus()}
      </div>
    )
  }

  render () {
    const {
      id,
      logName,
      pid
    } = this.props
    const { saveTerminalLogToFile, logPath } = this.state
    const name = e('saveTerminalLogToFile')
    return (
      <div className='terminal-info-section terminal-info-base'>
        <div className='fix'>
          <span className='fleft'><b>ID:</b> {id}</span>
          <span className='fright'>
            <Switch
              checkedChildren={name}
              unCheckedChildren={name}
              checked={saveTerminalLogToFile}
              onChange={this.handleToggle}
              className='mg1r mg1b'
            />
            {
              this.renderTimestamp()
            }
          </span>
        </div>
        <div className='pd2y'>
          {
            this.renderInfoSelection()
          }
        </div>
        {this.renderMonitorToolbar()}
        <LogPathEdit
          pid={pid}
          logPath={logPath}
          logName={logName}
          setLogPath={this.onLogPathChange}
        />
      </div>
    )
  }
}
