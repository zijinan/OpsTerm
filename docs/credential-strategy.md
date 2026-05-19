# OpsTerm 凭据安全策略

## 目标

OpsTerm 不允许把密码、私钥、passphrase、token 当作普通命令文本发送到终端，也不允许在全局菜单或设置页中枚举所有已保存密码。终端登录凭据只服务于当前连接认证流程，不作为可复用命令片段暴露。

## 存储模型

- bookmark/profile 数据库记录只持久化 `credentialRef`，不持久化明文 `password`、`privateKey`、`passphrase`。
- `credentialRef` 命名绑定产品、表名、记录 id 与字段路径，例如主机密码、跳板机私钥、profile 的 FTP 密码会生成不同引用。
- 当前实现将凭据值写入独立的本机凭据仓库文件，并继续使用 Electron `safeStorage` 加密；Windows 由 Credential Manager / DPAPI 保护，macOS 由 Keychain 保护，Linux 依赖 libsecret / Secret Service。
- 当 `safeStorage` 不可用或 Electron 选择 `basic_text` 后端时必须失败关闭，不允许静默降级为明文保存。

## 读取链路

- `bookmarks` 和 `profiles` 从数据库读取后，会用 `credentialRef` 恢复当前运行态连接所需的 `password`、`privateKey`、`passphrase`。
- SSH/SFTP/RDP/VNC 等会话创建前会再做一次 `credentialRef` 解析，防止未来导入或内部调用直接传入引用时无法登录。
- 运行态恢复出的凭据不得进入命令历史、快捷命令、批量脚本历史、终端日志或导出文件。

## 旧数据迁移

- 应用启动读取 `bookmarks` / `profiles` 时，如果发现旧记录内存在明文 `password`、`privateKey` 或 `passphrase`，会迁移到凭据仓库并回写数据库记录。
- 迁移成功后，数据库记录只保留 `credentialRef`。
- 删除 bookmark/profile 记录时，对应的 `credentialRef` 会从凭据仓库移除。
- 迁移失败时不写入新的明文数据，并由 safeStorage 失败关闭机制阻断继续保存。

## 禁止能力

- 禁止恢复 `terminal.jsx`、`terminal-command-dropdown.jsx` 中的全局密码枚举或密码自动发送。
- 禁止在 SSH 表单中从所有书签枚举历史密码作为自动补全候选。
- 禁止设置页复制、分组展示或批量修改所有保存密码。
- 禁止默认开启云同步，禁止把凭据上传到任何远端服务。
