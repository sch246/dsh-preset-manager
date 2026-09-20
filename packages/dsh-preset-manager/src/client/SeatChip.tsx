/**
 * The shadow new-session preset chip (priority -1 over the official
 * `conversation.hero.agentPreset` entry; uninstalling the plugin restores
 * the official chip). The selection follows the current Session;
 * the roster is the plugin's derived list: only visible (ordered) presets,
 * display overrides applied, opened by the explicit-default → recent Session
 * → managed-order priority. Repeating the selected row sets or clears the
 * explicit user default.
 */
import { useEffect, useMemo, useState } from 'react'
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { InjectFace, PropsLocale, PropsRuntime, PropsStore, PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import { IconAgentPresetOutline16, IconChevronDownOutline14, Menu } from '@deepseek-ai/dsh-client-ui-primitives'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
// Type-only: pulls the ui-conversation SlotMap merge (the hero seat).
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import { deriveRoster, type PresetManagerState, type RosterEntry, type RosterSnapshot } from './roster.ts'
import type { PresetManagerKey } from './locales.ts'
import { classifySeatPick, projectSeatOptions } from './seat-menu.ts'
import type { createPresetManagerStore } from './stores.ts'
import { css } from './styles.ts'

/** Selection and apply state of the seat controller. */
export interface SeatState {
  /** The committed Session preset, or the choice awaiting the first Session. */
  current: string
  /** A rejected apply's message, cleared by the next attempt. */
  error: string | null
  busy: boolean
}

/** Registration-side business face for the shadow chip. */
export interface SeatChipInjected {
  hooks: {
    /** Roster snapshot bound by the renderer as useRoster (shared with the tree). */
    roster: SnapshotStore<RosterSnapshot>
  }
  keyedHooks: {
    /** Resolve the seat snapshot addressed by one official Hero occurrence. */
    seat: (key: string) => SnapshotStore<SeatState>
  }
  /** Read roster and explicit user default before the chip first renders. */
  load: () => Promise<void>
  /** Resolve initial priority from the ready, managed-order roster. */
  sync: (seatKey: string, roster: readonly RosterEntry[]) => void
  /** Stage one preset for the next session. */
  select: (seatKey: string, id: string) => Promise<void>
  /** Persist the selected preset as the explicit user default. */
  setDefault: (seatKey: string, id: string) => Promise<PresetManagerKey | undefined>
  /** Clear the selected preset from the official settings user layer. */
  unsetDefault: (seatKey: string, id: string) => Promise<PresetManagerKey | undefined>
}

/** Full component props: hero seat + shared store + inject face + locale. */
export type SeatChipProps =
  PropsRuntime<'conversation.hero.agentPreset.manager'>
  & PropsStore<ReturnType<typeof createPresetManagerStore>>
  & InjectFace<SeatChipInjected>
  & PropsLocale<'presetManager'>

const UNBOUND_SEAT_KEY = 'unbound'
const SESSION_SEAT_PREFIX = 'session:'

/**
 * Address one official Hero occurrence without mounting the display store on its Session scope.
 * @param sessionId - occurrence Session, when one exists.
 * @returns stable key for the injected seat source family.
 */
export function seatKeyOf(sessionId: SessionId | undefined): string {
  return sessionId === undefined ? UNBOUND_SEAT_KEY : `${SESSION_SEAT_PREFIX}${sessionId}`
}

/**
 * Recover the occurrence Session from an internally generated seat key.
 * @param key - key produced by {@link seatKeyOf}.
 * @returns occurrence Session, or undefined before one exists.
 */
export function sessionIdOfSeatKey(key: string): SessionId | undefined {
  if (key === UNBOUND_SEAT_KEY) return undefined
  if (!key.startsWith(SESSION_SEAT_PREFIX)) throw new Error(`invalid preset-manager seat key: ${key}`)
  return key.slice(SESSION_SEAT_PREFIX.length) as SessionId
}

/**
 * Forward the official Hero occurrence into the plugin's selector child.
 * @param props - Session-maybe child renderer.
 * @returns the occurrence-bound display manager.
 */
export function SeatRoot({
  sessionId, useSessionRetainInfo, renderSlot,
}: PropsRuntime<'conversation.hero.agentPreset'> & PropsRenderSlots<'conversation.hero.agentPreset.manager'>) {
  const main = useSessionRetainInfo(info => sessionId === undefined
    || (info?.retainedBy.mainView ?? 0) > 0)
  return renderSlot('conversation.hero.agentPreset.manager', { seatKey: seatKeyOf(sessionId), main })
}

/**
 * Render the shadow new-session chip.
 * @param props - composed slot props.
 * @returns the chip, or null when no selectable preset remains.
 */
export function SeatChip({
  seatKey, main, useRoster, useStore, useSeat,
  load, sync, select, setDefault, unsetDefault, t,
}: SeatChipProps) {
  const rosterSnapshot = useRoster(snapshot => snapshot)
  const state = useStore((s: PresetManagerState) => s)
  const seat = useSeat(seatKey, (snapshot) => {
    if (snapshot === undefined) throw new Error(`missing preset-manager seat: ${seatKey}`)
    return snapshot
  })

  useEffect(() => {
    void load()
  }, [load])

  const roster = useMemo(
    () => deriveRoster(rosterSnapshot.presets, state),
    [rosterSnapshot.presets, state],
  )
  useEffect(() => {
    if (rosterSnapshot.status === 'ready') sync(seatKey, roster)
  }, [rosterSnapshot.status, roster, seatKey, sync])
  const options = useMemo(
    () => projectSeatOptions(roster, seat.current),
    [roster, seat.current],
  )
  const chosen = options.find(option => option.id === seat.current)
  const defaultId = options.find(option => option.isDefault)?.id
  // Declared before the early return: an empty roster renders the chip with
  // no menu, and the hook count must not change when options arrive later
  // (a conditional hook order crashes React and abdicates the seat entry).
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<PresetManagerKey | null>(null)
  const [defaultBusy, setDefaultBusy] = useState(false)
  if (!main || chosen === undefined) return null

  return (
    <span className={css.seatRoot}>
      <Menu
        open={open}
        onClose={() => { setOpen(false) }}
        items={options.map(option => ({
          id: option.id,
          label: (
            <span className={`${css.menuItem}${option.defaultAction !== undefined ? ` ${css.menuItemDefaultCandidate}` : ''}`}>
              <span className={css.menuItemHeading}>
                <span className={css.menuItemName}>{option.displayName}</span>
                {option.isDefault && (
                  <span className={css.menuItemDefault}>{t('seat.default')}</span>
                )}
                {option.defaultAction !== undefined && (
                  <span className={css.menuItemDefaultAction}>
                    {t(option.defaultAction === 'set-default' ? 'seat.setDefault' : 'seat.unsetDefault')}
                  </span>
                )}
              </span>
              <span className={css.menuItemDesc}>{option.description ?? t('seat.noDescription')}</span>
            </span>
          ),
        }))}
        selectedId={chosen.id}
        onSelect={(id) => {
          setOpen(false)
          const action = classifySeatPick(chosen.id, defaultId, id)
          setNotice(null)
          if (action === 'select') {
            void select(seatKey, id)
            return
          }
          setDefaultBusy(true)
          const write = action === 'set-default' ? setDefault(seatKey, id) : unsetDefault(seatKey, id)
          void write
            .then((failure) => { setNotice(failure ?? null) })
            .catch(() => { setNotice('action.failed') })
            .finally(() => { setDefaultBusy(false) })
        }}
        align="start"
        portal
        anchor={(
          <button
            type="button"
            className={css.seat}
            aria-haspopup="menu"
            aria-expanded={open}
            title={seat.error ?? t('seat.hint')}
            disabled={seat.busy || defaultBusy}
            onClick={() => { setOpen(value => !value) }}
          >
            <IconAgentPresetOutline16 className={css.seatIcon} />
            {chosen.displayName}
            <IconChevronDownOutline14 className={css.seatChevron} />
          </button>
        )}
      />
      {seat.error !== null && <span className={css.seatNotice} role="alert">{seat.error}</span>}
      {notice !== null && <span className={css.seatNotice} role="alert">{t(notice)}</span>}
    </span>
  )
}
