# dsh-preset-manager

安装、维护与行为验收从 [STATE](.intent/state/STATE.md) 开始。该文件是插件行为的唯一权威；[DESIGN](DESIGN.md) 记录实现职责。适配基线为 Host `0.1.6-alpha.2`（`ddefc45f`）。

插件在官方侧边栏增加「按预设」模式，并为新会话选择器提供统一的显示顺序、隐藏集合、显示名与说明覆盖。

## 职责

官方 ui-workspace 渲染组行和会话行，负责搜索、状态、展开、溢出、会话拖动、重命名、分叉、归档与导航。插件只提交预设描述和组操作，不维护第二套会话浏览器。官方会话行显示工作区标签与相对时间，长标签收缩，时间保留。

官方 ui-agent-preset 继续负责预设创建、复制、删除、文件编辑和设置。插件只覆盖新会话 hero 选择器的显示投影与默认操作。显式默认只读写官方 settings user 层；顺序、隐藏和显示覆盖存于浏览器本地。

新会话沿用官方 `uiWorkspace.connectWorkspace`、`agentPresets.select` 与 `uiWorkspace.openSession`。Host 补丁只触及 ui-workspace，不修改 RPC、Session 激活或投影缓存。

## 开发与安装

根目录保存意图、脚本、补丁和文档；实际安装包为 [packages/dsh-preset-manager](packages/dsh-preset-manager)。源码与已跟踪的 lib 一起提交。

```sh
node scripts/plugin.mjs inspect
node scripts/plugin.mjs setup
node scripts/plugin.mjs remove
DSH_CHECKOUT=/absolute/harness DSH_BUILD_TOOLS=/absolute/node_modules node scripts/build.mjs typecheck
DSH_CHECKOUT=/absolute/harness DSH_BUILD_TOOLS=/absolute/node_modules node scripts/build.mjs build
DSH_CHECKOUT=/absolute/harness DSH_HOME=/absolute/dsh-home DSH_PROFILE=web node scripts/plugin.mjs setup --install
DSH_CHECKOUT=/absolute/harness DSH_HOME=/absolute/dsh-home DSH_PROFILE=web node scripts/plugin.mjs remove --remove
```

无写入标志的 setup/remove 只检查。插件构建使用已安装的 TypeScript 5.9.3、tsdown 0.22.14。脚本不安装开发依赖、不执行 Host 全量构建、不重启服务。Windows 的 Host 补丁步骤需要 Git Bash。

安装先检查补丁，再记录实际应用的效果归属，重生成共享 catalog、构建插件，最后注册绝对包路径。移除只撤销凭据归属且精确匹配的补丁，保留业务数据和其他修改。Host 产物激活使用部署已有的构建与重启权限，安装脚本不代行。详见 [patches](patches/README.md)。

## 使用与限制

「按预设」与官方工作区、平铺模式共用视图选项。拖动预设组改变完整显示顺序；隐藏项移到组树末尾并退出新会话选项，取消隐藏恢复原位置。「重命名」只改本地显示名和说明，不改文件或 id。组行的 + 先选择工作区，再创建或复用官方空白会话。

新会话选择器沿用同一显示顺序与名称。选择其他项只改变当前会话；再次选择当前项设置或清除显式默认。官方设置页修改默认会更新标记，不重新读取名单或重挂载树。预设作者界面保持官方名称与顺序。

显示层数据不跨浏览器同步。会话只在当前预设组内排序，拖动不改变会话预设。没有工作区时不能从组行创建会话。升级 Host 时必须重新检查补丁与官方能力覆盖。

## 验证

typecheck 与 build 仅证明类型和产物可生成，不构成行为验收。最终验收使用真实 Web UI、真实 settings 持久化，按 STATE 检查默认 set/unset、最近会话 fallback、手动选择、失败提示、刷新与重启后的状态；普通和窄侧栏均需检查工作区标签截断、时间保留与 hover 操作。

## License

MIT，见 [LICENSE](LICENSE)。
