import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots';
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client';
/** One workspace choice of the preset row's + picker. */
export interface WorkspaceChoice {
    id: WorkspaceId;
    title: string;
}
/** Preset management controls occupying the official project row action seat. */
export declare function PresetRowActions({ group, workspaces, onStartSession, onRename, onHide, onUnhide, t, }: {
    group: {
        label: string;
        hidden: boolean;
        broken: boolean;
    };
    workspaces: readonly WorkspaceChoice[];
    onStartSession: (workspaceId: WorkspaceId | undefined) => void;
    onRename: () => void;
    onHide: () => void;
    onUnhide: () => void;
    t: PropsLocale<'presetManager'>['t'];
}): import("react").JSX.Element;
