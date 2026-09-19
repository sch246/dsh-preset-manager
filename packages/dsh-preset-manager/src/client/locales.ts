/**
 * `presetManager` dictionaries for display-management actions and the hero chip.
 * Session browser copy remains owned by ui-workspace; wire errors pass through untranslated.
 */

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  'retry': '重试',
  'preset.actions.aria': '预设“{name}”的操作',
  'preset.start.aria': '以预设“{name}”开始新会话',
  'menu.rename': '重命名',
  'menu.hide': '隐藏',
  'menu.unhide': '取消隐藏',
  'hide.rejected': '默认预设不能被隐藏，请先将另一个预设设为默认',
  'action.failed': '操作失败，请重试',
  'start.noWorkspace': '没有可用的工作区，无法新建会话',
  'rename.title': '重命名预设',
  'rename.hint': '只改显示名称与说明，不影响预设文件与 id',
  'field.name': '显示名称',
  'field.description': '说明',
  'seat.hint': '新会话预设',
  'seat.noDescription': '无说明',
  'seat.default': '默认',
  'seat.setDefault': '设为默认',
  'seat.unsetDefault': '取消默认',
} satisfies Record<string, string>

/** The presetManager namespace key union. */
export type PresetManagerKey = keyof typeof zh

/** English dictionary, checked complete against the zh key set. */
export const en = {
  'retry': 'Retry',
  'preset.actions.aria': 'Preset actions for {name}',
  'preset.start.aria': 'Start a new session with {name}',
  'menu.rename': 'Rename',
  'menu.hide': 'Hide',
  'menu.unhide': 'Unhide',
  'hide.rejected': 'The default preset cannot be hidden. Set another preset as default first.',
  'action.failed': 'Action failed, please retry',
  'start.noWorkspace': 'No workspace available to start a session',
  'rename.title': 'Rename preset',
  'rename.hint': 'Display name and description only; preset files and id are untouched',
  'field.name': 'Display name',
  'field.description': 'Description',
  'seat.hint': 'Preset for the new session',
  'seat.noDescription': 'No description',
  'seat.default': 'Default',
  'seat.setDefault': 'Set as default',
  'seat.unsetDefault': 'Clear default',
} satisfies Record<PresetManagerKey, string>
