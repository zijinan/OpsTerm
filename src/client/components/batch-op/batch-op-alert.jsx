import React from 'react'
import { Alert } from 'antd'
import ExternalLink from '../common/external-link'

const batchOpWikiLink = 'https://example.invalid/opsterm/docs/batch-operation'

export default function BatchOpAlert () {
  const description = (
    <>
      <p>动作类型：<code>connect, command, sftp_upload, sftp_download</code></p>
      <div><ExternalLink to={batchOpWikiLink}>{batchOpWikiLink}</ExternalLink></div>
    </>
  )

  return (
    <Alert
      description={description}
      type='info'
      showIcon
      className='mg1b'
    />
  )
}
