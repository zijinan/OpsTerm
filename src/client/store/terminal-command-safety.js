import { refs } from '../components/common/ref'
import commandSafety from '../common/command-safety'

const {
  analyzeCommandSafety
} = commandSafety

export function normalizeTerminalCommandTargetIds (targetIds, activeTabId) {
  const ids = Array.isArray(targetIds) && targetIds.length
    ? targetIds
    : [activeTabId]

  return [...new Set(ids.filter(Boolean))]
}

export function getTerminalCommandTargets (store, targetIds) {
  const tabs = Array.isArray(store.tabs) ? store.tabs : []
  return targetIds.map(id => {
    return tabs.find(tab => tab.id === id) || {
      id
    }
  })
}

function appendCommandSafetyAudit (store, risk, options, confirmed) {
  const entry = {
    at: new Date().toISOString(),
    source: options.source || 'terminal-command',
    targetCount: risk.targetCount,
    dangerous: risk.dangerous,
    highRisk: risk.highRisk,
    matchedRules: risk.matchedRules,
    summary: risk.summary,
    confirmed
  }
  const list = Array.isArray(store.commandSafetyAuditLog)
    ? store.commandSafetyAuditLog
    : []
  store.commandSafetyAuditLog = [...list, entry].slice(-100)
}

export async function runCommandWithSafetyCheck (store, command, options = {}) {
  const targetIds = normalizeTerminalCommandTargetIds(
    options.targetIds,
    store.activeTabId
  )
  const targets = options.targets || getTerminalCommandTargets(store, targetIds)
  const source = options.source || 'terminal-command'
  const confirmOptions = {
    ...options,
    source,
    targetCount: targetIds.length,
    targets
  }
  const risk = analyzeCommandSafety(command, confirmOptions)
  const canConfirm = typeof store.confirmCommandExecution === 'function'
  const confirmed = canConfirm
    ? await store.confirmCommandExecution(command, confirmOptions)
    : !risk.dangerous

  appendCommandSafetyAudit(store, risk, confirmOptions, confirmed)

  if (!confirmed) {
    return {
      success: false,
      cancelled: true,
      message: options.cancelMessage || 'Command cancelled by safety policy',
      risk
    }
  }

  targetIds.forEach(id => {
    refs.get('term-' + id)?.runQuickCommand(command, options.inputOnly || false)
  })

  return {
    success: true,
    cancelled: false,
    targetIds,
    risk
  }
}
