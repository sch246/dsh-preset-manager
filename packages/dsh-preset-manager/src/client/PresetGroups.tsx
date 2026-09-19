/** Preset display metadata and actions; the Host owns the complete Session tree. */
import { useEffect, useMemo, useState } from 'react'
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { InjectFace, PropsLocale, PropsRuntime, PropsStore, PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import { deriveRoster, type PresetManagerState, type RosterSnapshot } from './roster.ts'
import type { PresetManagerKey } from './locales.ts'
import type { createPresetManagerStore } from './stores.ts'
import { PresetRowActions } from './PresetRowDecorations.tsx'
import { RenameDialog } from './RenameDialog.tsx'
import { css } from './styles.ts'

/** Display-management callbacks; official Session actions never enter this face. */
export interface PresetGroupsInjected {
  hooks: { roster: SnapshotStore<RosterSnapshot> }
  load: () => Promise<void>
  startSessionByPreset: (id: string, workspaceId?: WorkspaceId) => Promise<PresetManagerKey | undefined>
  hide: (state: PresetManagerState, id: string) => Promise<PresetManagerKey | undefined>
  unhide: (state: PresetManagerState, id: string) => Promise<void>
  rename: (id: string, override: { name: string; description: string }) => Promise<void>
}

type SharedProps = PropsStore<ReturnType<typeof createPresetManagerStore>>
  & InjectFace<PresetGroupsInjected> & PropsLocale<'presetManager'>

/** Full metadata adapter props. */
export type PresetGroupsProps = PropsRuntime<'sidebar.workspaces.presetGroups'>
  & PropsRenderSlots<'sidebar.workspaces.presetGroups.tree'> & SharedProps

/**
 * Supply ordered preset metadata to the official tree.
 * @param props - framework seats and browser-owned Session actions.
 * @returns the Host tree child with display-only metadata.
 */
export function PresetGroups(props: PresetGroupsProps) {
  const { useRoster, useStore, load, renderSlot, actions } = props
  const snapshot = useRoster(value => value)
  const state = useStore(value => value)
  useEffect(() => { void load() }, [load])
  const groups = useMemo(() => {
    const roster = deriveRoster(snapshot.presets, state)
    return [...roster.filter(entry => !entry.hidden), ...roster.filter(entry => entry.hidden)]
      .map(entry => ({ id: entry.id, label: entry.displayName, hidden: entry.hidden }))
  }, [snapshot.presets, state])
  return <>
    {snapshot.error !== null && <div role="alert" className={css.status}>
      {snapshot.error}
      <button type="button" className={css.retry} onClick={() => { void load() }}>{props.t('retry')}</button>
    </div>}
    {renderSlot('sidebar.workspaces.presetGroups.tree', {
      groups,
      moveGroup: (id, beforeId) => {
        const next = state.order.filter(candidate => candidate !== id)
        const index = beforeId === undefined ? next.length : next.indexOf(beforeId)
        next.splice(index < 0 ? next.length : index, 0, id)
        actions.setOrder(next)
      },
      onSessionRename: props.onSessionRename,
      onSessionArchive: props.onSessionArchive,
      revealSessionId: props.revealSessionId,
      onSessionRevealed: props.onSessionRevealed,
    })}
  </>
}

/** Preset-only controls mounted inside an official group header. */
export type PresetGroupActionsProps = PropsRuntime<'sidebar.workspaces.presetGroups.tree.actions'> & SharedProps

/**
 * Render display management and ordinary Workspace Session creation.
 * @param props - preset identity and shared display store.
 * @returns actions and any active rename or failure dialog.
 */
export function PresetGroupActions({ presetId, useRoster, useStore, useWorkspaces, startSessionByPreset, hide, unhide, rename, t }: PresetGroupActionsProps) {
  const snapshot = useRoster(value => value)
  const state = useStore(value => value)
  const workspaces = useWorkspaces(value => value.items)
  const entry = deriveRoster(snapshot.presets, state).find(candidate => candidate.id === presetId)
  const [renaming, setRenaming] = useState(false)
  const [notice, setNotice] = useState<PresetManagerKey | undefined>()
  if (entry === undefined) return null
  return <span className={css.actionContents} onClick={event => { event.stopPropagation() }}>
    <PresetRowActions
      group={{ label: entry.displayName, hidden: entry.hidden, broken: entry.broken }}
      workspaces={workspaces.map(workspace => ({ id: workspace.workspaceId, title: workspace.title }))}
      onStartSession={workspaceId => { void startSessionByPreset(presetId, workspaceId).then(setNotice) }}
      onRename={() => { setRenaming(true) }}
      onHide={() => { void hide(state, presetId).then(setNotice) }}
      onUnhide={() => { void unhide(state, presetId) }}
      t={t}
    />
    {notice !== undefined && <span role="alert" className={css.seatNotice}>{t(notice)}</span>}
    {renaming && <RenameDialog entry={entry} onClose={() => { setRenaming(false) }} onConfirm={override => {
      void rename(presetId, override)
      setRenaming(false)
    }} t={t} />}
  </span>
}
