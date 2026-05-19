# Slice 1.1 - 自有应用身份隔离

## 目标

将 Electerm 二开开发版切换到自有应用身份，避免窗口标题、appId、deep link、userData、日志、配置和数据库路径继续复用 Electerm 命名空间。

本 Slice 采用的工作身份：

- 产品名：`OpsTerm`
- npm 包名 / CLI：`opsterm`
- appId：`com.zijin.opsterm`
- deep link scheme：`opsterm://`
- 数据目录名：`opsterm`

这些值后续可以在品牌定稿时集中替换。

## 修改内容

### 应用身份

- 新增 `src/app/common/product-identity.js`，集中定义产品名、appId、scheme、数据目录和 DB 文件名前缀。
- 新增 `src/app/common/app-identity.js`，启动早期执行：
  - `app.setName('OpsTerm')`
  - `app.setPath('userData', %APPDATA%\opsterm)`
  - `app.setAppLogsPath(%APPDATA%\opsterm\logs)`
  - Windows `app.setAppUserModelId('com.zijin.opsterm')`
- 主窗口标题、任务栏身份和 IPC 动态标题改为使用 `OpsTerm`。

### 数据与日志路径

- NeDB 默认目录改为 `%APPDATA%\opsterm\users\default_user\opsterm.*.nedb`。
- SQLite 默认目录改为 `%APPDATA%\opsterm\users\default_user\opsterm.db` 和 `opsterm_data.db`。
- `storage-key.enc` 默认写入 `%APPDATA%\opsterm\users\default_user\storage-key.enc`。
- session 日志默认目录改为 `%APPDATA%\opsterm\session_logs`。
- 自定义模块目录改为 `%APPDATA%\opsterm\custom-modules`。

### 协议与更新源

- `electerm://` 不再作为产品 deep link scheme。
- 新产品 scheme 为 `opsterm://`。
- `build/electron-builder.json` 的 appId、AppX identity 和协议配置已切到 OpsTerm。
- 移除了 electron-builder 中指向上游 GitHub publish 的默认发布配置。
- 更新检查源改为自有占位源 `https://updates.example.invalid/opsterm`，并默认关闭启动自动更新检查，留给 Slice 3.2 设计正式安全更新通道。

### 包身份

- `package.json` 根包名改为 `opsterm`。
- 新增 `productName: "OpsTerm"`。
- CLI bin 改为 `opsterm -> npm/opsterm`。
- `package-lock.json` 根包元数据同步更新。
- `npm/opsterm` 作为新 CLI 启动器，避免继续暴露 `electerm` 命令。

## 验证结果

- JSON 配置校验通过：
  - `package.json`
  - `package-lock.json`
  - `build/electron-builder.json`
- `npm run lint` 通过。
- `npm run test-unit-ci` 通过：15/15。
- `node --test test/unit/quick-connect.spec.js` 通过：79/79。
- 路径脚本验证 SQLite 默认路径：
  - 生成路径包含 `opsterm\users\testuser\opsterm.db`
  - 路径不包含 `electerm`
- 开发服务验证：
  - `http://127.0.0.1:5570`
  - HTTP `200`
  - 页面标题：`OpsTerm`
- Electron 运行态验证：
  - 主窗口标题：`OpsTerm - New terminal`
  - 日志记录：`app identity OpsTerm com.zijin.opsterm opsterm userData C:\Users\zijin\AppData\Roaming\opsterm logs C:\Users\zijin\AppData\Roaming\opsterm\logs`
  - 本地终端连接成功：`ws: connected to terminal -> t3jK5OY_2026-05-18-18-27-51`
- 进程参数验证：
  - `--user-data-dir="C:\Users\zijin\AppData\Roaming\opsterm"`
  - `--app-user-model-id=com.zijin.opsterm`
- 网络观察：
  - Electron 已建立连接均为 `127.0.0.1` 回环连接。
  - 最终重启后未观察到 `updates.example.invalid`、Electerm 上游、GitHub/Gitee 更新源请求。

## 已知残留

- `%APPDATA%\electerm` 在本机仍然存在，但本次运行态使用的是 `%APPDATA%\opsterm`。本 Slice 不删除用户已有 Electerm 数据。
- Electron stderr 仍有 Node SQLite 实验特性警告，沿用 Slice 0.2 记录，生产打包前需要单独确认。
- Vite 日志中仍可能出现已有的 `JSON.parse fails` 本地 localStorage 噪声，未阻断启动，后续稳定性 Slice 再处理。
- `npm/install.js` 已切到 OpsTerm 命名和自有更新信息文件，但完整 npm 全局安装流程需要在打包 Slice 中再验证。

## 安全影响

- 默认运行不再读写 Electerm 数据目录。
- 默认 userData、日志、配置、数据库和 storage key 进入 `opsterm` 命名空间。
- `electerm://` 不再被当前产品解析为 deep link。
- 默认启动更新检查已关闭，避免在自有更新通道未设计完成前访问上游或占位更新源。
- 未新增明文密码、私钥、token 或 AI key。
- 未删除 `LICENSE`，未移除上游版权声明。

## 修改文件

- `package.json`
- `package-lock.json`
- `build/electron-builder.json`
- `build/bin/pug.js`
- `build/vite/dev-server.js`
- `npm/install.js`
- `npm/opsterm`
- `src/app/app.js`
- `src/app/common/product-identity.js`
- `src/app/common/app-identity.js`
- `src/app/common/app-props.js`
- `src/app/common/data-path.js`
- `src/app/common/default-setting.js`
- `src/app/common/parse-quick-connect.js`
- `src/app/common/runtime-constants.js`
- `src/app/lib/command-line.js`
- `src/app/lib/create-app.js`
- `src/app/lib/create-window.js`
- `src/app/lib/custom-require.js`
- `src/app/lib/deep-link.js`
- `src/app/lib/init-app.js`
- `src/app/lib/ipc.js`
- `src/app/lib/nedb.js`
- `src/app/lib/sqlite.js`
- `src/app/lib/storage-key.js`
- `src/app/migrate/migrate-1-to-2.js`
- `src/app/migrate/v1.3.0.js`
- `src/app/server/download-upgrade.js`
- `src/client/common/constants.js`
- `src/client/common/default-log-path.js`
- `src/client/common/default-setting.js`
- `src/client/common/parse-quick-connect.js`
- `src/client/common/update-check.js`
- `src/client/components/main/error-wrapper.jsx`
- `src/client/components/setting-panel/deep-link-control.jsx`
- `src/client/store/load-data.js`
- `test/unit/quick-connect.spec.js`
- `test/unit/db-enc.spec.js`
- `docs/slice-1.1-app-identity.md`

## 验收结论

Slice 1.1 通过。开发版已切换到 `OpsTerm` 身份，运行态 userData 与日志路径进入 `opsterm` 命名空间，deep link scheme 已从 `electerm://` 切到 `opsterm://`，默认自动更新检查关闭，且未引入凭据明文存储或上游版权删除风险。
