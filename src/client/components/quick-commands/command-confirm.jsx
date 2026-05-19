import { Alert, Input, Typography } from 'antd'
import { useState } from 'react'
import Modal from '../common/modal'
import message from '../common/message'
import commandSafety from '../../common/command-safety'

const {
  analyzeCommandSafety,
  summarizeCommandTargets
} = commandSafety

function CommandConfirmContent (props) {
  const {
    risk,
    command,
    targets,
    onPhraseChange
  } = props
  const [phrase, setPhrase] = useState('')
  const targetSummary = summarizeCommandTargets(targets, risk.targetCount)

  function handlePhraseChange (e) {
    const value = e.target.value
    setPhrase(value)
    onPhraseChange(value)
  }

  return (
    <div className='command-confirm-content'>
      <Alert
        type={risk.highRisk ? 'error' : 'warning'}
        showIcon
        message={risk.highRisk ? '高危命令需要明确确认' : '可能存在风险的命令'}
        description={risk.reasons.join('; ')}
      />
      <Typography.Paragraph className='mg1t'>
        <b>目标：</b>{targetSummary.count}（{targetSummary.text}）
      </Typography.Paragraph>
      <Typography.Paragraph>
        <b>命令：</b>
      </Typography.Paragraph>
      <Typography.Paragraph code copyable>
        {risk.summary || command}
      </Typography.Paragraph>
      {risk.requiresTypedConfirm && (
        <Input
          value={phrase}
          onChange={handlePhraseChange}
          placeholder={`输入 ${risk.confirmPhrase} 后继续`}
        />
      )}
    </div>
  )
}

export function confirmCommandExecution (command, options = {}) {
  const risk = analyzeCommandSafety(command, options)

  if (!risk.dangerous) {
    return Promise.resolve(true)
  }

  if (typeof document === 'undefined') {
    return Promise.resolve(false)
  }

  return new Promise(resolve => {
    let confirmPhrase = ''
    let settled = false

    function settle (value) {
      if (!settled) {
        settled = true
        resolve(value)
      }
    }

    Modal.confirm({
      title: risk.highRisk ? '高危命令确认' : '命令执行确认',
      width: 640,
      okText: risk.requiresTypedConfirm ? '确认执行' : '执行命令',
      cancelText: '取消',
      content: (
        <CommandConfirmContent
          risk={risk}
          command={command}
          targets={options.targets || []}
          onPhraseChange={value => {
            confirmPhrase = value
          }}
        />
      ),
      onOk: () => {
        if (risk.requiresTypedConfirm && confirmPhrase !== risk.confirmPhrase) {
          message.error(`请输入 ${risk.confirmPhrase} 后继续`)
          return false
        }
        settle(true)
      },
      onCancel: () => {
        settle(false)
      }
    })
  })
}

export default confirmCommandExecution
