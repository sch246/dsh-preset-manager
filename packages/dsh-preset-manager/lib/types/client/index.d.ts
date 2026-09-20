/**
 * dsh-preset-manager browser half.
 *
 * Preset metadata, group actions and the hero share one root display store.
 * ui-workspace owns the Session tree; ui-agent-preset owns authoring and settings.
 * The priority -1 hero shadow owns the plugin's only default write entry.
 *
 * The default lives in the user layer of the official `agent-presets.default`
 * setting. The ui-settings describe mirror projects default-only changes onto
 * the held roster; initial load and connection recovery own roster identity
 * refreshes. Session selection and navigation use existing official services.
 */
import type { Context as ClientContext } from '@deepseek-ai/cordis';
import { type PresetManagerKey } from './locales.ts';
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface SlotMap {
        /** Occurrence-bound selector beneath the official Session-maybe hero position. */
        'conversation.hero.agentPreset.manager': {
            kind: 'single';
            scope: 'root';
            owner: {
                seatKey: string;
                main: boolean;
            };
        };
    }
    interface LocaleNamespaceMap {
        /** The preset tree and shadow chip copy. */
        presetManager: PresetManagerKey;
    }
}
/** Required services (cordis fiber inject); the inner scope adds conversation/sessions/workspaces. */
export declare const inject: string[];
/**
 * Register the preset tree (once the patched slot is declared) and the
 * shadow seat chip (in the conversation scope).
 * @param ctx - client root context.
 */
export declare function apply(ctx: ClientContext): void;
