# Slice 2.1 主机管理信息架构整理

## 目标

把侧边栏书签树整理成后续可承载运维工作台信息的主机树入口，同时保持现有 bookmark / bookmarkGroup 数据结构不变。

## 本次完成

- 新增主机树视图模型工具 `src/client/common/host-tree-view.js`：
  - 生成主机 endpoint、连接类型、认证类型、健康状态、安全状态、最近连接时间等 UI 元数据。
  - 递归统计分组内主机数量和 SSH 数量。
  - 在 `hideIP` 模式下对主机 endpoint 进行掩码，并让搜索只匹配掩码后的主机文本。
  - 提供书签导出脱敏能力，递归移除 `password`、`passphrase`、`privateKey`、`token`、`secret`、`credential`、`certificate` 等敏感字段。
- 增强书签树 UI：
  - 分组行显示主机数量，为后续健康/安全聚合预留位置。
  - 主机行显示连接类型、脱敏 endpoint 和状态点。
  - 主机行 DOM 增加 `data-health-state`、`data-security-state`、`data-last-connection-time`，后续可直接接入服务器监控和主机指纹状态。
  - 侧边栏静态主机树增加快速连接图标，点击后直接打开对应书签。
- 缩短新建 SSH 主机路径：
  - 新建 bookmark 的初始数据显式设置为 `type: ssh`、`enableSsh: true`、`enableSftp: true`。
  - 不迁移、不改写已有 bookmark 记录。
- 导出安全：
  - 书签导出改为使用脱敏后的数据，不再把密码、私钥、passphrase、token 等字段写入导出 JSON。

## 修改文件

- `src/client/common/host-tree-view.js`
- `src/client/common/init-setting-item.js`
- `src/client/store/system-menu.js`
- `src/client/components/tree-list/tree-list-rows.js`
- `src/client/components/tree-list/tree-list.jsx`
- `src/client/components/tree-list/tree-list-row.jsx`
- `src/client/components/tree-list/tree-list-item.jsx`
- `src/client/components/tree-list/tree-item-op.jsx`
- `src/client/components/tree-list/tree-list.styl`
- `src/client/components/tree-list/bookmark-toolbar.jsx`
- `test/unit-ci/host-tree-view.spec.js`
- `test/e2e/007.basic.bookmarks.spec.js`

## 验收方式

- 已执行自动化：
  - `node --test test/unit-ci/host-tree-view.spec.js`
  - `npm run lint`
  - `npm run test-unit-ci`
  - `npm run build`
- 已执行启动 smoke：
  - `npm run prepare-file`
  - 直接启动 `.\node_modules\.bin\electron.cmd work/app/app.js --disable-gpu --disable-dev-shm-usage`，8 秒后进程仍存活。
- E2E 现状：
  - `test/e2e/007.basic.bookmarks.spec.js` 已增补新建 SSH/SFTP 默认值断言。
  - 本机首次运行时缺少 `@playwright/test`/`playwright`，已按项目脚本版本安装 `1.28.1` 到 `node_modules`。
  - 在 Node v24.15.0 + Playwright 1.28.1 下，单跑 007 会在 Electron launch 阶段报 `Execution context was destroyed, most likely because of a navigation.`；直接 Electron smoke 正常，后续需要升级 e2e runner 或固定兼容 Node 版本后再跑。
- 手动：
  - 新增 SSH 主机，确认默认打开 SSH/SFTP，端口仍为 22。
  - 编辑、删除、移动书签和分组，确认旧结构可用。
  - 开启 `hideIP` 后确认主机树 endpoint 被掩码，搜索不匹配未掩码 IP。
  - 导出书签 JSON，确认不包含密码、私钥、passphrase、token 等敏感字段。

## 安全影响

- 正向影响：
  - 导出文件默认脱敏，降低配置文件外发导致凭据泄露的风险。
  - 主机树复用并增强 `hideIP` 隐私逻辑，减少投屏或截图时暴露真实 IP 的概率。
  - 状态字段只作为 UI 元数据，不保存新 secret，不改变 SSH/SFTP 底层连接逻辑。
- 边界：
  - 本 Slice 不迁移历史明文字段，凭据安全存储在 Slice 2.2 继续处理。
  - 本 Slice 不启用云同步，不上传主机树数据。
  - 本 Slice 不重构 SSH/SFTP 底层，只整理入口和导出安全。

## 后续衔接

- Slice 2.2 可把 `host-tree-view` 的安全状态接入主机指纹信任结果。
- Slice 2.4 可把服务器监控结果写入 `healthState`，主机树无需再改数据结构。
- Slice 3.3 可复用 `buildSafeBookmarkExport` 做导入预览和敏感字段确认。
