# Slice 1.2 品牌资源替换

## 目标

将启动页、应用 Logo、窗口图标、托盘图标和安装包图标从 Electerm 资源切换为 OpsTerm 自有品牌资源，并确保资源不包含外部 URL、EXIF 隐私信息或可执行载荷特征。

## 本次改动

- `src/client/assets/brand/`：保留原创候选资产，新增 `app-icon-128.png`、`tray-icon.png`、`tray-icon@2x.png`、`tray-icon@3x.png`，并清理 `brand-assets-sheet.png` 的非标准元数据。
- `build/brand/`：新增 Windows `icons-win.ico`、macOS `icons.icns`、Linux 多尺寸 PNG、Windows AppX Logo 资源。
- `src/client/common/constants.js`：`logoPath1`、`logoPath2`、`logoPath3` 改为项目内品牌资源。
- `src/app/common/runtime-constants.js`：窗口图标和托盘图标改为项目内品牌资源。
- `src/client/views/index.pug`：启动页改为 `splash-logo.png`，暗色背景改为 `dark-tech-background.png`。
- `src/client/components/common/logo-elem.jsx`、`logo.styl`：About/空态 Logo 改为 OpsTerm 图标 + 真实文字排版。
- `src/client/components/sys-menu/menu-btn.jsx`：左上菜单图标改为 OpsTerm 图标。
- `src/client/components/tabs/no-session.jsx`、`src/client/components/bg/css-overwrite.jsx`：替换 Electerm 水印背景。
- `build/vite/common.js`、`build/bin/copy.js`：开发态和生产态静态资源目录改为 `src/client/assets/brand`。
- `build/electron-builder.json`：打包图标和 build resources 改为 `build/brand`。
- `package.json`、`package-lock.json`：移除不再使用的 `@electerm/electerm-resource` 依赖。
- `build/web-app/README.md`：移除远程 Electerm Logo，改为 OpsTerm 说明。

## 验证

- `npm run lint`：通过。
- `npm run build`：通过；Vite 输出已包含 `app-icon-128.png`、`splash-logo.png`、`dark-tech-background.png`。
- `node build/bin/copy.js`、`node build/bin/pug.js`：通过；`work/app/assets/index.html` 标题为 `OpsTerm`，启动页引用 `images/splash-logo.png`。
- `npm run test-unit-ci`：通过，15 个测试全部通过。
- 多尺寸图标检查：16、24、32、48、64、128、256、512、1024 均存在且尺寸正确。
- 开发态 HTTP 检查：`http://127.0.0.1:5570` 标题为 `OpsTerm`，页面 HTML 不含 Electerm 字符串，`/images/splash-logo.png`、`/images/dark-tech-background.png`、`/images/app-icon.png`、`/images/tray-icon.png` 均返回 200。
- 运行态路径检查：development 下 `iconPath` 指向 `src/client/assets/brand/app-icon.png`，`trayIconPath` 指向 `src/client/assets/brand/tray-icon.png`，两者均存在。
- Electron 开发版检查：窗口标题为 `OpsTerm`，日志显示 userData 仍为 `C:\Users\zijin\AppData\Roaming\opsterm`。
- Playwright 视觉检查：启动页 Logo 正常显示；临时截图产物已在项目清理中删除。浏览器直接打开会因缺少 Electron preload 出现 `window.api` 预期错误，不影响 Electron 内运行。

## 安全验收

- 未新增密码、私钥、token 或同步凭据存储。
- 未启用云同步、AI 上传、终端日志、自动更新或批量命令。
- 未修改 SSH/SFTP 底层连接逻辑。
- 品牌资源均为本地文件，不从远程 URL 加载。
- PNG/ICO/ICNS 扫描未发现 EXIF 文本元数据、外部 URL、`<script>`、`cmd.exe`、`powershell`、MZ/ZIP 载荷特征。
- 暗色科技背景仅用于启动/空态和批量终端低透明度背景，不作为普通终端默认背景，避免影响终端阅读。

## 剩余风险

- 当前 `app-icon.png` 原始候选图为 512x512，1024 图标是确定性放大派生；正式发布前仍建议补一份 1024x1024 或矢量主源文件并做商标/近似性复核。
- 本次未执行 Windows 安装包完整产物构建，只验证了 electron-builder 配置和打包前资源链路。
- 代码库仍保留部分非视觉、非资源用途的 Electerm 兼容命名和上游链接，后续 Slice 应按计划逐步处理，避免一次性大范围重构。
