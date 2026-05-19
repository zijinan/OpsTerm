# Slice 2.4 服务器信息面板增强

## 目标

把现有 `terminal-info` 变成更适合生产运维的服务器监控面板：可读、可手动刷新、默认低频轮询，并在受限用户、缺失命令、非 Linux 输出等场景下明确降级，不阻塞终端。

## 本次完成

- 面板体验：
  - 右侧信息面板新增远程监控刷新按钮。
  - 监控状态展示 `monitor ok/selected`、loading 数量和降级错误。
  - 切换终端 tab 时重置上一台服务器的监控数据，避免旧指标短暂串到新会话。

- 监控采集：
  - 将 CPU、内存、磁盘、网络、进程/活动、运行时间解析逻辑拆到 `monitoring.js` 纯函数模块。
  - 只对用户选择的 `terminalInfos` 项执行远程命令，减少无用采集。
  - 默认刷新间隔从原来的 5/10 秒级提高到 30/60 秒级，降低服务器压力。
  - 手动刷新会立即触发当前选中监控项采集。
  - 避免上一次采集未结束时重复发起同项采集。

- 降级与安全：
  - 所有监控命令都走固定模板，不从远程输出拼接命令。
  - 命令包装增加 exit marker，能够区分命令输出和命令失败。
  - `df`、`free`、`uptime`、`ip`、CPU 采样输出异常时，清空对应指标并在面板展示降级原因。
  - 错误信息进入 UI 前会去控制字符、截断长度，并脱敏 `password/token/secret/private_key/api_key` 等键值和私钥块。
  - `run-cmd` 服务端入口捕获底层错误，只向前端返回普通错误消息，不透出 stack。

## 修改文件

- `src/app/server/terminal-api.js`
- `src/client/components/terminal-info/base.jsx`
- `src/client/components/terminal-info/monitoring.js`
- `src/client/components/terminal-info/run-cmd.jsx`
- `src/client/components/terminal-info/terminal-info.jsx`
- `src/client/components/terminal-info/terminal-info.styl`
- `test/unit-ci/terminal-monitoring.spec.js`
- `docs/slice-2.4-terminal-info-panel.md`

## 验证方式

- 已执行：
  - `node --test test/unit-ci/terminal-monitoring.spec.js`
  - `npm run lint`
  - `npm run test-unit-ci`
  - `npm run build`

- 已尝试但未执行：
  - `./node_modules/.bin/playwright test test/e2e/006.terminal-info.spec.js --workers=1`
  - 结果：E2E 在收集阶段要求 `TEST_HOST`、`TEST_PASS`、`TEST_USER` 环境变量，本机未配置真实 SSH/SFTP 测试目标，因此没有运行用例。

- 构建提示：
  - `npm run build` 通过，但仍输出既有 Vite/Rolldown 警告，包括 addon-ligatures 的 Node 内置模块 externalized、`inlineDynamicImports` deprecation、动态导入无法拆 chunk、以及大 chunk 提示；本 Slice 未新增这些警告类型。

## 手动验证建议

- 连接 Linux SSH，打开右侧信息面板，确认 uptime、CPU、mem、disks、network、activities 能分批加载。
- 点击刷新按钮，确认当前启用的监控项立即重新采集。
- 在设置中关闭部分 `terminalInfos`，确认关闭项不再采集、不再展示。
- 使用受限用户或 PATH 中缺少 `df/free/ip/uptime` 的环境连接，确认面板显示 `Monitor degraded`，终端输入仍可用。
- 连接非 Linux 服务器，确认异常输出只进入降级提示，不显示 stack、环境变量或长错误块。

## 安全影响

- 正向影响：
  - 监控命令固定在本地模板，未引入远程输出拼接命令的注入面。
  - 失败信息脱敏并截断，降低敏感环境变量、token、私钥片段被 UI 暴露的风险。
  - 低频轮询和单项采集互斥降低对生产服务器的压力。
  - `run-cmd` 失败不再让前端请求无响应，也不把服务端 stack 传给 UI。

- 边界：
  - 本 Slice 不改变 SSH/SFTP 底层连接实现。
  - 本 Slice 不引入后台 daemon，不在用户未打开信息面板时采集监控。
  - 本 Slice 不保存服务器监控结果，不上传到云端。
  - 本 Slice 没有接入 Windows/macOS/BSD 专用指标命令；非 Linux 会以降级状态展示。
