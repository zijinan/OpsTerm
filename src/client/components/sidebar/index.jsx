import {
  BookOutlined,
  InfoCircleOutlined,
  PlusCircleOutlined,
  QuestionCircleOutlined,
  SettingOutlined,
  UpCircleOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import { Tooltip, Popover } from 'antd'
import SideBarPanel from './sidebar-panel'
import TransferList from './transfer-list'
import MenuBtn from '../sys-menu/menu-btn'
import QuickConnect from '../tabs/quick-connect'
import {
  packInfo,
  sidebarWidth,
  settingMap,
  modals
} from '../../common/constants'
import SideIcon from './side-icon'
import SidePanel from './side-panel'
import hasActiveInput from '../../common/has-active-input'
import './sidebar.styl'

const e = window.translate
const HELP_TITLE = '帮助'

export default function Sidebar (props) {
  const {
    height,
    upgradeInfo,
    settingTab,
    settingItem,
    leftSidebarWidth,
    pinned,
    fileTransfers,
    openedSideBar,
    transferHistory,
    transferTab,
    showModal,
    showInfoModal,
    sidebarPanelTab
  } = props

  const { store } = window

  const handleClickOutside = (event) => {
    // Don't close if pinned or has active input
    if (store.pinned || hasActiveInput()) {
      return
    }

    // Check if click is outside the sidebar panel
    const sidebarPanel = document.querySelector('.sidebar-panel')
    if (sidebarPanel && !sidebarPanel.contains(event.target)) {
      store.setOpenedSideBar('')
      document.removeEventListener('click', handleClickOutside)
    }
  }

  const handleClickBookmark = () => {
    if (showModal) {
      store.showModal = 0
    }
    if (pinned) {
      return
    }
    if (openedSideBar === 'bookmarks') {
      // Remove listener when closing
      document.removeEventListener('click', handleClickOutside)
      store.setOpenedSideBar('')
    } else {
      // Add listener when opening, with slight delay to avoid conflict with this click
      setTimeout(() => {
        document.addEventListener('click', handleClickOutside)
      }, 0)
      store.setOpenedSideBar('bookmarks')
    }
  }

  const handleShowUpgrade = () => {
    window.store.upgradeInfo.showUpgradeModal = true
  }

  const handleOpenHelp = () => {
    window.pre.openExternal(packInfo.knownIssuesLink || packInfo.homepage)
  }

  const {
    onNewSsh,
    openSetting,
    openAbout,
    setLeftSidePanelWidth
  } = store
  const {
    showUpgradeModal,
    upgradePercent,
    checkingRemoteVersion,
    shouldUpgrade
  } = upgradeInfo
  const showSetting = showModal === modals.setting
  const settingActive = showSetting && settingTab === settingMap.setting && settingItem.id === 'setting-common'
  const bookmarksActive = showSetting && settingTab === settingMap.bookmarks
  const sideProps = openedSideBar
    ? {
        className: 'sidebar-list',
        style: {
          width: `${leftSidebarWidth}px`
        }
      }
    : {
        className: 'sidebar-list'
      }
  const sidebarProps = {
    className: `sidebar type-${openedSideBar}`,
    style: {
      width: sidebarWidth,
      height
    }
  }
  const transferProps = {
    fileTransfers,
    transferTab,
    transferHistory
  }
  return (
    <div {...sidebarProps}>
      <div className='sidebar-bar btns'>
        <div className='sidebar-brand'>
          <MenuBtn store={store} config={store.config} />
        </div>
        <div className='sidebar-nav-main'>
          <SideIcon
            title={e('newBookmark')}
          >
            <PlusCircleOutlined
              className='font22 iblock control-icon'
              onClick={onNewSsh}
            />
          </SideIcon>
          <SideIcon title={e('quickConnect')}>
            <Popover
              content={<QuickConnect inputOnly />}
              trigger='click'
              placement='right'
            >
              <ThunderboltOutlined
                className='font20 iblock control-icon'
              />
            </Popover>
          </SideIcon>
          <SideIcon
            title={e(settingMap.bookmarks)}
            active={bookmarksActive}
          >
            <BookOutlined
              onClick={handleClickBookmark}
              className='font20 iblock control-icon'
            />
          </SideIcon>
          <TransferList {...transferProps} />
        </div>
        <div className='sidebar-nav-bottom'>
          <SideIcon
            title={e(settingMap.setting)}
            active={settingActive}
          >
            <SettingOutlined className='iblock font20 control-icon' onClick={openSetting} />
          </SideIcon>

          <SideIcon title={HELP_TITLE}>
            <QuestionCircleOutlined
              className='iblock font18 control-icon'
              onClick={handleOpenHelp}
            />
          </SideIcon>

          <SideIcon
            title={e('about')}
            active={showInfoModal}
          >
            <InfoCircleOutlined
              className='iblock font18 control-icon open-about-icon'
              onClick={openAbout}
            />
          </SideIcon>
          {
            !checkingRemoteVersion && !showUpgradeModal && shouldUpgrade
              ? (
                <Tooltip
                  title={`${e('upgrading')} ${upgradePercent || 0}%`}
                  placement='right'
                >
                  <div
                    className='control-icon-wrap'
                  >
                    <UpCircleOutlined
                      className='iblock font18 control-icon upgrade-icon'
                      onClick={handleShowUpgrade}
                    />
                  </div>
                </Tooltip>
                )
              : null
          }
        </div>
      </div>
      <SidePanel
        sideProps={sideProps}
        setLeftSidePanelWidth={setLeftSidePanelWidth}
        leftSidebarWidth={leftSidebarWidth}
      >
        <SideBarPanel
          pinned={pinned}
          sidebarPanelTab={sidebarPanelTab}
        />
      </SidePanel>
    </div>
  )
}
