# Slice 3.2 升级检查与发布通道隔离

## 目标

去掉 Electerm 官方升级源，默认关闭自动更新，并为后续自有发布通道建立最小安全门禁：HTTPS 源校验、manifest 结构校验、安装包 SHA256 校验和 Ed25519 签名校验。

## 本次改动

- `package.json`
  - `updateCheckBaseUrls` 设为空数组，表示自有更新源未配置前不访问网络。
  - `autoUpdateCheckEnabled` 保持 `false`，启动时默认不检查更新。
  - 新增 `updateSignaturePublicKeys` 空数组，后续发布前必须填入自有公钥。
- `src/app/common/update-security.js`
  - 新增更新安全策略模块。
  - 拒绝非 HTTPS、带 URL 凭据、Electerm 官方源、Electerm GitHub/Gitee release 源。
  - 校验 manifest 必须包含 `version`、`published_at` 和资产级 `name`、`platform`、`arch`、`url`、`sha256`、`signature`。
  - 下载后先校验 SHA256，再校验 Ed25519 签名，失败禁止打开安装包。
- `src/app/server/download-upgrade.js`
  - 改为从 `updateCheckBaseUrls` 读取自有 manifest，不再使用 Electerm release JSON。
  - 下载 URL 和镜像 URL 都必须通过可信 HTTPS 校验。
  - 校验失败时删除临时下载文件并通过升级面板报错。
- `src/client/common/update-check.js`
  - 不再访问旧 `version.html`，不再拼接书签数量、语言、同步状态等统计参数。
  - 只读取自有 manifest，并在 renderer 侧做基础结构和 HTTPS 校验。
- `src/client/common/download-mirrors.js`
  - 手动下载链接改为 OpsTerm release 地址。
- `src/client/components/main/upgrade.jsx`
  - 更新镜像选择收敛为 `direct`。
  - npm 安装命令从固定 `electerm` 改为当前产品包名。
- `build/web-app/package.json`
  - 移除 web app 发布元数据里的 Electerm homepage/releases。
- `test/unit-ci/update-security.spec.js`
  - 新增更新源、manifest、hash、签名专项测试。

## 自有更新 Manifest 草案

```json
{
  "version": "3.9.26",
  "published_at": "2026-05-18T10:00:00.000Z",
  "body": "Release notes",
  "assets": [
    {
      "name": "OpsTerm-3.9.26-win-x64.tar.gz",
      "platform": "win32",
      "arch": "x64",
      "url": "https://updates.example.com/opsterm/OpsTerm-3.9.26-win-x64.tar.gz",
      "sha256": "<64-char lowercase hex>",
      "signature": "<base64 Ed25519 signature over sha256 hex>",
      "signatureAlgorithm": "ed25519-sha256",
      "size": 123456
    }
  ]
}
```

发布前必须把 `package.json` 的 `updateCheckBaseUrls` 改为自有 HTTPS 地址，并把 `updateSignaturePublicKeys` 填为自有 Ed25519 公钥 PEM。未配置前，自动更新保持关闭。

## 验证

- `node --test test/unit-ci/update-security.spec.js`：通过。
- `npm run lint`：通过。
- `npm run test-unit-ci`：通过，18 个测试全部通过。
- `npm run build`：通过。
- 静态扫描确认更新器不再引用 `version.html`、`data/electerm-github-release.json`、Electerm 官方 release 源或 electron-builder `publish` 配置。

## 安全影响

- 未新增密码、私钥、token 或发布凭据。
- 默认不访问任何更新源，企业/离线环境可以保持更新关闭。
- 后续启用自有更新时，非 HTTPS、旧 Electerm 源、错误 hash、错误签名都会被拒绝。
- 下载包在校验通过前不会被打开，也不会展示到文件夹。

## 剩余风险

- 自有更新域名、公钥、签名发布流程尚未配置；当前状态是安全关闭，不是可用自动更新。
- 只实现了 Ed25519 签名验收；如果后续选择代码签名证书或 TUF/Minisign，需要扩展策略模块和测试。
- 仓库仍有非更新用途的上游链接和历史命名，后续品牌/同步/文档 Slice 再逐步清理，避免把更新通道改动扩大成无边界重构。
