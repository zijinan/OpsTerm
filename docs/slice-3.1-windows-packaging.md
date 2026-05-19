# Slice 3.1 Windows 打包跑通

## 目标

生成自有品牌 OpsTerm 的 Windows NSIS 安装包，并确认构建过程不依赖管理员符号链接权限、不抢占 Electerm 官方协议、不把敏感测试材料带入产物。

## 本次修改

- `build/bin/build-common.js`
  - 新增 `patchElectronBuilderWindowsRcedit()`。
  - Windows 打包时使用本地 `rcedit` npm 包，绕开 electron-builder 内置 `app-builder rcedit` 下载旧版 `winCodeSign-2.6.0.7z` 的问题。
  - 旧 7z 包包含 macOS 符号链接，普通 Windows 用户态解压会失败。
- `build/bin/build-win-nsis.js`
  - NSIS 打包前应用本地 `rcedit` 补丁。
- `build/bin/prepare.js`
  - 没有安装 `yarn` 时显式跳过 `yarn autoclean`，避免打包准备阶段出现“命令报错但脚本仍成功”的假阳性。
- `build/electron-builder.json`
  - Windows 安装包默认只声明自有 `opsterm://` 协议。
  - 不再默认声明 `ssh://`、`telnet://`、`rdp://`、`vnc://`、`serial://`、`spice://`，避免安装包抢占系统通用协议处理器。
- `package.json` / `package-lock.json`
  - 新增 dev dependency：`rcedit@5.0.2`，仅用于 Windows 构建期资源写入。
- `src/client/components/batch-op/batch-op-editor.jsx`
  - 示例工作流密码字段改为空字符串，避免示例密码占位符进入产物。

## 构建结果

- 命令：`npm run b`
  - 结果：通过。
  - 说明：`work/app` 安装生产依赖时显示 `0 vulnerabilities`。
- 命令：`npm run pb`
  - 结果：通过。
- 命令：`node build/bin/build-win-nsis.js`
  - 结果：通过。
  - 产物：`dist/OpsTerm-3.9.25-win-x64-installer.exe`
  - Block map：`dist/OpsTerm-3.9.25-win-x64-installer.exe.blockmap`
  - SHA256：`F0D942CF6274497E4A780B0B3ACA5B5AECBC937CF8B06873716C69931DFABEEC`

## 验证

- `npm run test-unit-ci`
  - 结果：43 个测试通过。
- `npm run lint`
  - 结果：通过。
- 产物身份检查：
  - `appId`: `com.zijin.opsterm`
  - `productName`: `OpsTerm`
  - `dataDirName`: `opsterm`
  - 默认协议：`opsterm://`
  - 自动更新默认关闭：`autoUpdateCheckEnabled: false`
  - 更新源默认空：`updateCheckBaseUrls: []`
- 敏感内容扫描：
  - 未发现 `your_password`、`OPENAI_API_KEY`、私钥块、R2 secret key 等测试敏感内容。
  - 未发现 `.env`、`.log`、`.pem`、`.key` 文件进入 `work/app` 或 `dist/win-unpacked`。
- 签名检查：
  - `Get-AuthenticodeSignature dist/OpsTerm-3.9.25-win-x64-installer.exe`
  - 结果：`NotSigned`。

## 安全影响

- 正向影响：
  - 构建不再要求管理员/开发者模式符号链接权限。
  - 安装包默认只注册 `opsterm://`，降低对官方 Electerm 或系统通用协议处理器的影响。
  - 示例工作流不再携带示例密码值。
  - 自动更新仍默认关闭，未配置发布源。
- 风险/限制：
  - 当前安装包未签名，只能作为内部验证包，不能标记为正式生产发布。
  - 本 Slice 未执行真实安装/卸载，也未连接真实 SSH 主机；这两个步骤需在签名策略确定后做人工验收。
  - `npm audit` 完整 dev 依赖树仍报告 `stylus -> glob` 的 high 风险；`npm audit --omit=dev` 曾通过，后续重试遇到 npm audit endpoint 网络断开。该风险不进入运行时包，但需要在后续依赖治理 Slice 处理。
