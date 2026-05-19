# Slice 4.2 主机健康标签

## 目标

在主机树中增加轻量健康标签，展示最近一次真实连接尝试的结果、延迟、最近连接时间与失败类型。该 Slice 不做后台批量探测，不默认使用保存密码去扫描生产服务器。

## 本次改动

- `src/client/common/host-health.js`
  - 新增主机健康状态模块。
  - 成功连接记录 `ok`、延迟、最近连接时间。
  - 失败连接只记录安全的错误类型：认证失败、连接超时、网络异常、指纹异常、已取消、连接失败。
  - 不保存原始错误文本，不保存完整连接串、密码、token、私钥等内容。
  - 健康缓存默认 24 小时过期，过期后显示 `已过期`，但保留最近连接时间。

- `src/client/common/host-tree-view.js`
  - 主机树元数据接入健康标签、延迟标签和安全 title。
  - 支持 `showHealth: false`，用于用户关闭健康标签。

- `src/client/components/tree-list/*`
  - 主机树行增加健康状态 chip、延迟标签和 tooltip。
  - 保持虚拟列表数据构建为一次线性遍历，不增加网络请求或额外扫描。

- `src/client/store/bookmark.js`
  - 新增 `updateBookmarkHealth` 和 `updateBookmarkHealthFromTab`。
  - 只更新来自书签打开的主机，不处理本地终端或临时连接。

- `src/client/components/terminal/terminal.jsx`
  - 真实连接成功后写入健康成功状态与连接耗时。
  - 真实连接失败后写入健康失败类型。
  - 不触发任何额外重试；自动重连仍只遵守原有终端配置。

- `src/client/common/default-setting.js`
- `src/app/common/default-setting.js`
- `src/client/components/setting-panel/setting-common.jsx`
  - 新增 `enableHostHealthStatus` 默认开启。
  - 设置页增加中文开关：`主机健康标签`。

- `test/unit-ci/host-health.spec.js`
- `test/unit-ci/host-tree-view.spec.js`
  - 覆盖成功、认证失败、超时、网络异常、指纹异常、缓存过期、关闭开关和敏感信息不落库。

## 验收方式

- 离线主机：
  - 用户手动打开离线主机后，主机树显示网络异常或连接失败。
  - 不出现后台自动重试。

- 认证失败：
  - 用户手动连接认证失败后，主机树显示认证失败。
  - 标签和 tooltip 不展示密码、用户名原始连接串或私钥内容。

- 网络超时：
  - 连接超时被归类为连接超时。
  - 状态缓存 24 小时后显示已过期。

- 用户关闭：
  - 设置页关闭 `主机健康标签` 后，主机树显示已关闭。
  - 关闭后不再写入新的健康状态。

## 安全影响

正向影响：

- 默认不做批量登录探测，不使用保存密码主动扫描生产服务器。
- 健康状态只来自用户发起的真实连接尝试。
- 失败原因只保存枚举类型，不保存原始错误文本。
- 主机树不展示 secret、私钥、token 或完整失败连接串。

剩余风险：

- 健康标签不是实时监控；它只表示最近一次连接尝试结果。
- 自动重连如果被用户开启，仍按原终端配置工作；本 Slice 没有扩大自动重连范围。
- 真实离线/超时验收需要使用测试主机或受控网络环境人工确认。
