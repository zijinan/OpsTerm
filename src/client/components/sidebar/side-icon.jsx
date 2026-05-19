import classNames from 'classnames'
import { Tooltip } from 'antd'

export default function SideIcon (props) {
  const {
    show,
    className,
    title = '',
    active,
    children
  } = props
  if (show === false) {
    return null
  }
  const cls = classNames(className, 'control-icon-wrap', {
    active
  })
  const node = (
    <div className={cls}>
      {children}
    </div>
  )
  return title
    ? (
      <Tooltip title={title} placement='right' mouseEnterDelay={0.25}>
        {node}
      </Tooltip>
      )
    : node
}
