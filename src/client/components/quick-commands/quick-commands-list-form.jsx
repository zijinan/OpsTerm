import {
  Form,
  InputNumber,
  Space,
  Button,
  Input
} from 'antd'
import { MinusCircleOutlined, PlusOutlined, HolderOutlined } from '@ant-design/icons'
import HelpIcon from '../common/help-icon'
import { copy } from '../../common/clipboard'
import { useRef } from 'react'

const FormItem = Form.Item
const FormList = Form.List
const e = window.translate

export default function renderQm (form) {
  const focused = useRef(0)
  const dragIndexRef = useRef(null)

  function handleDragStart (e, index) {
    dragIndexRef.current = index
    e.target.closest('.ant-space-compact')?.classList.add('qm-field-dragging')
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(index))
  }

  function handleDragOver (e, index) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    const el = e.target.closest('.ant-space-compact')
    if (dragIndexRef.current !== index && el) {
      el.classList.add('qm-field-dragover')
    }
  }

  function handleDragLeave (e) {
    e.target.closest('.ant-space-compact')?.classList.remove('qm-field-dragover')
  }

  function handleDrop (e, index, form) {
    e.preventDefault()
    const el = e.target.closest('.ant-space-compact')
    el?.classList.remove('qm-field-dragover')
    const dragIndex = dragIndexRef.current
    if (dragIndex === null || dragIndex === index) {
      dragIndexRef.current = null
      return
    }
    const commands = form.getFieldValue('commands') || []
    const item = commands[dragIndex]
    const newCommands = [...commands]
    newCommands.splice(dragIndex, 1)
    newCommands.splice(index, 0, item)
    form.setFieldValue('commands', newCommands)
    dragIndexRef.current = null
  }

  function handleDragEnd (e) {
    const el = e.target.closest('.ant-space-compact')
    el?.classList.remove('qm-field-dragging')
    el?.classList.remove('qm-field-dragover')
    dragIndexRef.current = null
  }

  function renderItem (field, i, add, remove, form) {
    return (
      <Space.Compact
        align='center'
        className='width-100 mg2b'
        key={field.key}
        draggable
        onDragStart={(e) => handleDragStart(e, i)}
        onDragOver={(e) => handleDragOver(e, i)}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, i, form)}
        onDragEnd={handleDragEnd}
      >
        <HolderOutlined className='mg1r drag' />

        <Space.Addon>{e('delay')}</Space.Addon>
        <FormItem
          label=''
          name={[field.name, 'delay']}
          required
          noStyle
        >
          <InputNumber
            min={1}
            step={1}
            max={65535}
            placeholder={100}
            className='compact-input'
            suffix='ms'
          />
        </FormItem>
        <FormItem
          label=''
          name={[field.name, 'command']}
          required
          className='mg2x'
          noStyle
        >
          <Input.TextArea
            autoSize={{ minRows: 1 }}
            placeholder={e('quickCommand')}
            className='compact-input qm-input'
            onFocus={() => {
              focused.current = i
            }}
          />
        </FormItem>
        <Button
          icon={<MinusCircleOutlined />}
          onClick={() => remove(field.name)}
        />
      </Space.Compact>
    )
  }
  const commonCmds = [
    { cmd: 'ls', desc: '列出目录内容' },
    { cmd: 'cd', desc: '切换当前目录' },
    { cmd: 'pwd', desc: '显示当前工作目录' },
    { cmd: 'cp', desc: '复制文件和目录' },
    { cmd: 'mv', desc: '移动或重命名文件和目录' },
    { cmd: 'rm', desc: '删除文件或目录' },
    { cmd: 'mkdir', desc: '创建新目录' },
    { cmd: 'rmdir', desc: '删除空目录' },
    { cmd: 'touch', desc: '创建空文件或更新时间戳' },
    { cmd: 'chmod', desc: '修改文件权限' },
    { cmd: 'chown', desc: '修改文件所有者和所属组' },
    { cmd: 'cat', desc: '拼接并显示文件内容' },
    { cmd: 'echo', desc: '显示消息或变量值' },
    { cmd: 'grep', desc: '按模式搜索文本' },
    { cmd: 'find', desc: '在目录层级中搜索文件' },
    { cmd: 'df', desc: '查看文件系统磁盘空间' },
    { cmd: 'du', desc: '估算文件空间占用' },
    { cmd: 'top', desc: '显示 Linux 任务' },
    { cmd: 'ps', desc: '显示当前进程快照' },
    { cmd: 'kill', desc: '向进程发送信号' }
  ]

  const cmds = commonCmds.map(c => {
    return (
      <Button
        title={c.desc}
        type='text'
        key={c.cmd}
        size='small'
        onClick={() => {
          copy(c.cmd)
        }}
      >
        <b className='pointer'>{c.cmd}</b>
      </Button>
    )
  })
  const label = (
    <div>
      {e('quickCommands')}
      <HelpIcon
        title={cmds}
      />
    </div>
  )
  return (
    <FormItem label={label}>
      <FormList
        name='commands'
      >
        {
          (fields, { add, remove }, { errors }) => {
            return (
              <>
                {
                  fields.map((field, i) => {
                    return renderItem(field, i, add, remove, form)
                  })
                }
                <FormItem>
                  <Button
                    type='dashed'
                    onClick={() => add()}
                    icon={<PlusOutlined />}
                  >
                    {e('quickCommand')}
                  </Button>
                </FormItem>
              </>
            )
          }
        }
      </FormList>
    </FormItem>
  )
}
