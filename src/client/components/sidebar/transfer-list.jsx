import { memo } from 'react'
import {
  SwapOutlined
} from '@ant-design/icons'
import {
  Badge,
  Popover,
  Tooltip
} from 'antd'
import TransferModal from './transfer-modal'
import './transfer.styl'

const e = window.translate

export default memo(function TransferList (props) {
  const {
    fileTransfers,
    transferTab,
    transferHistory
  } = props
  const len = fileTransfers.length
  if (!len && !transferHistory.length) {
    return null
  }
  const color = fileTransfers.some(item => item.error) ? 'red' : 'green'
  const bdProps = {
    count: len,
    size: 'small',
    offset: [-10, -5],
    color,
    overflowCount: 99
  }
  const transferModalProps = {
    fileTransfers,
    transferHistory,
    transferTab
  }
  const popProps = {
    placement: 'right',
    destroyOnHidden: true,
    overlayClassName: 'transfer-list-card',
    content: <TransferModal {...transferModalProps} />
  }
  return (
    <Tooltip title={e('fileTransfers')} placement='right' mouseEnterDelay={0.25}>
      <div
        className='control-icon-wrap'
      >
        <Popover
          {...popProps}
        >
          <Badge
            {...bdProps}
          >
            <SwapOutlined
              className='iblock font20 control-icon'
            />
          </Badge>
        </Popover>
      </div>
    </Tooltip>
  )
})
