# Slice 2.3 终端 + SFTP 双栏默认工作流

## 目标

让 SSH 会话默认进入“终端为主、SFTP 同屏辅助”的运维工作台体验，并补齐 SFTP 删除场景的高危确认与防误操作边界。

## 本次完成

- 默认工作流：
  - `sshSftpSplitView` 默认开启，新 SSH 会话优先展示终端 + SFTP 双栏。
  - `sftpPathFollowSsh` 默认开启，SFTP 初始路径优先跟随 SSH 当前目录。
  - Session 初始化只在标签没有显式 `sshSftpSplitView` 状态时使用全局默认值，保留用户在当前会话内的一键切换结果。
  - 默认分屏比例调整为 `58/42`，终端阅读优先，SFTP 保持可操作宽度。

- SFTP 危险操作防护：
  - 新增独立风险判定模块，识别空路径、根路径、系统关键目录和递归目录删除。
  - 空路径或根路径删除直接阻断，不调用底层 `sftp.rm` / `sftp.rmdir`。
  - 删除 `/etc`、`/home`、`/root`、`/usr`、`/var` 等关键目录，或递归删除目录时，弹窗展示高危原因和目标路径。
  - 远程地址栏提交空路径时恢复旧路径并提示，避免误把空输入传入远程列表流程。

- 文件传输冲突：
  - 已复核 `src/client/components/file-transfer/conflict-resolve.jsx`，现有冲突弹窗已展示 source path 与 target path，并保留覆盖/合并确认按钮，本 Slice 未重复改动。

## 修改文件

- `src/client/common/default-setting.js`
- `src/app/common/default-setting.js`
- `src/client/components/session/session.jsx`
- `src/client/components/sftp/sftp-entry.jsx`
- `src/client/components/sftp/sftp-danger.js`
- `test/unit-ci/sftp-danger.spec.js`
- `docs/slice-2.3-terminal-sftp-split.md`

## 验证方式

- 已执行：
  - `node --test test/unit-ci/sftp-danger.spec.js`
  - `npm run lint`
  - `npm run test-unit-ci`
  - `npm run build`

- 已尝试但未执行：
  - `./node_modules/.bin/playwright test test/e2e/008.basic.file-manager.spec.js test/e2e/018.file-transfer.spec.js --workers=1`
  - 结果：E2E 在收集阶段要求 `TEST_HOST`、`TEST_PASS`、`TEST_USER` 环境变量，本机未配置真实 SSH/SFTP 测试目标，因此没有运行用例。

- 构建提示：
  - `npm run build` 通过，但仍输出既有 Vite/Rolldown 警告，包括 addon-ligatures 的 Node 内置模块 externalized、`inlineDynamicImports` deprecation、以及大 chunk 提示；本 Slice 未新增这些警告类型。

- 手动验证建议：
  - 新建 SSH 会话，确认默认展示终端 + SFTP 双栏。
  - 点击分屏按钮，确认可在终端/SFTP/双栏之间切换。
  - 在终端切换目录后打开 SFTP，确认默认跟随 SSH 当前目录；关闭设置项后确认不跟随。
  - 在 SFTP 中尝试删除普通文件，确认保留常规删除确认。
  - 尝试删除目录，确认弹窗展示递归删除风险。
  - 尝试删除 `/etc`、`/home` 等关键目录并取消，确认没有调用底层删除操作。
  - 在远程路径输入框提交空路径，确认提示并恢复旧路径。

## 安全影响

- 正向影响：
  - 阻断空路径和根路径远程删除，降低生产环境误删风险。
  - 关键目录和递归删除会展示具体远程目标路径，降低“没看清就确认”的风险。
  - 风险判定逻辑是纯函数并有 unit-ci 覆盖，后续可复用于右键菜单、拖拽覆盖、批量操作等入口。

- 边界：
  - 本 Slice 不重构 SSH/SFTP 底层连接、上传、下载和编辑实现。
  - 本 Slice 不改变文件传输冲突处理策略，只复核其源/目标展示。
  - 本 Slice 不引入云同步，不保存或迁移任何密码、私钥、token。
  - 本 Slice 不复制 FinalShell UI，只使用项目既有分屏与 SFTP 组件做工作流增强。
