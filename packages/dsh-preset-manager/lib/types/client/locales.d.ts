/**
 * `presetManager` dictionaries for display-management actions and the hero chip.
 * Session browser copy remains owned by ui-workspace; wire errors pass through untranslated.
 */
/** Simplified Chinese dictionary (the key-set source of truth). */
export declare const zh: {
    retry: string;
    'preset.actions.aria': string;
    'preset.start.aria': string;
    'menu.rename': string;
    'menu.hide': string;
    'menu.unhide': string;
    'hide.rejected': string;
    'action.failed': string;
    'start.noWorkspace': string;
    'rename.title': string;
    'rename.hint': string;
    'field.name': string;
    'field.description': string;
    'seat.hint': string;
    'seat.noDescription': string;
    'seat.default': string;
    'seat.setDefault': string;
    'seat.unsetDefault': string;
};
/** The presetManager namespace key union. */
export type PresetManagerKey = keyof typeof zh;
/** English dictionary, checked complete against the zh key set. */
export declare const en: {
    retry: string;
    'preset.actions.aria': string;
    'preset.start.aria': string;
    'menu.rename': string;
    'menu.hide': string;
    'menu.unhide': string;
    'hide.rejected': string;
    'action.failed': string;
    'start.noWorkspace': string;
    'rename.title': string;
    'rename.hint': string;
    'field.name': string;
    'field.description': string;
    'seat.hint': string;
    'seat.noDescription': string;
    'seat.default': string;
    'seat.setDefault': string;
    'seat.unsetDefault': string;
};
