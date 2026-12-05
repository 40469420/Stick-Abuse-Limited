import { useRef, useState } from 'react'
import { initialSnapshot, ProfileHistory, sameBytes, type Point, type StudioSnapshot } from '@shared/profile-studio'
import { resampleCurve, resampleSpline } from '@shared/sticklab'
import type { VirtualConfig } from '@shared/virtual-controller'
export function useProfileHistory(editor: { side: number; design: Point[]; spline: boolean; pcMacros: VirtualConfig | null }) {
  const [, revise] = useState(0)
  const all = useRef(new Map<string, { model: string; history: ProfileHistory; saved: Uint8Array }>())
  const active = useRef<{ model: string; history: ProfileHistory; saved: Uint8Array } | null>(null)
  const liveEditor = useRef(editor); liveEditor.current = editor
  function capture(bytes: Uint8Array, override?: { points: Point[]; smooth: boolean }): StudioSnapshot {
    const state = liveEditor.current, entry = active.current
    const snapshot = initialSnapshot(bytes, entry?.model ?? 'G7ProCE')
    snapshot.spline = override?.smooth ?? state.spline
    snapshot.pcMacros = state.pcMacros?.model === entry?.model ? JSON.parse(JSON.stringify(state.pcMacros)) : null
    const prior = entry?.history.current
    for (let side = 0; side < 2; side++) {
      const candidate = side === state.side ? override?.points ?? state.design : prior?.designs[side]
      if (!candidate || candidate.length < 2) continue
      const fitted = snapshot.spline ? resampleSpline(candidate) : resampleCurve(candidate), actual = snapshot.designs[side]
      if (fitted.length === actual.length && fitted.every((point, i) => point.x === actual[i].x && point.y === actual[i].y)) snapshot.designs[side] = candidate.map(point => ({ ...point }))
    }
    return snapshot
  }
  function loaded(bytes: Uint8Array, model: string, device: string, slot: number): void {
    const key = `${device}:${model}:${slot}`, snapshot = initialSnapshot(bytes, model)
    snapshot.spline = liveEditor.current.spline
    snapshot.pcMacros = liveEditor.current.pcMacros?.model === model ? JSON.parse(JSON.stringify(liveEditor.current.pcMacros)) : null
    let entry = all.current.get(key)
    if (!entry) { entry = { model, history: new ProfileHistory(snapshot), saved: bytes.slice() }; all.current.set(key, entry) }
    else { if (!sameBytes(entry.history.current.bytes, bytes)) entry.history.record(snapshot, 'Read controller profile'); entry.saved = bytes.slice() }
    active.current = entry; revise(value => value + 1)
  }
  function record(bytes: Uint8Array, label: string, override?: { points: Point[]; smooth: boolean }, pcMacros?: VirtualConfig): void {
    if (!active.current) return
    const snapshot = capture(bytes, override); if (pcMacros) snapshot.pcMacros = JSON.parse(JSON.stringify(pcMacros))
    if (active.current.history.record(snapshot, label)) revise(value => value + 1)
  }
  function saved(bytes: Uint8Array): void { if (active.current) { active.current.saved = bytes.slice(); revise(value => value + 1) } }
  function dirty(bytes: ArrayLike<number>): boolean { return !active.current || !sameBytes(bytes, active.current.saved) }
  function move(index: number, direction: 'undo' | 'redo' | 'jump'): StudioSnapshot | null { if (!active.current) return null; const snapshot = active.current.history.move(index, direction); revise(value => value + 1); return snapshot }
  return { active, loaded, record, saved, dirty, move }
}
