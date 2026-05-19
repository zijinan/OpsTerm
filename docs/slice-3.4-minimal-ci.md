# Slice 3.4 最小 CI

## 目标

建立自有 OpsTerm 二开分支的最小质量门禁，让每次 PR 至少自动执行代码风格检查和核心单元测试。该 Slice 只接入低噪音、可重复的基础检查，不把 Windows 打包、Electron native 重建发布、Playwright e2e 等重型任务混进默认 PR 门禁。

## 本次改动

- `.github/workflows/opsterm-minimal-ci.yml`
  - 新增 `OpsTerm Minimal CI` 工作流。
  - 在 `pull_request`、`workflow_dispatch` 和主干分支 `push` 时运行。
  - 使用 `windows-2022` 与 Node.js 24.x，贴近当前 Windows 打包和本地开发环境。
  - 安装依赖时显式使用 `npm ci --legacy-peer-deps`，避免 peer 依赖解析差异导致 CI 与本地不一致。
  - 必跑 `npm run lint`。
  - 必跑 `npm run test-unit-ci`，其中包含已加入的主机指纹、密钥存储策略、危险命令、SFTP 危险操作、更新源安全等安全相关单测。
  - 设置 `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`，避免最小 CI 为未执行的 e2e 下载浏览器。
  - 权限收敛到 `contents: read`。
  - 不引用任何 secrets，不上传 artifacts。
  - 在 Step Summary 中明确记录 native packaging 与 Playwright e2e 本工作流跳过，发布和重型验证保留在独立流水线。

- `docs/slice-3.4-minimal-ci.md`
  - 记录最小 CI 的范围、验收方式、跳过策略与安全影响。

## CI 范围

必跑集合：

- `npm run lint`
- `npm run test-unit-ci`

暂不进入最小 PR 门禁：

- Electron/NSIS/APPX/portable 等打包任务。
- Playwright e2e。
- 真实 SSH/SFTP 连接测试。
- 自动发布、上传制品、更新源生成。

这些任务仍应由后续发布流水线、人工验收或专门的 nightly/release workflow 承担，避免 PR 门禁因为 native 依赖、图形环境或外部网络波动产生噪音。

## 依赖治理策略

- 现有 Dependabot 仅覆盖 GitHub Actions 版本更新。
- npm 依赖安全治理先单独记录，不在本 Slice 里启用自动升级或 `npm audit fix`。
- Electron native 依赖、打包依赖、终端/SFTP 相关依赖升级必须单独验证，不能由 CI 自动修复后直接合入。

## 验收方式

- 手动触发 `OpsTerm Minimal CI`，确认 workflow 可以从 `workflow_dispatch` 运行。
- 提交 PR，确认 PR 至少能自动发现 lint 和核心单测失败。
- 检查 workflow 日志，确认没有打印密钥、token、私钥、userData 路径内容或终端日志内容。
- 检查 workflow 配置，确认没有上传 userData、日志、私钥、`.env` 或构建产物 artifact。
- 本地执行 `npm run lint`。
- 本地执行 `npm run test-unit-ci`。

## 安全影响

正向影响：

- PR 默认具备基础质量门禁，安全相关单测进入必跑集合。
- 使用 `pull_request` 而不是 `pull_request_target`，避免来自 PR 的代码在高权限上下文运行。
- workflow 只读仓库内容，不读取 secrets。
- 不上传 artifacts，降低误传 userData、终端日志、私钥和本地配置的风险。
- 最小 CI 不执行发布、更新、打包上传和真实远程连接，降低供应链与误操作风险。

剩余风险：

- 当前最小 CI 不覆盖 Electron native 打包、安装器签名、真实安装卸载、真实 SSH/SFTP 连接和 UI e2e。
- npm 依赖审计和高风险 dev 依赖治理尚未进入自动化门禁，后续应单独做依赖治理 Slice。
- 旧的上游发布 workflow 仍保留在仓库中，后续发布链路治理时需要逐个裁剪 secrets、上传目标和触发条件。
