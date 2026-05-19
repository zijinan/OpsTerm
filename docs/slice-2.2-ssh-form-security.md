# Slice 2.2 SSH 连接表单瘦身

## 目标

把 SSH 新建/编辑表单收敛为“常用字段优先，高级能力折叠”的生产级入口，同时补齐密码、私钥、passphrase 的安全验收。

## 本次完成

- SSH 表单瘦身：
  - 常用页只保留名称、主机、端口、用户名、认证方式、密码/私钥、分组。
  - 低频项移动到高级页：SSH/SFTP 开关、ssh-agent、MFA/OTP、描述、起始目录、连接脚本、环境变量、交互值、语言/编码、终端参数、代理、X11、终端背景。
  - 快捷命令、SSH 隧道、跳板仍独立成页，避免挤回常用页。
- 凭据输入安全：
  - 密码和 passphrase 输入禁用浏览器自动补全。
  - 私钥/证书 textarea 禁用自动补全和拼写检查。
  - 测试连接错误弹窗会对当前表单中的 password、privateKey、passphrase、token、secret 等值做脱敏。
- 系统密钥环安全：
  - `safe-storage` 不再在 Electron `safeStorage` 不可用时返回原文。
  - Windows DPAPI / macOS Keychain / Linux libsecret 不可用或 Linux 选择 `basic_text` 后端时，写入会失败关闭，不静默降级为明文。
- 数据库安全验收：
  - SQLite 测试数据库增加 `close()`，便于 Windows 测试释放文件句柄。
  - 新增 unit-ci 验证 bookmark secret 在插入、更新、删除过程中不会以明文留在数据库文件。
- 主机指纹可见性：
  - 高级页增加 SSH host key verification 提示。
  - known_hosts 测试覆盖首次信任提示和变更阻断错误，确保展示 SHA256 指纹与 known_hosts 路径且不包含 secret。

## 修改文件

- `src/client/components/bookmark-form/config/ssh.js`
- `src/client/components/bookmark-form/config/common-fields.js`
- `src/client/components/bookmark-form/common/ssh-auth-selector.jsx`
- `src/client/components/bookmark-form/form-renderer.jsx`
- `src/client/components/profile/profile-form-ssh.jsx`
- `src/client/common/host-tree-view.js`
- `src/app/lib/safe-storage.js`
- `src/app/lib/sqlite.js`
- `test/unit-ci/host-tree-view.spec.js`
- `test/unit-ci/session-ssh-known-hosts.spec.js`
- `test/unit-ci/secret-storage-policy.spec.js`

## 验收方式

- 已执行：
  - `node --test test/unit-ci/host-tree-view.spec.js`
  - `node --test test/unit-ci/session-ssh-known-hosts.spec.js`
  - `node --test test/unit-ci/secret-storage-policy.spec.js`
  - `npm run lint`
  - `npm run test-unit-ci`
  - `npm run build`

## 安全影响

- 正向影响：
  - safeStorage 不可用时不再把数据库内容伪装成已加密数据写入磁盘。
  - 书签和 profile 所在加密表继续保持整表加密；新增测试覆盖 secret 插入、更新、删除。
  - 测试连接失败信息在进入 UI 弹窗前做 secret 脱敏，降低密码/私钥被错误信息带出的风险。
  - known_hosts 首次信任和变更阻断路径更容易被用户理解。
- 边界：
  - 本 Slice 不重构 SSH/SFTP 底层连接。
  - 本 Slice 不迁移旧版本可能已经明文落盘的数据；已存在的 legacy 数据会在后续保存时按新策略重写。
  - 本 Slice 不默认启用云同步，也不把凭据上传到任何远端。

## 手动验证建议

- 新建 SSH：确认常用页字段顺序为名称、主机、端口、用户名、认证方式、凭据、分组。
- 高级页：确认代理、X11、环境变量、终端背景、ssh-agent、MFA/OTP 等仍可编辑。
- 连接验证：分别使用密码、私钥、带 passphrase 私钥、ssh-agent 登录。
- known_hosts：首次连接确认 SHA256 指纹提示；替换服务端 key 后确认连接被阻断。
