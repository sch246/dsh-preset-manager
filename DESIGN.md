# dsh-preset-manager 实现职责

行为与验收权威为 [STATE](.intent/state/STATE.md)。本文描述 Host `0.1.6-alpha.2` 上的代码分工，不维护第二份行为规格。

## 官方能力与扩展点

ui-workspace 保持会话浏览器的唯一实现。补丁增加可选 preset 分组模式及三个嵌套席位：

- `sidebar.workspaces.presetGroups`：插件提供有序预设描述，并声明 tree 子席位。
- `sidebar.workspaces.presetGroups.tree`：Host 提供官方 SessionTree，消费描述并从官方会话投影归组。
- `sidebar.workspaces.presetGroups.tree.actions`：插件提供预设的新会话、重命名、隐藏操作。

跨包只传预设描述和具名动作，不传 ReactNode 或行渲染回调。Host 的浏览器和预设树共享一个 root view store；preset: 账户保存展开和手动会话顺序。会话可见性、状态、搜索、菜单和拖动复用官方实现；未知预设进入兜底组。最近更新排序由官方时间排序派生，手动排序保留账户顺序。

官方行接收工作区标签字符串，负责右侧标签与时间布局；插件不渲染会话元数据或复制行 CSS。无插件占用时不显示 preset 菜单项，已保存的 preset 模式回落到 workspace。

ui-agent-preset 继续拥有 authoring 与 settings。插件使用已有 agentPresets.list/select、settings mirror 和 uiWorkspace.connectWorkspace/openSession；不新增 wire 方法，不修改 Session Controller、日志或缓存。

## 显示数据

dsh.presetManager.v1 保存 schema 2 的 initialized、完整 order、独立 hidden 与 overrides。roster.ts 负责首次导入、旧存储迁移、增删对齐和显示投影；stores.ts 提供持久化动作。隐藏不移动完整 order，显式默认不可隐藏。

默认不存入插件 store。RosterController 从 ui-settings 的共享 layered describe mirror 读取 agent-presets.user.default，覆盖名单的部署 fallback 标记。初始加载、失败重试和 connection reset 读取名单并 reconcile；default-only 更新仅改变标记，必要时取消目标隐藏，不触发名单读取或 loading。

PresetGroups 只把派生 roster 转成描述，PresetGroupActions 负责组操作。官方树按描述顺序归组；插件不持有会话列表、搜索结果或会话状态副本。

## 新会话选择器

插件以 priority -1 覆盖 conversation.hero.agentPreset。session-maybe 席位中的 SeatRoot 把所在 Conversation occurrence 的 Session id 与主视图资格作为 owner props 传给 root-scoped conversation.hero.agentPreset.manager 子席位；SeatChip 以该 id 寻址控制器，同时使用与侧栏相同的 root 显示 store。共享 store handle 只挂载在 root scope。

SeatController 按席位传入的 Session id 管理当前选择，不扫描主视图寻找另一个 Session；无 Session 时的手动选择由共享的一次性 stage 交给随后绑定的空白 Session。初始候选依次来自显式默认、当前或最近会话预设、可见健康名单第一项。手动选择不被后续默认刷新覆盖。Host select 确认后更新显示；旧 occurrence 的响应不能覆盖当前页面，失败保留实际选择与可见错误。

组行新会话先连接工作区，再对目标 Session 执行 select，成功后使用官方 openSession 导航。选择器重复选择当前项是唯一默认写入口，使用官方 settings update 或 unset；设置页外部变更复用同一 mirror 投影。

## 补丁与产物

静态补丁只持有 ui-workspace 源码与包 README 的增量。共享 API/slot catalog 从全部当前贡献重生成，不属于静态补丁。插件编译使用声明的独立工具；安装和移除不运行 Host 全量构建或服务重启。安装与回滚凭据记录补丁 SHA 和实际应用归属；漂移时不强制撤销。

官方 authoring、Session 激活、投影缓存、搜索、会话操作和导航均不由插件补丁接管。源码、Bundle、编译配置和已跟踪产物位于 packages/dsh-preset-manager；维护命令见 [README](README.md)。
