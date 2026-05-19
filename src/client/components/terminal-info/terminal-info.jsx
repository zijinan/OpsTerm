/**
 * info content module
 */

import { PureComponent } from 'react'
import TerminalInfoBase from './base'
import TerminalInfoUp from './up'
import TerminalInfoNetwork from './network'
import TerminalInfoResource from './resource'
import TerminalInfoActivities from './activity'
import TerminalInfoDisk from './disk'
import RunCmd from './run-cmd'
import { runCmd } from '../terminal/terminal-apis'
import './terminal-info.styl'

function getDefaultState () {
  return {
    uptime: '',
    cpu: '',
    mem: {},
    swap: {},
    activities: [],
    disks: [],
    network: {},
    monitorStatus: {},
    monitorRefreshId: 0
  }
}

export default class TerminalInfoContent extends PureComponent {
  state = getDefaultState()

  componentDidUpdate (prevProps) {
    if (prevProps.pid !== this.props.pid) {
      this.setState(getDefaultState())
    }
  }

  setStateRef = (...args) => {
    this.setState(...args)
  }

  refreshMonitor = () => {
    this.setState({
      monitorRefreshId: Date.now()
    })
  }

  killProcess = async (id) => {
    const {
      pid
    } = this.props
    const cmd = `kill ${id}`
    runCmd(pid, cmd)
  }

  render () {
    const { props, state } = this
    return (
      <>
        <TerminalInfoBase
          {...props}
          {...state}
          refreshMonitor={this.refreshMonitor}
        />
        <TerminalInfoUp {...props} {...state} />
        <TerminalInfoResource
          {...props} {...state}
        />
        <TerminalInfoActivities
          {...props}
          {...state}
          killProcess={this.killProcess}
        />
        <TerminalInfoNetwork {...props} {...state} />
        <TerminalInfoDisk {...props} {...state} />
        <RunCmd
          {...props}
          monitorRefreshId={state.monitorRefreshId}
          setState={this.setStateRef}
        />
      </>
    )
  }
}
