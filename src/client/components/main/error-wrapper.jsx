import React from 'react'
import { FrownOutlined, ReloadOutlined, CopyOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import {
  logoPath1,
  packInfo,
  productIdentity,
  isMac,
  isWin
} from '../../common/constants'
import Link from '../common/external-link'
import { copy } from '../../common/clipboard'
import compare from '../../common/version-compare'

const version = packInfo.version
const os = isMac ? 'mac' : isWin ? 'windows' : 'linux'
const isVersion2OrAbove = compare(version, '2.0.0') >= 0

const userDataPath = {
  mac: `~/Library/Application\\ Support/${productIdentity.dataDirName}/users/default_user`,
  linux: `~/.config/${productIdentity.dataDirName}/users/default_user`,
  windows: `C:\\Users\\your-user-name\\AppData\\Roaming\\${productIdentity.dataDirName}\\users\\default_user`
}

const troubleshootContent = {
  runInCommandLine: {
    mac: `/Applications/${productIdentity.productName}.app/Contents/MacOS/${productIdentity.productName}`,
    linux: `path/to/${productIdentity.packageName}`,
    windows: `path\\to\\${productIdentity.executableName}.exe`
  },
  clearConfig: {
    mac: isVersion2OrAbove
      ? `rm -rf ${userDataPath.mac}/${productIdentity.dbFileBaseName}_data.db`
      : `rm -rf ${userDataPath.mac}/${productIdentity.dbFileBaseName}.data.nedb`,
    linux: isVersion2OrAbove
      ? `rm -rf ${userDataPath.linux}/${productIdentity.dbFileBaseName}_data.db`
      : `rm -rf ${userDataPath.linux}/${productIdentity.dbFileBaseName}.data.nedb`,
    windows: isVersion2OrAbove
      ? `Delete ${userDataPath.windows}\\${productIdentity.dbFileBaseName}_data.db`
      : `Delete ${userDataPath.windows}\\${productIdentity.dbFileBaseName}.data.nedb`
  },
  backupData: {
    mac: `cp -r ${userDataPath.mac} ~/Desktop/${productIdentity.dataDirName}_backup_${Date.now()}`,
    linux: `cp -r ${userDataPath.linux} ~/Desktop/${productIdentity.dataDirName}_backup_${Date.now()}`,
    windows: `xcopy "${userDataPath.windows}\\*" "%USERPROFILE%\\Desktop\\${productIdentity.dataDirName}_backup_${Date.now()}" /E /I`
  }
}

export default class ErrorBoundary extends React.PureComponent {
  constructor (props) {
    super(props)
    this.state = {
      hasError: false,
      error: {}
    }
  }

  componentDidCatch (error) {
    console.error(error)
    this.setState({
      hasError: true,
      error
    })
  }

  handleReload = () => {
    window.location.reload()
  }

  renderIconCopy = (cmd) => {
    return (
      <CopyOutlined
        className='mg2l pointer'
        onClick={() => copy(cmd)}
      />
    )
  }

  renderTroubleShoot = () => {
    if (window.et.isWebApp) {
      return this.renderContacts()
    }
    return (
      <div className='pd1y wordbreak'>
        <h2>排查信息</h2>
        <p>{packInfo.productName || packInfo.name} 版本：{packInfo.version}，系统：{os}</p>
        {
          Object.keys(troubleshootContent).map((k, i) => {
            const v = troubleshootContent[k]
            const cmd = v[os]
            return (
              <div className='pd1b' key={k}>
                <h3>{this.getTroubleshootTitle(k)} {this.renderIconCopy(cmd)}</h3>
                <p><code>{cmd}</code></p>
              </div>
            )
          })
        }
        {this.renderContacts()}
      </div>
    )
  }

  getTroubleshootTitle (key) {
    return {
      runInCommandLine: '命令行启动',
      clearConfig: '清理配置',
      backupData: '备份数据'
    }[key] || key
  }

  renderContacts () {
    const {
      bugs: {
        url: bugReportLink
      }
    } = packInfo
    const bugUrl = `${bugReportLink}/new/choose`
    return (
      <>
        <div className='pd1b'>
          <Link to={bugUrl}>问题反馈</Link>
        </div>
        <div className='pd1b'>
          <span>如需支持，请通过问题反馈链接提交错误信息和复现步骤。</span>
        </div>
      </>
    )
  }

  render () {
    if (this.state.hasError) {
      const { stack, message } = this.state.error
      return (
        <div className='pd3 error-wrapper'>
          <div className='pd2y'>
            <img src={logoPath1} className='iblock mwm-100' />
          </div>
          <h1>
            <FrownOutlined className='mg1r iblock' />
            <span className='iblock mg1r'>页面加载出错</span>
            <Button
              onClick={this.handleReload}
              icon={<ReloadOutlined />}
            >
              重新加载
            </Button>
          </h1>
          <div className='pd1y'>{message}</div>
          <div className='pd1y'>{stack}</div>
          {
            this.renderTroubleShoot()
          }
        </div>
      )
    }
    return this.props.children
  }
}
