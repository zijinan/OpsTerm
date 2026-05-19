# OpsTerm 中文介绍

OpsTerm 是面向生产环境的 SSH / SFTP 运维客户端，默认中文、暗色优先、安全优先。完整项目说明见 [README.md](README.md)。

## 重点能力

- SSH、SFTP、FTP、Telnet、RDP、VNC、Serial 多协议运维入口。
- Dashboard 首页：最近连接、收藏主机、快捷命令、传输队列、安全提醒、健康概览。
- 主机树 + 终端 / SFTP 工作区 + 服务器信息面板的运维布局。
- 统一危险命令检测，批量命令和快捷命令都会触发高危确认。
- 主机指纹校验、SFTP 危险操作确认、配置导入导出脱敏。
- bookmark / profile 数据库只保存 `credentialRef`，真实凭据进入本机安全凭据仓库。

## 安全边界

OpsTerm 不默认开启云同步，不内置 AI 助手，不上传主机配置，不在终端菜单中枚举或发送保存密码。系统安全存储不可用时，凭据保存会失败关闭，不会降级为明文写入。

## Windows 打包

```bash
npm i
npm run b
npm run pb
node build/bin/build-win-nsis.js
```

产物位于 `dist/`。

## 许可证

本项目基于 Electerm MIT 开源代码二次开发，保留上游版权声明。OpsTerm 品牌视觉资产为原创设计。
