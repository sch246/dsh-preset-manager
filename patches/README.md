# patches

harness-groupby-preset.patch 是 Host 介入的唯一可安装产物，基线为 `0.1.6-alpha.2`（`ddefc45f`）。它只持有 ui-workspace 的可选预设分组席位、官方树的预设账户适配、行工作区标签布局与包 README；不修改 RPC、Session Controller 或投影缓存。

共享 slot/API catalog、生成文档、Host lib 不放入静态补丁；安装与移除从剩余源贡献重生成 catalog，但不运行 Host 全量构建或服务重启。Host 测试与 Agent Note 作为开发证据提交，不由安装补丁持有。

```sh
git -C <checkout> apply --unidiff-zero --check /absolute/plugin/patches/harness-groupby-preset.patch
git -C <checkout> apply --unidiff-zero --check --reverse /absolute/plugin/patches/harness-groupby-preset.patch
```

setup 先识别已完整应用的补丁，只在实际 apply 时记录效果所有权。uninstall 仅回滚归本次 setup 所有、SHA 匹配且 reverse check 成功的内容；预存或漂移的效果保留。命令入口见 [README](../README.md)。

适配在隔离 Host 基线完成。补丁文件清单限定为 packages/client/ui-workspace/src 与该包 README.md、README.zh.md、README.i18n.yaml；新增源码也必须纳入 diff。生成后在基线正向检查、已应用树反向检查，重生成 catalog，并运行相关 Host 检查及插件 typecheck/build。
