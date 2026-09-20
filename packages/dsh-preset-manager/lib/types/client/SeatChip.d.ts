import type { SnapshotStore } from '@deepseek-ai/dsh-client-store';
import type { InjectFace, PropsLocale, PropsRuntime, PropsStore, PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import { type RosterEntry, type RosterSnapshot } from './roster.ts';
import type { PresetManagerKey } from './locales.ts';
import type { createPresetManagerStore } from './stores.ts';
/** Selection and apply state of the seat controller. */
export interface SeatState {
    /** The committed Session preset, or the choice awaiting the first Session. */
    current: string;
    /** A rejected apply's message, cleared by the next attempt. */
    error: string | null;
    busy: boolean;
}
/** Registration-side business face for the shadow chip. */
export interface SeatChipInjected {
    hooks: {
        /** Roster snapshot bound by the renderer as useRoster (shared with the tree). */
        roster: SnapshotStore<RosterSnapshot>;
    };
    keyedHooks: {
        /** Resolve the seat snapshot addressed by one official Hero occurrence. */
        seat: (key: string) => SnapshotStore<SeatState>;
    };
    /** Read roster and explicit user default before the chip first renders. */
    load: () => Promise<void>;
    /** Resolve initial priority from the ready, managed-order roster. */
    sync: (seatKey: string, roster: readonly RosterEntry[]) => void;
    /** Stage one preset for the next session. */
    select: (seatKey: string, id: string) => Promise<void>;
    /** Persist the selected preset as the explicit user default. */
    setDefault: (seatKey: string, id: string) => Promise<PresetManagerKey | undefined>;
    /** Clear the selected preset from the official settings user layer. */
    unsetDefault: (seatKey: string, id: string) => Promise<PresetManagerKey | undefined>;
}
/** Full component props: hero seat + shared store + inject face + locale. */
export type SeatChipProps = PropsRuntime<'conversation.hero.agentPreset.manager'> & PropsStore<ReturnType<typeof createPresetManagerStore>> & InjectFace<SeatChipInjected> & PropsLocale<'presetManager'>;
/**
 * Address one official Hero occurrence without mounting the display store on its Session scope.
 * @param sessionId - occurrence Session, when one exists.
 * @returns stable key for the injected seat source family.
 */
export declare function seatKeyOf(sessionId: SessionId | undefined): string;
/**
 * Recover the occurrence Session from an internally generated seat key.
 * @param key - key produced by {@link seatKeyOf}.
 * @returns occurrence Session, or undefined before one exists.
 */
export declare function sessionIdOfSeatKey(key: string): SessionId | undefined;
/**
 * Forward the official Hero occurrence into the plugin's selector child.
 * @param props - Session-maybe child renderer.
 * @returns the occurrence-bound display manager.
 */
export declare function SeatRoot({ sessionId, useSessionRetainInfo, renderSlot, }: PropsRuntime<'conversation.hero.agentPreset'> & PropsRenderSlots<'conversation.hero.agentPreset.manager'>): import("react").ReactNode;
/**
 * Render the shadow new-session chip.
 * @param props - composed slot props.
 * @returns the chip, or null when no selectable preset remains.
 */
export declare function SeatChip({ seatKey, main, useRoster, useStore, useSeat, load, sync, select, setDefault, unsetDefault, t, }: SeatChipProps): import("react").JSX.Element | null;
