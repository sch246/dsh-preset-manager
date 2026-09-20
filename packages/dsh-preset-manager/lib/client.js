window.__ModuleLoader__.load({
	id: "dsh-preset-manager",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let _deepseek_ai_dsh_client_store = require("@deepseek-ai/dsh-client-store");
		let react = require("react");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region src/client/locales.ts
		/**
		* `presetManager` dictionaries for display-management actions and the hero chip.
		* Session browser copy remains owned by ui-workspace; wire errors pass through untranslated.
		*/
		/** Simplified Chinese dictionary (the key-set source of truth). */
		const zh = {
			"retry": "重试",
			"preset.actions.aria": "预设“{name}”的操作",
			"preset.start.aria": "以预设“{name}”开始新会话",
			"menu.rename": "重命名",
			"menu.hide": "隐藏",
			"menu.unhide": "取消隐藏",
			"hide.rejected": "默认预设不能被隐藏，请先将另一个预设设为默认",
			"action.failed": "操作失败，请重试",
			"start.noWorkspace": "没有可用的工作区，无法新建会话",
			"rename.title": "重命名预设",
			"rename.hint": "只改显示名称与说明，不影响预设文件与 id",
			"field.name": "显示名称",
			"field.description": "说明",
			"seat.hint": "新会话预设",
			"seat.noDescription": "无说明",
			"seat.default": "默认",
			"seat.setDefault": "设为默认",
			"seat.unsetDefault": "取消默认"
		};
		/** English dictionary, checked complete against the zh key set. */
		const en = {
			"retry": "Retry",
			"preset.actions.aria": "Preset actions for {name}",
			"preset.start.aria": "Start a new session with {name}",
			"menu.rename": "Rename",
			"menu.hide": "Hide",
			"menu.unhide": "Unhide",
			"hide.rejected": "The default preset cannot be hidden. Set another preset as default first.",
			"action.failed": "Action failed, please retry",
			"start.noWorkspace": "No workspace available to start a session",
			"rename.title": "Rename preset",
			"rename.hint": "Display name and description only; preset files and id are untouched",
			"field.name": "Display name",
			"field.description": "Description",
			"seat.hint": "Preset for the new session",
			"seat.noDescription": "No description",
			"seat.default": "Default",
			"seat.setDefault": "Set as default",
			"seat.unsetDefault": "Clear default"
		};
		/**
		* Fold and order the Host roster with the plugin's display state. Presets in
		* the complete managed order lead; Host additions not reconciled yet follow
		* in Host order.
		* @param presets - the Host roster with explicit-user-default flags projected.
		* @param state - the plugin store snapshot (`order` + `hidden` + `overrides`).
		* @returns one entry per preset, display facts resolved.
		*/
		function deriveRoster(presets, state) {
			const hidden = new Set(Array.isArray(state.hidden) ? state.hidden : []);
			const byId = new Map(presets.map((preset) => [preset.id, preset]));
			const ordered = [];
			const seen = /* @__PURE__ */ new Set();
			for (const id of state.order) {
				const preset = byId.get(id);
				if (preset === void 0 || seen.has(id)) continue;
				ordered.push(preset);
				seen.add(id);
			}
			for (const preset of presets) {
				if (seen.has(preset.id)) continue;
				ordered.push(preset);
				seen.add(preset.id);
			}
			return ordered.map((preset) => {
				const override = state.overrides?.[preset.id];
				return {
					id: preset.id,
					trust: preset.trust,
					isDefault: preset.isDefault,
					hidden: hidden.has(preset.id),
					broken: preset.broken !== void 0,
					displayName: override?.name ?? preset.name ?? preset.id,
					description: override?.description ?? preset.description
				};
			});
		}
		/**
		* Reconcile the complete order and independent hidden set:
		* - ids that no longer exist drop out; duplicates collapse;
		* - preset ids the roster gained append at the end in roster order;
		* - the default preset is removed from hidden;
		* - a fresh v2 installation starts with `initialized:false`: every existing
		*   Host preset is appended visible, regardless of how many already exist;
		* - an old v1 snapshot has neither schema nor hidden: ids outside its visible
		*   `order` migrate to hidden while retaining a deterministic full order;
		* - the already-deployed intermediate complete-order model has `hidden` but
		*   no schema marker, so it upgrades in place without changing visibility.
		* Pure: returns the next state facts, never writes.
		* @param presets - the current roster.
		* @param stored - the hydrated store core, possibly an old whole-object snapshot.
		* @returns a current, initialized schema with reconciled order and hidden ids.
		*/
		function reconcile(presets, stored) {
			const order = Array.isArray(stored.order) ? stored.order.filter((id) => typeof id === "string") : [];
			const storedHidden = Array.isArray(stored.hidden) ? stored.hidden.filter((id) => typeof id === "string") : void 0;
			const legacyVisibleOrder = stored.schemaVersion !== 2 && storedHidden === void 0;
			const existing = new Set(presets.map((preset) => preset.id));
			const next = [];
			const seen = /* @__PURE__ */ new Set();
			for (const id of order) {
				if (!existing.has(id) || seen.has(id)) continue;
				next.push(id);
				seen.add(id);
			}
			const appended = [];
			for (const preset of presets) {
				if (seen.has(preset.id)) continue;
				next.push(preset.id);
				appended.push(preset.id);
				seen.add(preset.id);
			}
			const defaultId = presets.find((preset) => preset.isDefault)?.id;
			const hiddenSource = legacyVisibleOrder ? appended : storedHidden ?? [];
			const nextHidden = [];
			const hiddenSeen = /* @__PURE__ */ new Set();
			for (const id of hiddenSource) {
				if (!existing.has(id) || id === defaultId || hiddenSeen.has(id)) continue;
				nextHidden.push(id);
				hiddenSeen.add(id);
			}
			return {
				schemaVersion: 2,
				initialized: true,
				order: next,
				hidden: nextHidden
			};
		}
		/**
		* Reject hiding the explicit user default without changing visibility or settings.
		* @param presets - the current roster.
		* @param hidden - the stored hidden ids.
		* @param id - the preset to hide.
		* @returns the next hidden ids, or the rejection reason.
		*/
		function planHide(presets, hidden, id) {
			if (presets.some((preset) => preset.id === id && preset.isDefault)) return {
				ok: false,
				reason: "default"
			};
			return {
				ok: true,
				hidden: [...hidden.filter((existing) => existing !== id), id]
			};
		}
		/**
		* Plan an unhide: remove only the visibility marker; the complete order never
		* moved, so the preset returns to its prior position.
		* @param hidden - the stored hidden ids.
		* @param id - the preset to unhide.
		* @returns the next hidden ids.
		*/
		function planUnhide(hidden, id) {
			return hidden.filter((existing) => existing !== id);
		}
		//#endregion
		//#region src/client/styles.ts
		/** Plugin-owned styling; official Workspace rows keep their own CSS authority. */
		const CSS = `
.pm-status {
  padding: 10px 12px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary);
}
.pm-retry {
  border: none; background: transparent; padding: 0; font-size: 12px; line-height: 18px;
  color: var(--dsw-alias-state-business-primary); cursor: pointer;
}
.pm-action-contents { display: contents; }
.pm-icon-button {
  flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; border: none; background: transparent; padding: 0;
  border-radius: 4px; color: var(--dsw-alias-label-tertiary); cursor: pointer;
}
.pm-icon-button:hover { color: var(--dsw-alias-label-primary); }
.pm-icon-button:disabled { color: var(--dsw-alias-label-quaternary); cursor: default; }
.pm-seat-root { display: inline-flex; flex-direction: column; align-items: flex-start; min-width: 0; }
.pm-seat {
  display: inline-flex; align-items: center; gap: 4px; max-width: min(100%, 240px);
  min-height: 28px; padding: 0 8px; border: none; border-radius: 16px;
  background: transparent; color: var(--dsw-alias-label-primary); font-size: 13px;
  line-height: 20px; font-weight: 500; white-space: nowrap; overflow: hidden;
  text-overflow: ellipsis; cursor: pointer;
}
.pm-seat:not(:disabled):hover, .pm-seat[aria-expanded='true'] { background: var(--dsw-alias-interactive-bg-hover); }
.pm-seat:disabled { cursor: default; color: var(--dsw-alias-label-quaternary); }
.pm-seat-icon, .pm-seat-chevron { flex: none; }
.pm-seat-icon { color: var(--dsw-alias-label-primary); }
.pm-seat-chevron { color: var(--dsw-alias-label-caption); }
.pm-seat-notice {
  margin-top: 2px; padding: 2px 8px; font-size: 11px; line-height: 16px;
  color: var(--dsw-alias-state-error-primary);
}
.pm-menu-item { display: flex; flex-direction: column; gap: 2px; max-width: 280px; }
.pm-menu-item-heading { display: flex; align-items: center; gap: 8px; min-width: 0; }
.pm-menu-item-name { font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-primary); }
.pm-menu-item-default, .pm-menu-item-default-action {
  flex: none; font-size: 11px; line-height: 16px; color: var(--dsw-alias-state-business-primary);
}
.pm-menu-item-default-action { display: none; }
.pm-menu-item-default-candidate:hover .pm-menu-item-default,
button:hover .pm-menu-item-default-candidate .pm-menu-item-default,
button:focus-visible .pm-menu-item-default-candidate .pm-menu-item-default { display: none; }
.pm-menu-item-default-candidate:hover .pm-menu-item-default-action,
button:hover .pm-menu-item-default-candidate .pm-menu-item-default-action,
button:focus-visible .pm-menu-item-default-candidate .pm-menu-item-default-action { display: inline; }
.pm-menu-item-desc {
  font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-caption); white-space: normal;
}
.pm-rename-hint { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.pm-rename-fields { margin-top: 12px; }
.pm-rename-field { display: flex; flex-direction: column; gap: 4px; }
.pm-rename-field + .pm-rename-field { margin-top: 10px; }
.pm-rename-label { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.pm-rename-input, .pm-rename-textarea {
  width: 100%; box-sizing: border-box; padding: 6px 8px;
  border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px;
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
  font-size: 13px; line-height: 20px; outline: none;
}
.pm-rename-input:focus, .pm-rename-textarea:focus { border-color: var(--dsw-alias-state-business-primary); }
.pm-rename-textarea { min-height: 72px; font-family: inherit; resize: vertical; }
`;
		/** The injected style element id, for diagnostics and HMR disposal. */
		const STYLE_ELEMENT_ID = "dsh-preset-manager-styles";
		/** Class names for the plugin-only decorations and dialogs. */
		const css = {
			status: "pm-status",
			retry: "pm-retry",
			actionContents: "pm-action-contents",
			iconButton: "pm-icon-button",
			seatRoot: "pm-seat-root",
			seat: "pm-seat",
			seatIcon: "pm-seat-icon",
			seatChevron: "pm-seat-chevron",
			seatNotice: "pm-seat-notice",
			menuItem: "pm-menu-item",
			menuItemHeading: "pm-menu-item-heading",
			menuItemName: "pm-menu-item-name",
			menuItemDesc: "pm-menu-item-desc",
			menuItemDefault: "pm-menu-item-default",
			menuItemDefaultAction: "pm-menu-item-default-action",
			menuItemDefaultCandidate: "pm-menu-item-default-candidate",
			renameHint: "pm-rename-hint",
			renameFields: "pm-rename-fields",
			renameField: "pm-rename-field",
			renameLabel: "pm-rename-label",
			renameInput: "pm-rename-input",
			renameTextarea: "pm-rename-textarea"
		};
		/** Install the plugin stylesheet once. */
		function installStyles() {
			if (document.getElementById("dsh-preset-manager-styles") !== null) return () => {};
			const style = document.createElement("style");
			style.id = STYLE_ELEMENT_ID;
			style.dataset.plugin = "dsh-preset-manager";
			style.textContent = CSS;
			document.head.appendChild(style);
			return () => {
				style.remove();
			};
		}
		//#endregion
		//#region src/client/PresetMenu.tsx
		/**
		* The preset management menu (⋯): rename, and hide/unhide. The same menu
		* component serves both visible and hidden groups.
		*/
		/**
		* Render the management menu.
		* @param props - menu actions.
		* @returns the anchor button with its portal menu.
		*/
		function PresetMenu({ label, hidden, onRename, onHide, onUnhide, t }) {
			const [open, setOpen] = (0, react.useState)(false);
			const close = () => {
				setOpen(false);
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Menu, {
				open,
				onClose: close,
				items: [{
					id: "rename",
					label: t("menu.rename")
				}, hidden ? {
					id: "unhide",
					label: t("menu.unhide")
				} : {
					id: "hide",
					label: t("menu.hide")
				}],
				onSelect: (id) => {
					close();
					if (id === "rename") onRename();
					else if (id === "hide") onHide();
					else onUnhide();
				},
				align: "end",
				dense: true,
				portal: true,
				anchor: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: css.iconButton,
					"aria-label": t("preset.actions.aria", { name: label }),
					"aria-haspopup": "menu",
					"aria-expanded": open,
					onClick: () => {
						setOpen((value) => !value);
					},
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconEllipsisOutline16, {})
				})
			});
		}
		//#endregion
		//#region src/client/PresetRowDecorations.tsx
		/** Preset-only seats rendered inside the official Workspace project row. */
		/** Preset management controls occupying the official project row action seat. */
		function PresetRowActions({ group, workspaces, onStartSession, onRename, onHide, onUnhide, t }) {
			const [plusOpen, setPlusOpen] = (0, react.useState)(false);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: css.actionContents,
				onClick: (event) => {
					event.stopPropagation();
				},
				children: [workspaces.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Menu, {
					open: plusOpen,
					onClose: () => {
						setPlusOpen(false);
					},
					items: workspaces.map((workspace) => ({
						id: workspace.id,
						label: workspace.title
					})),
					onSelect: (workspaceId) => {
						setPlusOpen(false);
						onStartSession(workspaceId);
					},
					align: "end",
					dense: true,
					portal: true,
					anchor: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: css.iconButton,
						"aria-label": t("preset.start.aria", { name: group.label }),
						title: t("preset.start.aria", { name: group.label }),
						"aria-haspopup": "menu",
						"aria-expanded": plusOpen,
						disabled: group.broken,
						onClick: () => {
							setPlusOpen((value) => !value);
						},
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlusOutline16, {})
					})
				}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: css.iconButton,
					"aria-label": t("preset.start.aria", { name: group.label }),
					title: t("preset.start.aria", { name: group.label }),
					disabled: group.broken,
					onClick: () => {
						onStartSession(void 0);
					},
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPlusOutline16, {})
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PresetMenu, {
					label: group.label,
					hidden: group.hidden,
					onRename,
					onHide,
					onUnhide,
					t
				})]
			});
		}
		//#endregion
		//#region src/client/RenameDialog.tsx
		/**
		* The rename dialog: display name + description overrides. Confirming writes
		* only the plugin store (`overrides`); preset files and ids are untouched.
		*/
		/**
		* Render the rename modal.
		* @param props - target entry and callbacks.
		* @returns the modal.
		*/
		function RenameDialog({ entry, onConfirm, onClose, t }) {
			const [name, setName] = (0, react.useState)(entry.displayName);
			const [description, setDescription] = (0, react.useState)(entry.description ?? "");
			const composing = (0, react.useRef)(false);
			(0, react.useEffect)(() => {
				setName(entry.displayName);
				setDescription(entry.description ?? "");
			}, [entry]);
			const blocked = name.trim() === "";
			const confirm = () => {
				if (blocked) return;
				onConfirm({
					name: name.trim(),
					description: description.trim()
				});
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_deepseek_ai_dsh_client_ui_primitives.Modal, {
				open: true,
				onClose,
				closeLabel: t("close"),
				title: t("rename.title"),
				footer: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
					variant: "outline",
					onClick: onClose,
					children: t("cancel")
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
					variant: "primary",
					disabled: blocked,
					onClick: confirm,
					children: t("save")
				})] }),
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: css.renameHint,
					children: t("rename.hint")
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: css.renameFields,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: css.renameField,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: css.renameLabel,
							htmlFor: "pm-rename-name",
							children: t("field.name")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							id: "pm-rename-name",
							className: css.renameInput,
							value: name,
							autoFocus: true,
							onFocus: (e) => {
								e.target.select();
							},
							onChange: (e) => {
								setName(e.target.value);
							},
							onCompositionStart: () => {
								composing.current = true;
							},
							onCompositionEnd: () => {
								composing.current = false;
							},
							onKeyDown: (e) => {
								if (e.key === "Enter" && !composing.current) {
									e.preventDefault();
									confirm();
								}
							}
						})]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: css.renameField,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
							className: css.renameLabel,
							htmlFor: "pm-rename-desc",
							children: t("field.description")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
							id: "pm-rename-desc",
							className: css.renameTextarea,
							value: description,
							rows: 4,
							onChange: (e) => {
								setDescription(e.target.value);
							}
						})]
					})]
				})]
			});
		}
		//#endregion
		//#region src/client/PresetGroups.tsx
		/** Preset display metadata and actions; the Host owns the complete Session tree. */
		/**
		* Supply ordered preset metadata to the official tree.
		* @param props - framework seats and browser-owned Session actions.
		* @returns the Host tree child with display-only metadata.
		*/
		function PresetGroups(props) {
			const { useRoster, useStore, load, renderSlot, actions } = props;
			const snapshot = useRoster((value) => value);
			const state = useStore((value) => value);
			(0, react.useEffect)(() => {
				load();
			}, [load]);
			const groups = (0, react.useMemo)(() => {
				const roster = deriveRoster(snapshot.presets, state);
				return [...roster.filter((entry) => !entry.hidden), ...roster.filter((entry) => entry.hidden)].map((entry) => ({
					id: entry.id,
					label: entry.displayName,
					hidden: entry.hidden
				}));
			}, [snapshot.presets, state]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [snapshot.error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: css.status,
				children: [snapshot.error, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: css.retry,
					onClick: () => {
						load();
					},
					children: props.t("retry")
				})]
			}), renderSlot("sidebar.workspaces.presetGroups.tree", {
				groups,
				moveGroup: (id, beforeId) => {
					const next = state.order.filter((candidate) => candidate !== id);
					const index = beforeId === void 0 ? next.length : next.indexOf(beforeId);
					next.splice(index < 0 ? next.length : index, 0, id);
					actions.setOrder(next);
				},
				onSessionRename: props.onSessionRename,
				onSessionArchive: props.onSessionArchive,
				revealSessionId: props.revealSessionId,
				onSessionRevealed: props.onSessionRevealed
			})] });
		}
		/**
		* Render display management and ordinary Workspace Session creation.
		* @param props - preset identity and shared display store.
		* @returns actions and any active rename or failure dialog.
		*/
		function PresetGroupActions({ presetId, useRoster, useStore, useWorkspaces, startSessionByPreset, hide, unhide, rename, t }) {
			const snapshot = useRoster((value) => value);
			const state = useStore((value) => value);
			const workspaces = useWorkspaces((value) => value.items);
			const entry = deriveRoster(snapshot.presets, state).find((candidate) => candidate.id === presetId);
			const [renaming, setRenaming] = (0, react.useState)(false);
			const [notice, setNotice] = (0, react.useState)();
			if (entry === void 0) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: css.actionContents,
				onClick: (event) => {
					event.stopPropagation();
				},
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(PresetRowActions, {
						group: {
							label: entry.displayName,
							hidden: entry.hidden,
							broken: entry.broken
						},
						workspaces: workspaces.map((workspace) => ({
							id: workspace.workspaceId,
							title: workspace.title
						})),
						onStartSession: (workspaceId) => {
							startSessionByPreset(presetId, workspaceId).then(setNotice);
						},
						onRename: () => {
							setRenaming(true);
						},
						onHide: () => {
							hide(state, presetId).then(setNotice);
						},
						onUnhide: () => {
							unhide(state, presetId);
						},
						t
					}),
					notice !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						role: "alert",
						className: css.seatNotice,
						children: t(notice)
					}),
					renaming && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(RenameDialog, {
						entry,
						onClose: () => {
							setRenaming(false);
						},
						onConfirm: (override) => {
							rename(presetId, override);
							setRenaming(false);
						},
						t
					})
				]
			});
		}
		//#endregion
		//#region src/client/seat-menu.ts
		/**
		* Classify a hero-menu pick without coupling preset selection to default writes.
		* @param currentId - preset currently selected for the new session.
		* @param defaultId - explicit user-default preset, when one exists.
		* @param pickedId - menu row the user selected.
		* @returns the single business action for this pick.
		*/
		function classifySeatPick(currentId, defaultId, pickedId) {
			if (pickedId !== currentId) return "select";
			return pickedId === defaultId ? "unset-default" : "set-default";
		}
		/**
		* Project the visible hero menu and its default/action labels.
		* @param roster - display roster derived from Host presets and plugin state.
		* @param currentId - preset currently selected for the new session.
		* @returns visible, healthy options in roster order.
		*/
		function projectSeatOptions(roster, currentId) {
			return roster.filter((entry) => !entry.hidden && !entry.broken).map((entry) => ({
				id: entry.id,
				trust: entry.trust,
				displayName: entry.displayName,
				description: entry.description,
				isDefault: entry.isDefault,
				defaultAction: entry.id === currentId ? entry.isDefault ? "unset-default" : "set-default" : void 0
			}));
		}
		//#endregion
		//#region src/client/SeatChip.tsx
		/**
		* The shadow new-session preset chip (priority -1 over the official
		* `conversation.hero.agentPreset` entry; uninstalling the plugin restores
		* the official chip). The selection follows the current Session;
		* the roster is the plugin's derived list: only visible (ordered) presets,
		* display overrides applied, opened by the explicit-default → recent Session
		* → managed-order priority. Repeating the selected row sets or clears the
		* explicit user default.
		*/
		const UNBOUND_SEAT_KEY = "unbound";
		const SESSION_SEAT_PREFIX = "session:";
		/**
		* Address one official Hero occurrence without mounting the display store on its Session scope.
		* @param sessionId - occurrence Session, when one exists.
		* @returns stable key for the injected seat source family.
		*/
		function seatKeyOf(sessionId) {
			return sessionId === void 0 ? UNBOUND_SEAT_KEY : `${SESSION_SEAT_PREFIX}${sessionId}`;
		}
		/**
		* Recover the occurrence Session from an internally generated seat key.
		* @param key - key produced by {@link seatKeyOf}.
		* @returns occurrence Session, or undefined before one exists.
		*/
		function sessionIdOfSeatKey(key) {
			if (key === UNBOUND_SEAT_KEY) return void 0;
			if (!key.startsWith(SESSION_SEAT_PREFIX)) throw new Error(`invalid preset-manager seat key: ${key}`);
			return key.slice(8);
		}
		/**
		* Forward the official Hero occurrence into the plugin's selector child.
		* @param props - Session-maybe child renderer.
		* @returns the occurrence-bound display manager.
		*/
		function SeatRoot({ sessionId, useSessionRetainInfo, renderSlot }) {
			const main = useSessionRetainInfo((info) => sessionId === void 0 || (info?.retainedBy.mainView ?? 0) > 0);
			return renderSlot("conversation.hero.agentPreset.manager", {
				seatKey: seatKeyOf(sessionId),
				main
			});
		}
		/**
		* Render the shadow new-session chip.
		* @param props - composed slot props.
		* @returns the chip, or null when no selectable preset remains.
		*/
		function SeatChip({ seatKey, main, useRoster, useStore, useSeat, load, sync, select, setDefault, unsetDefault, t }) {
			const rosterSnapshot = useRoster((snapshot) => snapshot);
			const state = useStore((s) => s);
			const seat = useSeat(seatKey, (snapshot) => {
				if (snapshot === void 0) throw new Error(`missing preset-manager seat: ${seatKey}`);
				return snapshot;
			});
			(0, react.useEffect)(() => {
				load();
			}, [load]);
			const roster = (0, react.useMemo)(() => deriveRoster(rosterSnapshot.presets, state), [rosterSnapshot.presets, state]);
			(0, react.useEffect)(() => {
				if (rosterSnapshot.status === "ready") sync(seatKey, roster);
			}, [
				rosterSnapshot.status,
				roster,
				seatKey,
				sync
			]);
			const options = (0, react.useMemo)(() => projectSeatOptions(roster, seat.current), [roster, seat.current]);
			const chosen = options.find((option) => option.id === seat.current);
			const defaultId = options.find((option) => option.isDefault)?.id;
			const [open, setOpen] = (0, react.useState)(false);
			const [notice, setNotice] = (0, react.useState)(null);
			const [defaultBusy, setDefaultBusy] = (0, react.useState)(false);
			if (!main || chosen === void 0) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: css.seatRoot,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Menu, {
						open,
						onClose: () => {
							setOpen(false);
						},
						items: options.map((option) => ({
							id: option.id,
							label: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: `${css.menuItem}${option.defaultAction !== void 0 ? ` ${css.menuItemDefaultCandidate}` : ""}`,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: css.menuItemHeading,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: css.menuItemName,
											children: option.displayName
										}),
										option.isDefault && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: css.menuItemDefault,
											children: t("seat.default")
										}),
										option.defaultAction !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: css.menuItemDefaultAction,
											children: t(option.defaultAction === "set-default" ? "seat.setDefault" : "seat.unsetDefault")
										})
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: css.menuItemDesc,
									children: option.description ?? t("seat.noDescription")
								})]
							})
						})),
						selectedId: chosen.id,
						onSelect: (id) => {
							setOpen(false);
							const action = classifySeatPick(chosen.id, defaultId, id);
							setNotice(null);
							if (action === "select") {
								select(seatKey, id);
								return;
							}
							setDefaultBusy(true);
							(action === "set-default" ? setDefault(seatKey, id) : unsetDefault(seatKey, id)).then((failure) => {
								setNotice(failure ?? null);
							}).catch(() => {
								setNotice("action.failed");
							}).finally(() => {
								setDefaultBusy(false);
							});
						},
						align: "start",
						portal: true,
						anchor: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: css.seat,
							"aria-haspopup": "menu",
							"aria-expanded": open,
							title: seat.error ?? t("seat.hint"),
							disabled: seat.busy || defaultBusy,
							onClick: () => {
								setOpen((value) => !value);
							},
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconAgentPresetOutline16, { className: css.seatIcon }),
								chosen.displayName,
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronDownOutline14, { className: css.seatChevron })
							]
						})
					}),
					seat.error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: css.seatNotice,
						role: "alert",
						children: seat.error
					}),
					notice !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: css.seatNotice,
						role: "alert",
						children: t(notice)
					})
				]
			});
		}
		//#endregion
		//#region src/client/start-session.ts
		/**
		* Start a blank Session with one preset in an explicitly chosen Workspace.
		* @param actions - public Workspace, preset, seat, and Session operations.
		* @param presetId - requested preset identity.
		* @param workspaceId - explicit target from the row popup.
		* @returns a visible failure key, or undefined after navigation.
		*/
		async function startPresetSession(actions, presetId, workspaceId) {
			if (workspaceId === void 0) return "start.noWorkspace";
			try {
				const sessionId = await actions.connectWorkspace(workspaceId);
				const selected = await actions.selectPreset(sessionId, presetId);
				if (!selected.ok) {
					console.warn("preset selection failed:", selected);
					return "action.failed";
				}
				actions.open(sessionId);
				return;
			} catch (error) {
				console.warn("preset session start failed:", error);
				return "action.failed";
			}
		}
		//#endregion
		//#region src/client/stores.ts
		/**
		* The plugin's viewing store: complete order, independent hidden ids, and
		* display overrides. Module level exports the factory only (a module-level handle
		* would pin the store identity across plugin reloads); both registrations
		* (the preset tree and the shadow seat chip) receive the same handle, so the
		* framework resolves ONE root instance they share.
		*/
		/**
		* Create the preset manager store handle.
		* @returns the store handle (spec + type + identity + factory in one).
		*/
		function createPresetManagerStore() {
			return (0, _deepseek_ai_dsh_client_store.defineStore)({
				init: () => ({
					schemaVersion: 2,
					initialized: false,
					order: [],
					hidden: [],
					overrides: {}
				}),
				persist: "dsh.presetManager.v1",
				actions: {
					setOrder: (d, order) => {
						d.order = order;
					},
					setHidden: (d, hidden) => {
						d.hidden = hidden;
					},
					reconcileState: (d, presets) => {
						const next = reconcile(presets, d);
						d.schemaVersion = next.schemaVersion;
						d.initialized = next.initialized;
						d.order = next.order;
						d.hidden = next.hidden;
						if (d.overrides === void 0 || d.overrides === null || Array.isArray(d.overrides)) d.overrides = {};
					},
					ensureDefaultVisible: (d, id) => {
						if (!Array.isArray(d.hidden) || !d.hidden.includes(id)) return;
						d.hidden = d.hidden.filter((existing) => existing !== id);
					},
					setOverride: (d, id, override) => {
						if (d.overrides === void 0 || d.overrides === null || Array.isArray(d.overrides)) d.overrides = {};
						d.overrides[id] = {
							...d.overrides[id],
							...override
						};
					}
				}
			});
		}
		//#endregion
		//#region src/client/index.ts
		/** The agent-preset settings namespace on the host wire (stable official name). */
		const AGENT_PRESET_SETTINGS_NS = "agent-presets";
		/** Dictionary namespace owned by this plugin. */
		const NS = "presetManager";
		/** Human text for a rejected wire call (transport rejects or refuses). */
		function messageOf(error) {
			return error instanceof Error ? error.message : String(error);
		}
		/** Read only the raw user layer; the resolved value may contain a deployment fallback. */
		function explicitUserDefault(settings) {
			const snapshot = settings.getSnapshot();
			if (snapshot.status === "idle" || snapshot.status === "loading") throw new Error("agent-preset settings are not ready");
			const user = (snapshot.view?.namespaces.find((candidate) => candidate.ns === AGENT_PRESET_SETTINGS_NS))?.user;
			if (typeof user !== "object" || user === null || Array.isArray(user)) return void 0;
			const value = user.default;
			return typeof value === "string" ? value : void 0;
		}
		/** Replace the Host fallback flag with the explicit user-default projection. */
		function projectExplicitDefault(presets, explicitDefaultId) {
			return presets.map((preset) => ({
				...preset,
				isDefault: preset.id === explicitDefaultId
			}));
		}
		/** Persist one preset as the explicit user default. */
		async function writeDefaultPreset(remote, settings, id) {
			try {
				const response = await remote.settings.update(AGENT_PRESET_SETTINGS_NS, { default: id }, void 0);
				if (!response.ok) return response.error.message;
				settings.acceptView(response.value);
				return;
			} catch (error) {
				return messageOf(error);
			}
		}
		/** Clear the user default so selection can fall back to the recent Session. */
		async function clearDefaultPreset(remote, settings) {
			try {
				const response = await remote.settings.mutate(AGENT_PRESET_SETTINGS_NS, [{
					op: "unset",
					path: ["default"]
				}], void 0);
				if (!response.ok) return response.error.message;
				settings.acceptView(response.value);
				return;
			} catch (error) {
				return messageOf(error);
			}
		}
		/**
		* Roster lifecycle, default projection, and management sequencing. Pure
		* decisions live in roster.ts; this controller reserves full reads and
		* reconcile for lifecycle refreshes while settings writes and mirror updates
		* project onto the held roster.
		*/
		var RosterController = class {
			remote;
			settings;
			/** Roster snapshot shared by the tree and the shadow chip. */
			store = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)({
				status: "idle",
				error: null,
				presets: []
			});
			generation = 0;
			constructor(remote, settings) {
				this.remote = remote;
				this.settings = settings;
			}
			set(patch) {
				this.store.set({
					...this.store.getSnapshot(),
					...patch
				});
			}
			/** Project the mirrored user default without invalidating roster identity or managed state. */
			projectDefault(actions) {
				const settingsSnapshot = this.settings.getSnapshot();
				if (settingsSnapshot.status === "idle" || settingsSnapshot.status === "loading") return;
				const explicitDefaultId = explicitUserDefault(this.settings);
				const before = this.store.getSnapshot();
				if (explicitDefaultId !== void 0 && before.presets.some((preset) => preset.id === explicitDefaultId)) actions?.ensureDefaultVisible(explicitDefaultId);
				let changed = false;
				const presets = before.presets.map((preset) => {
					const isDefault = preset.id === explicitDefaultId;
					if (preset.isDefault === isDefault) return preset;
					changed = true;
					return {
						...preset,
						isDefault
					};
				});
				if (changed) this.set({ presets });
			}
			/** Read roster and explicit user default, then reconcile stored display preferences. */
			async load(actions, refresh = false) {
				if (!refresh) {
					const current = this.store.getSnapshot();
					if (current.status === "ready") {
						actions?.reconcileState(current.presets);
						return;
					}
					if (current.status === "loading") return;
				}
				const generation = ++this.generation;
				this.set({
					status: "loading",
					error: null
				});
				let presets;
				try {
					const [response] = await Promise.all([this.remote.agentPresets.list(), this.settings.ensure()]);
					if (!response.ok) throw new Error(response.error.message);
					presets = projectExplicitDefault(response.value.presets, explicitUserDefault(this.settings));
				} catch (error) {
					if (generation !== this.generation) return;
					this.set({
						status: "error",
						error: messageOf(error),
						presets: []
					});
					return;
				}
				if (generation !== this.generation) return;
				actions?.reconcileState(presets);
				this.set({
					status: "ready",
					error: null,
					presets
				});
			}
			/** Set one visible hero-menu preset as the user default. */
			async setDefault(id) {
				const { presets } = this.store.getSnapshot();
				if (!presets.some((preset) => preset.id === id)) return "action.failed";
				if (await writeDefaultPreset(this.remote, this.settings, id) !== void 0) return "action.failed";
			}
			/** Clear the explicit user default without changing the selected preset. */
			async unsetDefault(id) {
				const { presets } = this.store.getSnapshot();
				if (!presets.some((preset) => preset.id === id && preset.isDefault)) return "action.failed";
				if (await clearDefaultPreset(this.remote, this.settings) !== void 0) return "action.failed";
			}
			/** Hide a preset without writing official settings; the default one is rejected. */
			async hide(actions, state, id) {
				const { presets } = this.store.getSnapshot();
				const plan = planHide(presets, state.hidden ?? [], id);
				if (!plan.ok) return "hide.rejected";
				actions.setHidden(plan.hidden);
			}
			/** Unhide without moving the preset's stable order position. */
			async unhide(actions, state, id) {
				actions.setHidden(planUnhide(state.hidden ?? [], id));
			}
			/** Write the display name/description override (store only). */
			async rename(actions, id, override) {
				actions.setOverride(id, override);
			}
		};
		/** Keeps the hero selection attached to the current Session. */
		var SeatController = class {
			remote;
			currentSession;
			recentPresets;
			staged;
			store = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)({
				current: "",
				error: null,
				busy: false
			});
			roster = [];
			sessionId;
			/** Last observed Host choice; authoring can select through the official seat. */
			observedPreset;
			/** A choice belongs to one page; an unbound choice follows its first Session. */
			manualSelection;
			/** Successful Remote result while the Session list projection catches up. */
			appliedSelection;
			flight;
			disposed = false;
			generation = 0;
			constructor(remote, currentSession, recentPresets, staged) {
				this.remote = remote;
				this.currentSession = currentSession;
				this.recentPresets = recentPresets;
				this.staged = staged;
			}
			set(patch) {
				if (this.disposed) return;
				this.store.set({
					...this.store.getSnapshot(),
					...patch
				});
			}
			/** Read the current Session and retire choices belonging to the previous page. */
			session() {
				const session = this.currentSession();
				if (session?.id !== this.sessionId) {
					this.generation++;
					if (this.sessionId !== void 0) this.manualSelection = void 0;
					this.appliedSelection = void 0;
					this.sessionId = session?.id;
					this.observedPreset = presetOf(session);
					this.set({
						current: presetOf(session) ?? "",
						error: null,
						busy: false
					});
				}
				return session;
			}
			/** Refresh the selectable roster without replacing a manual choice on this page. */
			sync(roster) {
				this.roster = roster.filter((entry) => !entry.hidden && !entry.broken);
				if (!this.roster.some((entry) => entry.id === this.manualSelection)) this.manualSelection = void 0;
				if (!this.roster.some((entry) => entry.id === this.staged.id)) this.staged.id = void 0;
				this.apply();
			}
			/** Apply a manual choice to this blank Session, or retain it until a Session exists. */
			async select(id) {
				const session = this.session();
				if (this.store.getSnapshot().busy) return;
				this.manualSelection = id;
				if (session === void 0) this.staged.id = id;
				this.set({ error: null });
				await this.apply();
			}
			/** Preserve the current Session's selection while setting or clearing the default. */
			retainSelection(id) {
				const session = this.session();
				this.manualSelection = id;
				if (session === void 0) this.staged.id = id;
			}
			/** Reconcile the displayed preset and apply an initial or manual choice once. */
			async apply() {
				if (this.disposed) return;
				const session = this.session();
				const projected = presetOf(session);
				if (projected !== void 0 && this.observedPreset !== void 0 && projected !== this.observedPreset && projected !== this.appliedSelection?.previous) {
					this.generation++;
					this.manualSelection = projected;
				}
				this.observedPreset = projected;
				if (this.appliedSelection !== void 0 && (projected === this.appliedSelection.id || this.appliedSelection.previous !== void 0 && projected !== this.appliedSelection.previous)) this.appliedSelection = void 0;
				const actual = session?.blank ? this.appliedSelection?.id ?? projected : projected;
				const desired = this.manualSelection ?? this.staged.id ?? this.roster.find((entry) => entry.isDefault)?.id ?? (this.roster.some((entry) => entry.id === actual) ? actual : void 0) ?? this.recentPresets().find((id) => this.roster.some((entry) => entry.id === id)) ?? this.roster[0]?.id;
				if (session === void 0) {
					this.set({
						current: desired ?? "",
						busy: false
					});
					return;
				}
				if (!session.blank) {
					this.staged.id = void 0;
					this.manualSelection = void 0;
					this.set({
						current: actual ?? "",
						busy: false
					});
					return;
				}
				if (this.flight !== void 0) {
					this.set({
						current: actual ?? "",
						busy: true
					});
					await this.flight;
					return this.apply();
				}
				if (desired === void 0 || desired === actual || this.store.getSnapshot().error !== null) {
					if (desired !== void 0 && desired === actual && this.staged.id === desired) this.staged.id = void 0;
					this.set({
						current: actual ?? "",
						busy: false
					});
					return;
				}
				this.set({
					current: actual ?? "",
					busy: true
				});
				const generation = this.generation;
				const flight = Promise.resolve().then(async () => {
					try {
						const response = await this.remote.agentPresets.select(session.id, desired);
						if (this.disposed || generation !== this.generation || this.currentSession()?.id !== session.id) return;
						if (!response.ok) throw new Error(response.error.message);
						if (this.staged.id === desired) this.staged.id = void 0;
						this.manualSelection = response.value;
						this.appliedSelection = {
							id: response.value,
							previous: projected
						};
						this.set({
							current: response.value,
							busy: false
						});
					} catch (error) {
						if (this.disposed || generation !== this.generation || this.currentSession()?.id !== session.id) return;
						if (this.staged.id === desired) this.staged.id = void 0;
						this.manualSelection = void 0;
						this.set({
							current: this.appliedSelection?.id ?? presetOf(this.currentSession()) ?? "",
							busy: false,
							error: messageOf(error)
						});
					}
				});
				this.flight = flight;
				await flight;
				if (this.flight === flight) this.flight = void 0;
			}
			/** Ignore late Remote responses after this plugin scope is released. */
			dispose() {
				this.disposed = true;
			}
		};
		/** Current agent-preset projection carried by one Session list row. */
		function presetOf(session) {
			const value = session?.projectionValues?.agentPreset;
			return typeof value === "string" ? value : void 0;
		}
		/** Required services (cordis fiber inject); the inner scope adds conversation/sessions/workspaces. */
		const inject = [
			"slots",
			"locale",
			"remote",
			"remote.agentPresets",
			"remote.settings",
			"settingsScope",
			"sessions",
			"uiWorkspace"
		];
		/**
		* Register the preset tree (once the patched slot is declared) and the
		* shadow seat chip (in the conversation scope).
		* @param ctx - client root context.
		*/
		function apply(ctx) {
			ctx.effect(installStyles, "dsh-preset-manager: styles");
			const settings = ctx.settingsScope.describe();
			const controller = new RosterController(ctx.remote, settings);
			const presetStore = createPresetManagerStore();
			let currentActions;
			let startSessionByPreset = async () => "action.failed";
			startSessionByPreset = async (id, workspaceId) => {
				return startPresetSession({
					connectWorkspace: (target) => ctx.uiWorkspace.connectWorkspace(target),
					selectPreset: (sessionId, presetId) => ctx.remote.agentPresets.select(sessionId, presetId),
					open: (sessionId) => ctx.uiWorkspace.openSession(sessionId)
				}, id, workspaceId);
			};
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "dsh-preset-manager: dictionaries");
			ctx.effect(() => settings.subscribe(() => {
				const snapshot = settings.getSnapshot();
				if (snapshot.status === "ready" || snapshot.status === "unavailable") controller.projectDefault(currentActions);
			}), "dsh-preset-manager: default projection");
			ctx.effect(() => ctx.on("connection/reset", () => {
				controller.load(currentActions, true);
			}), "dsh-preset-manager: roster connection refresh");
			const treeInjected = (actions) => {
				currentActions = actions;
				controller.projectDefault(actions);
				return {
					hooks: { roster: controller.store },
					load: () => controller.load(actions),
					startSessionByPreset: (id, workspaceId) => startSessionByPreset(id, workspaceId),
					hide: (state, id) => controller.hide(actions, state, id),
					unhide: (state, id) => controller.unhide(actions, state, id),
					rename: (id, override) => controller.rename(actions, id, override)
				};
			};
			ctx.slots.inject("sidebar.workspaces.presetGroups", () => ctx.slots.register({
				name: "sidebar.workspaces.presetGroups",
				children: { "sidebar.workspaces.presetGroups.tree": {
					kind: "single",
					scope: "root"
				} },
				store: presetStore,
				inject: treeInjected,
				locale: NS
			}, PresetGroups));
			ctx.slots.inject("sidebar.workspaces.presetGroups.tree.actions", () => ctx.slots.register({
				name: "sidebar.workspaces.presetGroups.tree.actions",
				store: presetStore,
				inject: treeInjected,
				locale: NS
			}, PresetGroupActions));
			ctx.inject([
				"slots",
				"conversation",
				"sessions",
				"remote",
				"remote.agentPresets"
			], (scope) => {
				const staged = { id: void 0 };
				const seats = /* @__PURE__ */ new Map();
				const recentPresets = () => Object.values(scope.sessions.list.getSnapshot().byId).filter((session) => session.origin !== "subagent").sort((a, b) => b.updatedAt - a.updatedAt).flatMap((session) => {
					const id = presetOf(session);
					return id === void 0 ? [] : [id];
				});
				const seatFor = (sessionId) => {
					const existing = seats.get(sessionId);
					if (existing !== void 0) return existing;
					const seat = new SeatController(scope.remote, () => {
						if (sessionId === void 0) return void 0;
						const summary = scope.sessions.list.getSnapshot().byId[sessionId];
						if (summary === void 0 || (summary.retainedBy.mainView ?? 0) <= 0) return void 0;
						return {
							id: summary.id,
							blank: summary.blank,
							...summary.projectionValues === void 0 ? {} : { projectionValues: summary.projectionValues }
						};
					}, recentPresets, staged);
					seats.set(sessionId, seat);
					return seat;
				};
				scope.effect(() => {
					const stop = scope.sessions.list.subscribe(() => {
						for (const seat of seats.values()) seat.apply();
					});
					const seatInjected = (actions) => {
						if (actions !== void 0) currentActions = actions;
						controller.projectDefault(actions);
						return {
							hooks: { roster: controller.store },
							keyedHooks: { seat: (key) => seatFor(sessionIdOfSeatKey(key)).store },
							load: () => controller.load(actions),
							sync: (key, roster) => {
								seatFor(sessionIdOfSeatKey(key)).sync(roster);
							},
							select: (key, id) => seatFor(sessionIdOfSeatKey(key)).select(id),
							setDefault: (key, id) => {
								seatFor(sessionIdOfSeatKey(key)).retainSelection(id);
								return controller.setDefault(id);
							},
							unsetDefault: (key, id) => {
								seatFor(sessionIdOfSeatKey(key)).retainSelection(id);
								return controller.unsetDefault(id);
							}
						};
					};
					const chip = scope.slots.register({
						name: "conversation.hero.agentPreset",
						priority: -1,
						children: { "conversation.hero.agentPreset.manager": {
							kind: "single",
							scope: "root"
						} }
					}, SeatRoot);
					const seat = scope.slots.register({
						name: "conversation.hero.agentPreset.manager",
						store: presetStore,
						inject: seatInjected,
						locale: NS
					}, SeatChip);
					return () => {
						stop();
						for (const seatCtl of seats.values()) seatCtl.dispose();
						seats.clear();
						seat();
						chip();
					};
				}, "dsh-preset-manager: shadow seat chip");
			});
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map