# Official-tree reconstruction on 0.1.6

The candidate uses Host 0.1.6-alpha.2 at ddefc45f. STATE desired effects and acceptance criteria remain unchanged.

The Host patch is limited to ui-workspace: an optional preset adapter contributes ordered display metadata, the Host supplies its official tree through a nested slot, and a child action slot hosts preset controls. The official browser retains Session projection, search, rows, status, expansion, ordering, navigation and row actions. The plugin no longer owns a second Session tree or Session membership derivation.

Official preset authoring, settings, agentPresets.select and uiWorkspace.connectWorkspace/openSession satisfy the corresponding Host responsibilities. The candidate removes static Session Controller, RPC and projection-cache adaptations. Local display state remains separate from the official user-default setting.

The hero's session-maybe entry declares a root-scoped child so the selector and sidebar share one display-store handle. Default-only mirror updates remain separate from roster loading.

Host implementation commit: `2bea830c3dbde34da7a0dcadbee2bc962afd9fb1`, integrated as `520d5b2abd`. Host build, ui-workspace typecheck/build, 162 focused tests, 20 quick documentation gates, scoped catalogs/JSDoc/subsystem checks, and changed-file lint passed. The documentation aggregate completed nine checks before scoped-event generation exhausted its default Node heap; that leaf passed with a 4 GB heap. Full-repository lint was killed by the system without a diagnostic; all changed TypeScript files and the normal staged lint hook passed with a bounded Go heap. The normal commit hooks passed after restoring the exact lock-matching Claude platform dependency payload and comparing every copied file's SHA256.

The tracked patch passes a forward check against the declared baseline and reverse checks against the Host implementation and integrated tree without modifying target sources. The Host-only static slot catalog labels the externally declared nested tree key as built-in because it cannot find its external declaration owner; runtime registration and declaration remain authoritative.

Plugin typecheck and build passed against integration `e2dbaac658`, using TypeScript 5.9.3 and tsdown 0.22.14 from a normal clean installation. The old 0.1.2 lock failed normal peer resolution; a fresh temporary workspace generated the replacement lock without force or legacy peer flags. The new lock has the private workspace root metadata, only 0.1.6-alpha.2 Host packages, and npmjs.org registry URLs. `npm ci --ignore-scripts` installed 120 packages and reported no vulnerabilities. Shell syntax, generated JavaScript syntax, intent/package JSON, patch checks, `npm pack --dry-run --json`, and `git diff --check` passed. The package contains both runtime entries and their declarations. No plugin behavior test suite was introduced; STATE retains its direct-observation acceptance policy.

This source reconstruction does not establish PM-001–007 acceptance. No profile installation, service restart or live-profile mutation was performed. Real browser, persistence, failure and removal observations remain required.
