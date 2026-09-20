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
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { ClientRemote } from '@deepseek-ai/dsh-api-remotes/client'
import type { SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client'
import { createSnapshotStore, type SnapshotStore } from '@deepseek-ai/dsh-client-store'
// Type-only: pulls ctx.settingsScope and the shared settings describe mirror.
import type { SettingsDescribeFace } from '@deepseek-ai/dsh-client-ui-settings/client'
// Type-only: pulls ctx.remote and the forwarded-event key face into this program.
import type {} from '@deepseek-ai/dsh-api-remotes/client'
// Type-only: pulls ctx.sessions into this program.
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
// Type-only: pulls the locale plugin's Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-locale/client'
// Type-only: pulls ctx.slots into this program.
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
// Type-only: pulls the patched ui-workspace SlotMap merge (the child slot).
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
// Type-only: pulls the ui-conversation SlotMap merge (the hero seat).
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { en, zh, type PresetManagerKey } from './locales.ts'
import type { HostPreset, PresetManagerState, ProjectedPreset, RosterEntry, RosterSnapshot } from './roster.ts'
import { planHide, planUnhide } from './roster.ts'
import { PresetGroups, PresetGroupActions, type PresetGroupsInjected } from './PresetGroups.tsx'
import {
  sessionIdOfSeatKey, SeatChip, SeatRoot, type SeatChipInjected, type SeatState,
} from './SeatChip.tsx'
import { startPresetSession } from './start-session.ts'
import { createPresetManagerStore, type PresetManagerBakedActions } from './stores.ts'
import { installStyles } from './styles.ts'

/** The agent-preset settings namespace on the host wire (stable official name). */
const AGENT_PRESET_SETTINGS_NS = 'agent-presets'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface SlotMap {
    /** Occurrence-bound selector beneath the official Session-maybe hero position. */
    'conversation.hero.agentPreset.manager': {
      kind: 'single'
      scope: 'root'
      owner: { seatKey: string; main: boolean }
    }
  }
  interface LocaleNamespaceMap {
    /** The preset tree and shadow chip copy. */
    presetManager: PresetManagerKey
  }
}

/** Dictionary namespace owned by this plugin. */
const NS = 'presetManager'

/** Human text for a rejected wire call (transport rejects or refuses). */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Read only the raw user layer; the resolved value may contain a deployment fallback. */
function explicitUserDefault(settings: SettingsDescribeFace): string | undefined {
  const snapshot = settings.getSnapshot()
  if (snapshot.status === 'idle' || snapshot.status === 'loading') {
    throw new Error('agent-preset settings are not ready')
  }
  const row = snapshot.view?.namespaces.find(candidate => candidate.ns === AGENT_PRESET_SETTINGS_NS)
  const user = row?.user
  if (typeof user !== 'object' || user === null || Array.isArray(user)) return undefined
  const value = (user as Record<string, unknown>).default
  return typeof value === 'string' ? value : undefined
}

/** Replace the Host fallback flag with the explicit user-default projection. */
function projectExplicitDefault(
  presets: readonly HostPreset[],
  explicitDefaultId: string | undefined,
): ProjectedPreset[] {
  return presets.map(preset => ({ ...preset, isDefault: preset.id === explicitDefaultId }))
}

/** Persist one preset as the explicit user default. */
async function writeDefaultPreset(
  remote: Pick<ClientRemote, 'settings'>,
  settings: SettingsDescribeFace,
  id: string,
): Promise<string | undefined> {
  try {
    const response = await remote.settings.update(
      AGENT_PRESET_SETTINGS_NS,
      { default: id },
      undefined,
    )
    if (!response.ok) return response.error.message
    settings.acceptView(response.value)
    return undefined
  } catch (error) {
    return messageOf(error)
  }
}

/** Clear the user default so selection can fall back to the recent Session. */
async function clearDefaultPreset(
  remote: Pick<ClientRemote, 'settings'>,
  settings: SettingsDescribeFace,
): Promise<string | undefined> {
  try {
    const response = await remote.settings.mutate(
      AGENT_PRESET_SETTINGS_NS,
      [{ op: 'unset', path: ['default'] }],
      undefined,
    )
    if (!response.ok) return response.error.message
    settings.acceptView(response.value)
    return undefined
  } catch (error) {
    return messageOf(error)
  }
}

/**
 * Roster lifecycle, default projection, and management sequencing. Pure
 * decisions live in roster.ts; this controller reserves full reads and
 * reconcile for lifecycle refreshes while settings writes and mirror updates
 * project onto the held roster.
 */
class RosterController {
  /** Roster snapshot shared by the tree and the shadow chip. */
  readonly store: SnapshotStore<RosterSnapshot> = createSnapshotStore<RosterSnapshot>({
    status: 'idle',
    error: null,
    presets: [],
  })

  private generation = 0

  constructor(
    private readonly remote: Pick<ClientRemote, 'agentPresets' | 'settings'>,
    private readonly settings: SettingsDescribeFace,
  ) {}

  private set(patch: Partial<RosterSnapshot>): void {
    this.store.set({ ...this.store.getSnapshot(), ...patch })
  }

  /** Project the mirrored user default without invalidating roster identity or managed state. */
  projectDefault(actions?: PresetManagerBakedActions): void {
    const settingsSnapshot = this.settings.getSnapshot()
    if (settingsSnapshot.status === 'idle' || settingsSnapshot.status === 'loading') return
    const explicitDefaultId = explicitUserDefault(this.settings)
    const before = this.store.getSnapshot()
    if (
      explicitDefaultId !== undefined
      && before.presets.some(preset => preset.id === explicitDefaultId)
    ) {
      // The action is an Immer no-op unless an external settings writer named
      // a currently hidden preset, so ordinary default changes do not publish
      // or persist the preset-manager store.
      actions?.ensureDefaultVisible(explicitDefaultId)
    }
    let changed = false
    const presets = before.presets.map((preset) => {
      const isDefault = preset.id === explicitDefaultId
      if (preset.isDefault === isDefault) return preset
      changed = true
      return { ...preset, isDefault }
    })
    if (changed) this.set({ presets })
  }

  /** Read roster and explicit user default, then reconcile stored display preferences. */
  async load(actions?: PresetManagerBakedActions, refresh = false): Promise<void> {
    if (!refresh) {
      const current = this.store.getSnapshot()
      if (current.status === 'ready') {
        actions?.reconcileState(current.presets)
        return
      }
      if (current.status === 'loading') return
    }
    const generation = ++this.generation
    this.set({ status: 'loading', error: null })
    let presets: readonly ProjectedPreset[]
    try {
      const [response] = await Promise.all([
        this.remote.agentPresets.list(),
        this.settings.ensure(),
      ])
      if (!response.ok) throw new Error(response.error.message)
      presets = projectExplicitDefault(response.value.presets, explicitUserDefault(this.settings))
    } catch (error) {
      if (generation !== this.generation) return
      this.set({ status: 'error', error: messageOf(error), presets: [] })
      return
    }
    if (generation !== this.generation) return
    // Publish ready only after the store has atomically classified and folded
    // fresh / legacy / current state. This prevents a one-render visibility
    // flash while a whole-object legacy snapshot is still unreconciled.
    actions?.reconcileState(presets)
    this.set({ status: 'ready', error: null, presets })
  }

  /** Set one visible hero-menu preset as the user default. */
  async setDefault(id: string): Promise<PresetManagerKey | undefined> {
    const { presets } = this.store.getSnapshot()
    if (!presets.some(preset => preset.id === id)) return 'action.failed'
    const failure = await writeDefaultPreset(this.remote, this.settings, id)
    if (failure !== undefined) return 'action.failed'
    return undefined
  }

  /** Clear the explicit user default without changing the selected preset. */
  async unsetDefault(id: string): Promise<PresetManagerKey | undefined> {
    const { presets } = this.store.getSnapshot()
    if (!presets.some(preset => preset.id === id && preset.isDefault)) return 'action.failed'
    const failure = await clearDefaultPreset(this.remote, this.settings)
    if (failure !== undefined) return 'action.failed'
    return undefined
  }

  /** Hide a preset without writing official settings; the default one is rejected. */
  async hide(actions: PresetManagerBakedActions, state: PresetManagerState, id: string): Promise<PresetManagerKey | undefined> {
    const { presets } = this.store.getSnapshot()
    const plan = planHide(presets, state.hidden ?? [], id)
    if (!plan.ok) return 'hide.rejected'
    actions.setHidden(plan.hidden)
    return undefined
  }

  /** Unhide without moving the preset's stable order position. */
  async unhide(actions: PresetManagerBakedActions, state: PresetManagerState, id: string): Promise<void> {
    actions.setHidden(planUnhide(state.hidden ?? [], id))
  }

  /** Write the display name/description override (store only). */
  async rename(actions: PresetManagerBakedActions, id: string, override: { name: string; description: string }): Promise<void> {
    actions.setOverride(id, override)
  }
}

/** One session's identity and whether it has started (the seat apply gate). */
interface SeatSessionSummary {
  id: SessionId
  blank: boolean
  projectionValues?: SessionSummary['projectionValues']
}

/** One manual choice made before a Conversation occurrence has a Session. */
interface SeatStage {
  id: string | undefined
}

/** Keeps the hero selection attached to the current Session. */
class SeatController {
  readonly store: SnapshotStore<SeatState> = createSnapshotStore<SeatState>({
    current: '', error: null, busy: false,
  })

  private roster: readonly RosterEntry[] = []
  private sessionId: SessionId | undefined
  /** Last observed Host choice; authoring can select through the official seat. */
  private observedPreset: string | undefined
  /** A choice belongs to one page; an unbound choice follows its first Session. */
  private manualSelection: string | undefined
  /** Successful Remote result while the Session list projection catches up. */
  private appliedSelection: { id: string; previous: string | undefined } | undefined
  private flight: Promise<void> | undefined
  private disposed = false
  private generation = 0

  constructor(
    private readonly remote: Pick<ClientRemote, 'agentPresets'>,
    private readonly currentSession: () => SeatSessionSummary | undefined,
    private readonly recentPresets: () => readonly string[],
    private readonly staged: SeatStage,
  ) {}

  private set(patch: Partial<SeatState>): void {
    if (this.disposed) return
    this.store.set({ ...this.store.getSnapshot(), ...patch })
  }

  /** Read the current Session and retire choices belonging to the previous page. */
  private session(): SeatSessionSummary | undefined {
    const session = this.currentSession()
    if (session?.id !== this.sessionId) {
      this.generation++
      if (this.sessionId !== undefined) this.manualSelection = undefined
      this.appliedSelection = undefined
      this.sessionId = session?.id
      this.observedPreset = presetOf(session)
      this.set({ current: presetOf(session) ?? '', error: null, busy: false })
    }
    return session
  }

  /** Refresh the selectable roster without replacing a manual choice on this page. */
  sync(roster: readonly RosterEntry[]): void {
    this.roster = roster.filter(entry => !entry.hidden && !entry.broken)
    if (!this.roster.some(entry => entry.id === this.manualSelection)) this.manualSelection = undefined
    if (!this.roster.some(entry => entry.id === this.staged.id)) this.staged.id = undefined
    void this.apply()
  }

  /** Apply a manual choice to this blank Session, or retain it until a Session exists. */
  async select(id: string): Promise<void> {
    const session = this.session()
    if (this.store.getSnapshot().busy) return
    this.manualSelection = id
    if (session === undefined) this.staged.id = id
    this.set({ error: null })
    await this.apply()
  }

  /** Preserve the current Session's selection while setting or clearing the default. */
  retainSelection(id: string): void {
    const session = this.session()
    this.manualSelection = id
    if (session === undefined) this.staged.id = id
  }

  /** Reconcile the displayed preset and apply an initial or manual choice once. */
  async apply(): Promise<void> {
    if (this.disposed) return
    const session = this.session()
    const projected = presetOf(session)
    if (projected !== undefined && this.observedPreset !== undefined && projected !== this.observedPreset
      && projected !== this.appliedSelection?.previous) {
      // An official authoring or settings action can select this same blank Session.
      this.generation++
      this.manualSelection = projected
    }
    this.observedPreset = projected
    if (this.appliedSelection !== undefined && (projected === this.appliedSelection.id
      || (this.appliedSelection.previous !== undefined && projected !== this.appliedSelection.previous))) {
      this.appliedSelection = undefined
    }
    const actual = session?.blank ? this.appliedSelection?.id ?? projected : projected
    const desired = this.manualSelection
      ?? this.staged.id
      ?? this.roster.find(entry => entry.isDefault)?.id
      ?? (this.roster.some(entry => entry.id === actual) ? actual : undefined)
      ?? this.recentPresets().find(id => this.roster.some(entry => entry.id === id))
      ?? this.roster[0]?.id
    if (session === undefined) {
      this.set({ current: desired ?? '', busy: false })
      return
    }
    if (!session.blank) {
      this.staged.id = undefined
      this.manualSelection = undefined
      this.set({ current: actual ?? '', busy: false })
      return
    }
    if (this.flight !== undefined) {
      this.set({ current: actual ?? '', busy: true })
      await this.flight
      return this.apply()
    }
    if (desired === undefined || desired === actual || this.store.getSnapshot().error !== null) {
      if (desired !== undefined && desired === actual && this.staged.id === desired) this.staged.id = undefined
      this.set({ current: actual ?? '', busy: false })
      return
    }
    // A visible choice reports the committed preset until the Host confirms its replacement.
    this.set({ current: actual ?? '', busy: true })
    const generation = this.generation
    const flight = Promise.resolve().then(async () => {
      try {
        const response = await this.remote.agentPresets.select(session.id, desired)
        if (this.disposed || generation !== this.generation || this.currentSession()?.id !== session.id) return
        if (!response.ok) throw new Error(response.error.message)
        if (this.staged.id === desired) this.staged.id = undefined
        this.manualSelection = response.value
        this.appliedSelection = { id: response.value, previous: projected }
        this.set({ current: response.value, busy: false })
      } catch (error) {
        if (this.disposed || generation !== this.generation || this.currentSession()?.id !== session.id) return
        if (this.staged.id === desired) this.staged.id = undefined
        this.manualSelection = undefined
        this.set({ current: this.appliedSelection?.id ?? presetOf(this.currentSession()) ?? '', busy: false, error: messageOf(error) })
      }
    })
    this.flight = flight
    await flight
    if (this.flight === flight) this.flight = undefined
  }

  /** Ignore late Remote responses after this plugin scope is released. */
  dispose(): void {
    this.disposed = true
  }
}

/** Current agent-preset projection carried by one Session list row. */
function presetOf(session: SeatSessionSummary | undefined): string | undefined {
  const value = session?.projectionValues?.agentPreset
  return typeof value === 'string' ? value : undefined
}

/** Required services (cordis fiber inject); the inner scope adds conversation/sessions/workspaces. */
export const inject = [
  'slots', 'locale', 'remote', 'remote.agentPresets', 'remote.settings', 'settingsScope', 'sessions', 'uiWorkspace',
]

/**
 * Register the preset tree (once the patched slot is declared) and the
 * shadow seat chip (in the conversation scope).
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(installStyles, 'dsh-preset-manager: styles')
  const settings = ctx.settingsScope.describe()
  const controller = new RosterController(ctx.remote, settings)
  // One shared handle → the framework resolves ONE root instance both
  // registrations read and write (the single list of the whole plugin).
  const presetStore = createPresetManagerStore()
  // Latest baked actions, set by whichever registration's inject factory ran;
  // event-driven reconciles use it, and a mount-time load() covers the rest.
  let currentActions: PresetManagerBakedActions | undefined
  let startSessionByPreset: (id: string, workspaceId?: WorkspaceId) => Promise<PresetManagerKey | undefined> = async () => 'action.failed'
  // The root preset tree can precede the conversation child scope. Navigation
  // uses the exact Session returned by the official Workspace service.
  startSessionByPreset = async (id: string, workspaceId?: WorkspaceId): Promise<PresetManagerKey | undefined> => {
    return startPresetSession({
      connectWorkspace: target => ctx.uiWorkspace.connectWorkspace(target),
      selectPreset: (sessionId, presetId) => ctx.remote.agentPresets.select(sessionId, presetId),
      open: sessionId => ctx.uiWorkspace.openSession(sessionId),
    }, id, workspaceId)
  }

  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-preset-manager: dictionaries')

  ctx.effect(() => settings.subscribe(() => {
    const snapshot = settings.getSnapshot()
    if (snapshot.status === 'ready' || snapshot.status === 'unavailable') {
      controller.projectDefault(currentActions)
    }
  }), 'dsh-preset-manager: default projection')

  ctx.effect(() => ctx.on('connection/reset', () => {
    void controller.load(currentActions, true)
  }), 'dsh-preset-manager: roster connection refresh')

  const treeInjected = (actions: PresetManagerBakedActions): PresetGroupsInjected => {
    currentActions = actions
    controller.projectDefault(actions)
    return {
      hooks: { roster: controller.store },
      load: () => controller.load(actions),
      startSessionByPreset: (id, workspaceId) => startSessionByPreset(id, workspaceId),
      hide: (state, id) => controller.hide(actions, state, id),
      unhide: (state, id) => controller.unhide(actions, state, id),
      rename: (id, override) => controller.rename(actions, id, override),
    }
  }

  // The patched slot only exists while the patched WorkspaceBrowser entry is
  // mounted; injection follows both the owner and declaration lifetimes.
  ctx.slots.inject('sidebar.workspaces.presetGroups', () => ctx.slots.register(
    {
      name: 'sidebar.workspaces.presetGroups',
      children: { 'sidebar.workspaces.presetGroups.tree': { kind: 'single', scope: 'root' } },
      store: presetStore,
      inject: treeInjected,
      locale: NS,
    },
    PresetGroups,
  ))
  ctx.slots.inject('sidebar.workspaces.presetGroups.tree.actions', () => ctx.slots.register({
    name: 'sidebar.workspaces.presetGroups.tree.actions',
    store: presetStore,
    inject: treeInjected,
    locale: NS,
  }, PresetGroupActions))

  // The shadow chip: same conversation scope as the official chip, lower
  // priority (legal shadow; uninstalling restores the official entry).
  ctx.inject([
    'slots', 'conversation', 'sessions', 'remote', 'remote.agentPresets',
  ], (scope: ClientContext) => {
    const staged: SeatStage = { id: undefined }
    const seats = new Map<SessionId | undefined, SeatController>()
    const recentPresets = (): readonly string[] => Object.values(scope.sessions.list.getSnapshot().byId)
      .filter(session => session.origin !== 'subagent')
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .flatMap(session => {
        const id = presetOf(session)
        return id === undefined ? [] : [id]
      })
    const seatFor = (sessionId: SessionId | undefined): SeatController => {
      const existing = seats.get(sessionId)
      if (existing !== undefined) return existing
      const seat = new SeatController(
        scope.remote,
        (): SeatSessionSummary | undefined => {
          if (sessionId === undefined) return undefined
          const summary = scope.sessions.list.getSnapshot().byId[sessionId]
          if (summary === undefined || (summary.retainedBy.mainView ?? 0) <= 0) return undefined
          return {
            id: summary.id,
            blank: summary.blank,
            ...(summary.projectionValues === undefined
              ? {}
              : { projectionValues: summary.projectionValues }),
          }
        },
        recentPresets,
        staged,
      )
      seats.set(sessionId, seat)
      return seat
    }
    scope.effect(() => {
      const stop = scope.sessions.list.subscribe(() => {
        for (const seat of seats.values()) void seat.apply()
      })
      const seatInjected = (
        actions: PresetManagerBakedActions | undefined,
      ): SeatChipInjected => {
        if (actions !== undefined) currentActions = actions
        controller.projectDefault(actions)
        return {
          hooks: { roster: controller.store },
          keyedHooks: {
            seat: key => seatFor(sessionIdOfSeatKey(key)).store,
          },
          load: () => controller.load(actions),
          sync: (key, roster) => { seatFor(sessionIdOfSeatKey(key)).sync(roster) },
          select: (key, id) => seatFor(sessionIdOfSeatKey(key)).select(id),
          setDefault: (key, id) => {
            const seatCtl = seatFor(sessionIdOfSeatKey(key))
            seatCtl.retainSelection(id)
            return controller.setDefault(id)
          },
          unsetDefault: (key, id) => {
            const seatCtl = seatFor(sessionIdOfSeatKey(key))
            seatCtl.retainSelection(id)
            return controller.unsetDefault(id)
          },
        }
      }
      const chip = scope.slots.register({
        name: 'conversation.hero.agentPreset',
        // Shadow the official chip (priority 0) without replacing its entry.
        priority: -1,
        children: { 'conversation.hero.agentPreset.manager': { kind: 'single', scope: 'root' } },
      }, SeatRoot)
      const seat = scope.slots.register({
        name: 'conversation.hero.agentPreset.manager',
        store: presetStore,
        inject: seatInjected,
        locale: NS,
      }, SeatChip)
      return () => {
        stop()
        for (const seatCtl of seats.values()) seatCtl.dispose()
        seats.clear()
        seat()
        chip()
      }
    }, 'dsh-preset-manager: shadow seat chip')
  })
}
