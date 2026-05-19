# Slice 2.5 - 快捷命令与脚本片段

## 范围

- 为快捷命令、命令历史重放和批量输入增加命令安全闸门。
- 支持快捷命令发送到当前终端，或发送到当前已选终端目标。
- 批量输入执行前展示已选目标数量。
- 防止疑似敏感值写入命令历史、批量输入历史、快捷命令存储、导出和同步载荷。

## 修改文件

- `src/client/common/command-safety.js`
  - 集中处理危险命令检测、高危确认策略、目标摘要和命令敏感值脱敏。
- `src/client/components/quick-commands/command-confirm.jsx`
  - 为危险命令和高危命令提供确认弹窗。
- `src/client/components/common/modal.jsx`
  - 允许确认处理函数返回 `false`，从而保持弹窗打开。
- `src/client/store/quick-command.js`
  - 快捷命令执行前经过安全闸门，并支持指定目标会话。
- `src/client/components/quick-commands/quick-commands-box.jsx`
  - 为快捷命令增加“在已选会话执行”的切换入口。
- `src/client/components/quick-commands/quick-commands-form-elem.jsx`
  - 拒绝保存包含明文疑似敏感值的快捷命令定义。
- `src/client/components/footer/batch-input.jsx`
  - 批量输入执行前经过安全闸门，并展示目标数量。
- `src/client/components/footer/footer.styl`
  - 增加批量目标数量的样式。
- `src/client/store/batch-input-history.js`
  - 跳过保存包含疑似敏感值的批量命令。
- `src/client/store/common.js`
  - 跳过保存包含疑似敏感值的终端命令，并在历史命令重放前确认危险命令。
- `src/client/store/sync.js`
  - 在全量导出、导入和同步传输前清洗快捷命令。
- `test/unit-ci/command-safety.spec.js`
  - 覆盖安全命令、高危命令、批量升级、脱敏和目标摘要。

## 验收说明

- 命令分组、搜索和高频排序继续使用现有快捷命令标签、搜索框和高频排序。
- 快捷命令默认发送到当前终端，启用“在已选会话执行”后发送到已选终端目标。
- 批量输入执行前显示已选目标数量。
- 危险命令必须二次确认。
- 高危命令、以及发送到多个会话的危险命令，必须输入 `CONFIRM`。
- 疑似敏感值不会持久化到命令历史，并会在快捷命令导出/同步载荷中脱敏。

## 安全影响

- 阻止破坏性快捷命令和批量命令静默执行。
- 增加多目标放大规则：危险命令发送到多个会话时升级为高危。
- 避免明文密码、私钥、令牌和接口密钥进入命令历史、批量历史、快捷命令同步或导出数据。
- 未改动 SSH/SFTP 传输底层。
- 未默认开启云同步。
- 未复制 FinalShell UI 模式。

## 验证方式

- `node --test test/unit-ci/command-safety.spec.js`
- `npm run lint`
- `npm run test-unit-ci`
- `npm run build`

## 手动检查

- 安全快捷命令样例：`uptime && df -h` 不弹确认。
- 危险快捷命令样例：`rm -rf /tmp/release-cache` 弹出确认。
- 高危样例：`sudo rm -rf /` 必须输入 `CONFIRM`。
- 批量危险样例发送到两个目标时，必须输入 `CONFIRM`，并显示目标摘要。
- 敏感值样例 `PASSWORD=hunter2 deploy` 会在保存快捷命令时被拒绝，并跳过写入命令历史。
