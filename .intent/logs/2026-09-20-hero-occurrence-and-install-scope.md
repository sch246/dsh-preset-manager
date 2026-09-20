# Hero occurrence and installation scope

The 0.1.6 candidate was inspected against Harness `ddefc45f` plus the official Workspace-tree adaptation `2bea830c3`. The Workspace adaptation already leaves Session projection, rows, row actions, ordering, navigation and view state in `ui-workspace`; no Session Controller, projection-cache or preset Host change is required.

The official `conversation.hero.agentPreset` position is `session-maybe` and its built-in registration receives the enclosing Conversation occurrence's Session id. The preset-manager shadow declared its own child as `root`, then recovered a Session by scanning for `retainedBy.mainView`. That scan is not occurrence-addressed and can attach the shadow controller to a different Conversation instance. The related integration change `202197cd1d` changes `conversation.hero.controls`; it does not change the already-session-maybe preset position.

The official Agent preset surface has no extension input for browser-local ordering, hidden entries, display overrides, explicit-user-default projection or repeat-pick set/unset decisions. Replacing the shadow with the built-in controller would therefore remove confirmed preset-manager behavior. The repair keeps the official hero position as owner, changes only the shadow's child occurrence to `session-maybe`, and binds each controller from the Session id supplied by that occurrence. The plugin's root display store remains shared between the sidebar and all hero occurrences.

The setup and removal scripts currently run a Host-wide TypeScript and bundle pipeline after changing a client-only source adaptation. Installation authority does not include a Host-wide rebuild or service restart. The maintenance route will apply or reverse the exact patch, regenerate the shared catalogs, build the plugin on setup, and update the selected profile. Host artifact activation remains a separate deployment operation under that deployment's build and restart authority.

No browser installation, service restart, live-profile mutation, cold-log backfill or historical projection rewrite was performed during this inspection.
