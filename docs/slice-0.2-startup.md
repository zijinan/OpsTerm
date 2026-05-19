# Slice 0.2 - 本地开发启动与首屏验证

## 目标

验证当前 Electerm 二开基线可以在 Windows 开发环境中启动前端 Vite 服务和 Electron 桌面壳，确认首屏与本地终端基础链路可用，并记录安全观察与后续风险。

## 执行环境

- 工作目录：`D:\Electerm`
- 操作系统：Windows
- Shell：PowerShell
- 日期：2026-05-18
- 前置状态：Slice 0.1 已完成 `npm i`、`npm run lint`、`npm run test-unit-ci` 基线验证。

## 执行步骤

1. 检查 Vite 端口 `5570` 是否空闲。
2. 确认 native 模块存在：
   - `node_modules\node-pty\build\Release`
   - `node_modules\@serialport\bindings-cpp\build\Release`
3. 启动前端服务：
   - `npm start`
   - 日志：`logs\slice-0.2\vite.out.log`、`logs\slice-0.2\vite.err.log`
4. 验证前端服务：
   - `http://127.0.0.1:5570`
   - HTTP 状态：`200`
   - 页面标题：`electerm`
5. 启动 Electron：
   - `npm run app`
   - 日志：`logs\slice-0.2\electron.out.log`、`logs\slice-0.2\electron.err.log`
6. 发现 Electron 首次启动失败，原因是 `electron` 安装产物缺少 `dist\electron.exe`。
7. 执行修复：
   - `npm rebuild electron`
8. 重新启动 Electron 并验证窗口与本地终端连接。

## 验证结果

- Vite 服务启动成功：
  - 监听地址：`127.0.0.1:5570`
  - 监听进程：`12684`
  - HTTP 验证：`200`
- Electron 桌面壳启动成功：
  - 主窗口标题：`electerm - New terminal`
  - 主进程：`26880`
- 应用内部服务启动成功：
  - 主服务：`127.0.0.1:30975`
  - Session 服务：`127.0.0.1:30976`
- 本地终端链路连接成功：
  - 日志记录：`ws: connected to terminal -> cJ3P87u_2026-05-18-18-05-29`
- Electron 安装产物修复成功：
  - `node_modules\electron\dist\electron.exe` 已存在。

## 安全观察

- 本次启动未配置真实 SSH 主机、云同步账号、AI key、token 或生产凭据。
- Electron 已建立连接观察到的是本机回环地址，用于 Vite、主服务和 Session 服务。
- 未观察到真实远端更新源、云同步服务或外部 AI 服务的已建立连接。
- 日志中出现 `update-check.js`、`upgrade.js`、`ai` 等模块请求，来源为本地 Vite 静态模块加载，不代表已经访问外部网络。
- 未新增明文密码、私钥或 token。
- 未修改 MIT License 或上游版权声明。

## 已发现问题

1. Electron 首次启动失败。
   - 现象：`Electron failed to install correctly...`
   - 原因：早期安装阶段遗留的 Electron 安装产物不完整。
   - 处理：已通过 `npm rebuild electron` 修复。

2. Vite 控制台有多条 `JSON.parse fails SyntaxError: Unexpected end of JSON input`。
   - 触发位置包括：
     - `src/client/common/parse-json-safe.js`
     - `src/client/common/safe-local-storage.js`
     - `src/client/store/init-state.js`
     - `src/client/components/sidebar/history.jsx`
     - `src/client/components/footer/cmd-history.jsx`
   - 判断：不阻断首屏和本地终端启动，但属于后续稳定性清理项。

3. Electron stderr 有 SQLite 实验特性警告。
   - 日志：`ExperimentalWarning: SQLite is an experimental feature and might change at any time`
   - 判断：不阻断 Slice 0.2，但后续生产打包前需要确认 Electron/Node SQLite 使用策略。

4. 开发态 userData 仍使用默认 Electron 路径。
   - 当前观察：`C:\Users\zijin\AppData\Roaming\Electron`
   - 判断：这是 Slice 1.1 的品牌隔离与 userData 路径治理范围，不在 Slice 0.2 中修复。

## 修改文件

- `docs/slice-0.2-startup.md`

## 验收结论

Slice 0.2 通过：当前仓库可以启动 Vite 开发服务和 Electron 桌面壳，首屏窗口可见，本地终端连接链路可用，且本次验证未引入真实凭据、云同步、外部 AI key 或远端更新源风险。

## 下一步

进入 Slice 1.1：应用标识、窗口标题、userData 路径隔离和基础品牌命名治理。
