import React from 'react'
import {
  KeyOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons'
import {
  Alert,
  Typography
} from 'antd'
import './setting.styl'

const { Paragraph } = Typography

export default function SettingPasswords () {
  return (
    <div className='setting-passwords'>
      <div className='setting-passwords-header'>
        <h3>
          <KeyOutlined /> 凭据安全
        </h3>
      </div>
      <Alert
        type='info'
        showIcon
        icon={<SafetyCertificateOutlined />}
        message='已关闭全局密码管理'
        description='OpsTerm 不再枚举、复制或批量修改所有已保存密码。SSH 登录凭据由当前主机配置引用，并通过本机安全凭据仓库读取。'
      />
      <Paragraph className='pd2t'>
        如需修改某台主机的密码，请进入对应主机编辑页更新凭据。保存后数据库仅保留 credentialRef，不会把密码、私钥或 passphrase 写入 bookmark/profile 记录。
      </Paragraph>
    </div>
  )
}
