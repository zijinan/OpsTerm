# Slice 4.1 运维仪表盘首页

## 目标

将无会话首页升级为 OpsTerm 运维仪表盘：启动后直接展示最近连接、收藏主机、传输队列、快捷命令与安全提醒，并提供新建 SSH、导入配置、本地终端等主操作入口。

## 本次改动

- `src/client/common/dashboard-data.js`
  - 新增 Dashboard 数据摘要模块。
  - 统一从 bookmarks、history、fileTransfers、quickCommands 与 config 中构建首页快照。
  - 首页只消费脱敏摘要，不直接渲染 bookmark/history 原始对象。
  - IP 默认按 Dashboard 安全策略脱敏，用户名样式文本替换为 `用户@`。
  - 私钥、password、passphrase、token、secret、credential 形式文本进入首页前会脱敏。
  - 大量数据会裁剪：最近连接 5 条、收藏主机 6 条、传输 4 条、快捷命令 6 条。

- `src/client/components/dashboard/ops-dashboard.jsx`
  - 新增运维仪表盘首页组件。
  - 首屏包含操作区、主机资产统计、最近连接、收藏主机、传输队列、快捷命令、安全提醒。
  - 最近连接与收藏主机支持点击快速打开。
  - 无数据时显示空状态插画与明确操作入口。
  - 快捷命令首页只展示名称，点击进入命令管理，不在无会话状态直接执行命令。

- `src/client/components/dashboard/ops-dashboard.styl`
  - 新增暗色优先、低干扰、科技感的 Dashboard 样式。
  - 使用克制网格、青蓝边线、紧凑信息密度，不做营销式落地页布局。
  - 响应式覆盖 1366x768 与 1920x1080 常用窗口宽度。

- `src/client/components/tabs/no-session.jsx`
  - 无会话入口从旧 Logo/历史列表替换为运维仪表盘首页。

- `test/unit-ci/dashboard-data.spec.js`
  - 新增 Dashboard 数据层安全与裁剪测试。

## 验收方式

- 空数据：
  - 首页显示新建 SSH、导入配置、本地终端入口。
  - 最近连接、收藏主机、传输、快捷命令区域都有明确空状态。

- 少量主机：
  - 最近连接和收藏主机可点击打开。
  - 首页不显示完整 IP 或用户名。
  - 安全提醒展示主机指纹、终端日志、同步和更新状态。

- 大量主机：
  - 列表按上限裁剪，不撑破布局。
  - 1366x768 下 Dashboard 可滚动且不遮挡标签栏。
  - 1920x1080 下三列工作台保持高信息密度。

## 安全影响

正向影响：

- Dashboard 不直接渲染原始 bookmark、history 或 quick command command 字段。
- IP、用户名样式、私钥和 secret-looking 文本进入首页前统一脱敏。
- 快捷命令在无会话首页不直接执行，避免误触危险命令。
- 终端日志、自动同步、主机指纹状态进入安全提醒，但不展示日志路径、token、同步口令或私钥内容。

剩余风险：

- 该 Slice 只做首页摘要与入口，不采集真实主机健康数据；真实健康标签属于 Slice 4.2。
- 视觉检查已通过构建与样式审查，真实 Electron 窗口下的人工截图验收仍建议在合并前补一次。
