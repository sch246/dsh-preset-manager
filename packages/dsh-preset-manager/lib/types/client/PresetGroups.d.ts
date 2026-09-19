import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client';
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store';
import type { InjectFace, PropsLocale, PropsRuntime, PropsStore, PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots';
import { type PresetManagerState, type RosterSnapshot } from './roster.ts';
import type { PresetManagerKey } from './locales.ts';
import type { createPresetManagerStore } from './stores.ts';
/** Display-management callbacks; official Session actions never enter this face. */
export interface PresetGroupsInjected {
    hooks: {
        roster: SnapshotStore<RosterSnapshot>;
    };
    load: () => Promise<void>;
    startSessionByPreset: (id: string, workspaceId?: WorkspaceId) => Promise<PresetManagerKey | undefined>;
    hide: (state: PresetManagerState, id: string) => Promise<PresetManagerKey | undefined>;
    unhide: (state: PresetManagerState, id: string) => Promise<void>;
    rename: (id: string, override: {
        name: string;
        description: string;
    }) => Promise<void>;
}
type SharedProps = PropsStore<ReturnType<typeof createPresetManagerStore>> & InjectFace<PresetGroupsInjected> & PropsLocale<'presetManager'>;
/** Full metadata adapter props. */
export type PresetGroupsProps = PropsRuntime<'sidebar.workspaces.presetGroups'> & PropsRenderSlots<'sidebar.workspaces.presetGroups.tree'> & SharedProps;
/**
 * Supply ordered preset metadata to the official tree.
 * @param props - framework seats and browser-owned Session actions.
 * @returns the Host tree child with display-only metadata.
 */
export declare function PresetGroups(props: PresetGroupsProps): import("react").JSX.Element;
/** Preset-only controls mounted inside an official group header. */
export type PresetGroupActionsProps = PropsRuntime<'sidebar.workspaces.presetGroups.tree.actions'> & SharedProps;
/**
 * Render display management and ordinary Workspace Session creation.
 * @param props - preset identity and shared display store.
 * @returns actions and any active rename or failure dialog.
 */
export declare function PresetGroupActions({ presetId, useRoster, useStore, useWorkspaces, startSessionByPreset, hide, unhide, rename, t }: PresetGroupActionsProps): import("react").JSX.Element | null;
export {};
