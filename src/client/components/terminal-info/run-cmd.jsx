/**
 * run fixed monitoring commands in remote terminal
 */

import { runCmd } from '../terminal/terminal-apis'
import { useEffect } from 'react'
import wait from '../../common/wait'
import monitoring from './monitoring'

const {
  buildMonitorCommand,
  parseMonitorCommandResult,
  sanitizeMonitorError,
  createMonitorFailure,
  formatMonitorResult,
  getMonitorOptions
} = monitoring

export async function runCmds (props, cmds) {
  const {
    pid
  } = props
  const ress = []
  for (const cmd of cmds) {
    try {
      const res = await runCmd(pid, buildMonitorCommand(cmd))
      const parsed = parseMonitorCommandResult(res)
      if (!parsed.ok) {
        return {
          ok: false,
          error: parsed.error,
          outputs: ress
        }
      }
      ress.push(parsed.stdout || '')
    } catch (err) {
      return {
        ok: false,
        error: sanitizeMonitorError(err.message),
        outputs: ress
      }
    }
  }
  return {
    ok: true,
    outputs: ress
  }
}

function setMonitorStatus (props, name, status) {
  props.setState(prevState => {
    const monitorStatus = {
      ...(prevState.monitorStatus || {}),
      [name]: status
    }
    return {
      monitorStatus
    }
  })
}

function setMonitorLoading (props, name) {
  props.setState(prevState => {
    const prevStatus = prevState.monitorStatus?.[name]
    const status = prevStatus?.state === 'ok'
      ? {
          ...prevStatus,
          stale: true
        }
      : {
          name,
          state: 'loading',
          message: '',
          updatedAt: Date.now()
        }
    return {
      monitorStatus: {
        ...(prevState.monitorStatus || {}),
        [name]: status
      }
    }
  })
}

function InfoGetter (props) {
  const {
    name,
    cmd,
    cmds,
    interval,
    formatter,
    delay
  } = props.options
  const { pid, monitorRefreshId } = props
  const cms = cmds || [cmd]

  useEffect(() => {
    let cancelled = false
    let running = false

    const run = async (waitTime = delay) => {
      if (running) {
        return
      }
      running = true
      setMonitorLoading(props, name)
      await wait(waitTime)
      if (cancelled) {
        running = false
        return
      }
      const result = await runCmds(props, cms)
      if (cancelled) {
        running = false
        return
      }
      if (!result.ok) {
        const failure = createMonitorFailure(name, result.error)
        props.setState({
          ...failure.update
        })
        setMonitorStatus(props, name, failure.status)
        running = false
        return
      }
      const formatted = formatMonitorResult({
        name,
        formatter
      }, result.outputs)
      props.setState({
        ...formatted.update
      })
      setMonitorStatus(props, name, formatted.status)
      running = false
    }

    run(monitorRefreshId ? 0 : delay)
    const ref = setInterval(() => run(0), interval)
    return () => {
      cancelled = true
      clearInterval(ref)
    }
  }, [pid, monitorRefreshId])
  return null
}

export default (props) => {
  if (!props.isRemote) {
    return null
  }
  const terminalInfos = props.terminalInfos || []
  return getMonitorOptions()
    .filter(options => terminalInfos.includes(options.name))
    .map(options => {
      return (
        <InfoGetter
          key={'info-getter-' + options.name}
          {...props}
          options={options}
        />
      )
    })
}
