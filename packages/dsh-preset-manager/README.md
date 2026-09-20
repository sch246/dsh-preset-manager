# dsh-preset-manager

Installable package for the [dsh-preset-manager workspace](../../README.md). Installation, Host adaptation and removal run from the workspace scripts; the package identity and Bundle row are unchanged. See the [intent map](../../.intent/state/STATE.md).

The candidate targets Harness 0.1.6-alpha.2. It contributes preset display preferences and occurrence-bound new-conversation selection; the official Workspace tree owns Session browsing, and official preset authoring and settings remain available. The required Host patch only adapts ui-workspace. Setup does not run a Host-wide build or restart a service. Real browser and removal acceptance are separate from package typecheck/build.
