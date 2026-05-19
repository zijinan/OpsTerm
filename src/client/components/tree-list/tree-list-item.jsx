/**
 * tree list for bookmarks
 */

import { memo } from 'react'
import { createTitleTag } from '../../common/create-title'
import classnames from 'classnames'
import highlight from '../common/highlight'
import uid from '../../common/uid'

function areEqual (prevProps, nextProps) {
  const prevSelected = prevProps.selectedItemId === prevProps.item.id
  const nextSelected = nextProps.selectedItemId === nextProps.item.id
  const prevSearchSelected = Boolean(prevProps.searchSelected)
  const nextSearchSelected = Boolean(nextProps.searchSelected)
  const prevHostMeta = prevProps.hostMeta || {}
  const nextHostMeta = nextProps.hostMeta || {}
  const prevGroupMeta = prevProps.groupMeta || {}
  const nextGroupMeta = nextProps.groupMeta || {}

  return prevProps.isGroup === nextProps.isGroup &&
    prevProps.parentId === nextProps.parentId &&
    prevProps.staticList === nextProps.staticList &&
    prevProps.keyword === nextProps.keyword &&
    prevSelected === nextSelected &&
    prevSearchSelected === nextSearchSelected &&
    prevProps.item.id === nextProps.item.id &&
    prevProps.itemLevel === nextProps.itemLevel &&
    prevProps.itemColor === nextProps.itemColor &&
    prevProps.itemDescription === nextProps.itemDescription &&
    prevProps.itemLabel === nextProps.itemLabel &&
    prevHostMeta.endpoint === nextHostMeta.endpoint &&
    prevHostMeta.typeLabel === nextHostMeta.typeLabel &&
    prevHostMeta.healthState === nextHostMeta.healthState &&
    prevHostMeta.healthLabel === nextHostMeta.healthLabel &&
    prevHostMeta.healthTitle === nextHostMeta.healthTitle &&
    prevHostMeta.latencyLabel === nextHostMeta.latencyLabel &&
    prevHostMeta.securityState === nextHostMeta.securityState &&
    prevHostMeta.lastConnectionTime === nextHostMeta.lastConnectionTime &&
    prevGroupMeta.hostCount === nextGroupMeta.hostCount &&
    prevGroupMeta.sshCount === nextGroupMeta.sshCount
}

function TreeListItem (props) {
  const onSelect = (e) => {
    props.onSelect(e)
  }

  const onDragOver = e => {
    props.onDragOver(e)
  }

  const onDragStart = e => {
    props.onDragStart(e)
  }

  const onDragEnter = e => {
    props.onDragEnter(e)
  }

  const onDragLeave = e => {
    props.onDragLeave(e)
  }

  const onDrop = e => {
    props.onDrop(e)
  }

  const {
    item,
    isGroup,
    selectedItemId
  } = props
  const cls = classnames(
    {
      selected: selectedItemId === item.id,
      'search-selected': props.searchSelected
    },
    'tree-item',
    {
      'is-category': isGroup,
      level2: item.level === 2
    }
  )
  const tag = isGroup ? '' : createTitleTag(item)
  const colorTag = isGroup && item.color
    ? (
      <span
        className='category-color-tag'
        style={{
          backgroundColor: item.color
        }}
      />
      )
    : null
  const title = isGroup
    ? item.title
    : props.itemLabel
  const titleAll = title + (item.description ? ' - ' + item.description : '')
  const titleHighlight = isGroup
    ? item.title || 'no title'
    : highlight(
      title,
      props.keyword
    )
  const propsAll = {
    className: cls,
    title: titleAll,
    draggable: true,
    'data-item-id': item.id,
    'data-parent-id': props.parentId,
    'data-is-group': isGroup ? 'true' : 'false',
    'data-health-state': props.hostMeta?.healthState || '',
    'data-security-state': props.hostMeta?.securityState || '',
    'data-last-connection-time': props.hostMeta?.lastConnectionTime || '',
    onDragOver,
    onDragStart,
    onDragEnter,
    onDragLeave,
    onDrop
  }
  const titleProps = {
    className: 'tree-item-title elli',
    onClick: onSelect,
    'data-item-id': item.id,
    'data-is-group': isGroup ? 'true' : 'false',
    'data-parent-id': props.parentId
  }
  const key = item.id || uid()
  const groupCount = isGroup && props.groupMeta
    ? (
      <span className='tree-item-group-count'>
        {props.groupMeta.hostCount || 0}
      </span>
      )
    : null
  const hostMeta = !isGroup && props.hostMeta
    ? (
      <span className='tree-item-host-meta'>
        <span className='tree-item-type-chip'>{props.hostMeta.typeLabel}</span>
        {
          props.hostMeta.endpoint
            ? <span className='tree-item-host-endpoint elli'>{props.hostMeta.endpoint}</span>
            : null
        }
        <span
          className={`tree-item-status-dot health-${props.hostMeta.healthState} security-${props.hostMeta.securityState}`}
          title={props.hostMeta.healthTitle}
        />
        <span
          className={`tree-item-health-chip health-${props.hostMeta.healthState}`}
          title={props.hostMeta.healthTitle}
        >
          {props.hostMeta.healthLabel}
        </span>
        {
          props.hostMeta.latencyLabel
            ? (
              <span className='tree-item-latency' title={props.hostMeta.healthTitle}>
                {props.hostMeta.latencyLabel}
              </span>
              )
            : null
        }
      </span>
      )
    : null
  return (
    <div
      {...propsAll}
      key={key}
    >
      <div
        {...titleProps}
      >
        <span className='tree-item-main-title elli'>
          {colorTag}{tag}{titleHighlight}
        </span>
        {groupCount}
        {hostMeta}
      </div>
    </div>
  )
}

export default memo(TreeListItem, areEqual)
