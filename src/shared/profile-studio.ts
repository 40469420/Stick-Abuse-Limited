import { describeRawResolution } from './sticklab'
import { fit, validPoints } from './curve-editor'
import { MODELS } from './models'
import { parseProfile, serializeProfile, stick, trigger, fun, LINEAR_CURVE, button, macro } from './profile'
import type { VirtualConfig } from './virtual-controller'

export type Point = { x: number; y: number }
export interface StudioSnapshot { bytes: number[]; designs: Point[][]; spline: boolean; smoothing?: boolean[]; pcMacros: VirtualConfig | null }
export interface CurveData { designs: Point[][]; smoothing?: boolean[] }
export function restoreCurves(target: StudioSnapshot, data?: CurveData | null) {
  target.smoothing = [false,false]
  if (!Array.isArray(data?.designs)) return
  for (let i=0;i<2;i++){
    const points=data.designs[i]
    if (!validPoints(points)) continue
    const smooth=data.smoothing?.[i]===true
    const matches=(candidate:Point[])=>candidate.length===5 && candidate.every((p,j)=>
      p.x===target.designs[i][j].x && p.y===target.designs[i][j].y)
    if ((!smooth && matches(points)) || matches(fit(points,smooth))){
      target.designs[i]=points.map(({x,y})=>({x,y}))
      target.smoothing[i]=smooth
    }
  }
}
export interface HistoryPoint { label: string; at: number; parent: number | null; snapshot: StudioSnapshot }
export const cloneSnapshot = (snapshot: StudioSnapshot): StudioSnapshot => JSON.parse(JSON.stringify(snapshot))
export const sameBytes = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => a.length === b.length && Array.from(a).every((value, i) => value === b[i])
export function initialSnapshot(bytes: Uint8Array, model: string): StudioSnapshot {
  const profile = parseProfile(bytes.slice(), model)
  return { bytes: Array.from(bytes), designs: profile.sticks.map(packet => stick.curve(packet).map(point => ({ ...point }))), spline: false, pcMacros: null }
}
/** Immutable checkpoints retain abandoned branches, so every listed point remains restorable. */
export class ProfileHistory {
  readonly points: HistoryPoint[] = []
  cursor = -1
  private redoPoints: number[] = []
  constructor(snapshot: StudioSnapshot) { this.record(snapshot, 'Loaded controller profile') }
  get current(): StudioSnapshot { return cloneSnapshot(this.points[this.cursor].snapshot) }
  get undoTarget(): number | null { return this.points[this.cursor]?.parent ?? null }
  get redoTarget(): number | null { return this.redoPoints.at(-1) ?? null }
  private lastGesture: object|null = null
  record(snapshot: StudioSnapshot, label: string, gesture: object|null=null): boolean {
    if (this.cursor >= 0 && JSON.stringify(snapshot) === JSON.stringify(this.points[this.cursor].snapshot)) return false
    if(gesture && this.lastGesture===gesture && this.cursor===this.points.length-1 && this.cursor>0){
      const current=this.points[this.cursor]
      current.snapshot=cloneSnapshot(snapshot)
      current.at=Date.now()
      return true
    }
    this.lastGesture=gesture
    if(this.points.length>=250){
      this.points.shift()
      for(const point of this.points) if(point.parent!==null) point.parent=point.parent>0?point.parent-1:null
      this.cursor--
    }
    this.points.push({ label: label.slice(0, 120), at: Date.now(), parent: this.cursor < 0 ? null : this.cursor, snapshot: cloneSnapshot(snapshot) })
    this.cursor = this.points.length - 1; this.redoPoints = []; return true
  }
  move(index: number, direction: 'undo' | 'redo' | 'jump' = 'jump'): StudioSnapshot {
    if (!Number.isInteger(index) || !this.points[index]) throw Error('That history point is unavailable.')
    this.lastGesture=null
    if (direction === 'undo') this.redoPoints.push(this.cursor)
    else if (direction === 'redo') this.redoPoints.pop()
    else this.redoPoints = []
    this.cursor = index; return this.current
  }
}

export interface ProfileCard { curves?: CurveData; format: 'stick-abuse-profile'; version: 1; id: string; name: string; description: string; model: string; createdAt: string; bytes: number[] }
export const PRESETS_KEY = 'sal.profile-presets.v1'
export function validateCard(value: unknown): ProfileCard {
  const card = value as ProfileCard
  const model = MODELS.find(model => model.id === card?.model && model.support === 'full' && model.profileLength > 0)
  if (!card || card.format !== 'stick-abuse-profile' || card.version !== 1 || !model || typeof card.name !== 'string' || !card.name.trim() || card.name.length > 80 || typeof card.description !== 'string' || card.description.length > 500 || typeof card.id !== 'string' || card.id.length > 100 || typeof card.createdAt !== 'string' || !Number.isFinite(Date.parse(card.createdAt)) || !Array.isArray(card.bytes) || card.bytes.length !== model.profileLength || !card.bytes.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255)) throw Error('Invalid profile card or unsupported controller layout.')
  const snapshot=initialSnapshot(Uint8Array.from(card.bytes),card.model)
  restoreCurves(snapshot,card.curves)
  return { format: card.format, version: 1, id: card.id, name: card.name.trim(), description: card.description, model: card.model, createdAt: card.createdAt, bytes: [...card.bytes], ...(card.curves ? {curves:{designs:snapshot.designs,smoothing:snapshot.smoothing}} : {}) }
}
export function createCard(bytes: Uint8Array, model: string, name: string, description: string, curves?: CurveData): ProfileCard {
  return validateCard({ format: 'stick-abuse-profile', version: 1, id: crypto.randomUUID(), name, description, model, curves, createdAt: new Date().toISOString(), bytes: Array.from(bytes) })
}
export function parseCard(text: string): ProfileCard {
  if (text.length > 100000) throw Error('Profile card is too large.')
  return validateCard(JSON.parse(text))
}
export function parsePresetImport(text: string): ProfileCard[] {
  if (text.length > 20000000) throw Error('Preset backup is too large.')
  const value = JSON.parse(text)
  if (value?.format !== 'stick-abuse-preset-library') return [validateCard(value)]
  if (value.version !== 1 || !Array.isArray(value.cards) || !value.cards.length || value.cards.length > 200) throw Error('Invalid preset library backup.')
  return value.cards.map(validateCard)
}
export function exportPresetLibrary(cards: ProfileCard[]): string {
  return JSON.stringify({ format: 'stick-abuse-preset-library', version: 1, cards: cards.map(validateCard) }, null, 2)
}
export function profileFields(bytes: ArrayLike<number>, model: string): Record<string, string> {
  const p = parseProfile(Uint8Array.from(bytes), model), fields: Record<string, string> = {}
  for (const [index, packet] of p.sticks.entries()) {
    const name = index ? 'Right stick' : 'Left stick', range = stick.deadzone(packet)
    fields[`${name} input range`] = `${range.begin / 10}% – ${range.end / 10}%`
    fields[`${name} output range`] = `${range.beginAnti / 10}% – ${range.endAnti / 10}%`
    fields[`${name} processing`] = stick.enabled(packet) ? stick.squareGate(packet) ? 'Square' : 'Round' : 'Legacy bypass request'
    fields[`${name} curve`] = stick.curve(packet).map(point => `${point.x}/${point.y}`).join(' · ')
  }
  p.triggers.forEach((packet, index) => { const range = trigger.deadzone(packet); fields[`${index ? 'Right' : 'Left'} trigger range`] = `${range.begin / 10}% – ${range.end / 10}%`; fields[`${index ? 'Right' : 'Left'} trigger output`] = `${range.beginAnti / 10}% – ${range.endAnti / 10}%` })
  fields['Polling gear'] = String(fun.extend.reportRateGear(p.funData))
  fields['Stick resolution'] = describeRawResolution(fun.extend.stickResolution(p.funData)).label
  p.buttons.forEach((packet, i) => { fields[`Button ${i + 1} outputs`] = button.mapValues(packet).join(' + ') })
  p.functionKeys.forEach((packet, i) => { fields[`Extra button ${i + 1} macro`] = macro.macroEnabled(packet) ? 'Enabled' : 'Disabled' })
  return fields
}
export function profileChanges(before: ArrayLike<number>, after: ArrayLike<number>, model: string): Array<{ field: string; before: string; after: string }> {
  const left = profileFields(before, model), right = profileFields(after, model)
  return Object.keys(left).filter(key => left[key] !== right[key]).map(field => ({ field, before: left[field], after: right[field] }))
}
export function changedBytes(before: ArrayLike<number>, after: ArrayLike<number>): number { return Array.from(after).filter((value, index) => value !== before[index]).length }
export function cardSvg(card: ProfileCard): string {
  const escape = (s: string): string => s.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!)
  const fields = profileFields(card.bytes, card.model), title = MODELS.find(model => model.id === card.model)?.marketingName ?? card.model
  const rows = ['Left stick input range', 'Right stick input range', 'Left stick processing', 'Right stick processing', 'Left trigger range', 'Right trigger range']
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="540" viewBox="0 0 900 540"><rect width="900" height="540" rx="24" fill="#101114"/><rect x="24" y="24" width="852" height="492" rx="16" fill="#181a1f" stroke="#30343d"/><g font-family="Segoe UI,Arial,sans-serif"><text x="54" y="68" fill="#a6b5ff" font-size="16">STICK ABUSE · PROFILE CARD</text><text x="54" y="124" fill="#edeef2" font-size="32">${escape(card.name.slice(0, 42))}</text><text x="54" y="158" fill="#a0a6b3" font-size="18">${escape(title)}</text><text x="54" y="202" fill="#a0a6b3" font-size="16">${escape(card.description.slice(0, 85))}</text>${rows.map((key, index) => `<text x="54" y="${252 + index * 32}" fill="#a0a6b3" font-size="16">${key}</text><text x="500" y="${252 + index * 32}" fill="#edeef2" font-size="16">${escape(fields[key])}</text>`).join('')}<text x="54" y="488" fill="#a6b5ff" font-size="15">stick.adderall.pro · Import the accompanying JSON to load this profile</text></g></svg>`
}
export function applyQuickTuning(bytes: Uint8Array, model: string, ranges: Array<{ begin: number; end: number }>, linear: boolean): Uint8Array {
  if (ranges.length !== 2 || ranges.some(range => !Number.isInteger(range.begin) || !Number.isInteger(range.end) || range.begin < 0 || range.end > 1000 || range.begin >= range.end)) throw Error('Choose valid input ranges for both sticks.')
  const profile = parseProfile(bytes.slice(), model)
  profile.sticks.forEach((packet, index) => { stick.setDeadzone(packet, { ...stick.deadzone(packet), ...ranges[index] }); if (linear) { stick.setCurve(packet, LINEAR_CURVE.map(point => ({ ...point }))); stick.markCurveIdentity(packet) } })
  return serializeProfile(profile)
}
export class TuningSamples {
  count = 0
  centers = [0, 0]
  sectors = [Array(8).fill(0) as number[], Array(8).fill(0) as number[]]
  reset(sweep: boolean): void {
    if (sweep) this.sectors = [Array(8).fill(0), Array(8).fill(0)]
    else { this.count = 0; this.centers = [0, 0]; this.sectors = [Array(8).fill(0), Array(8).fill(0)] }
  }
  add(axes: number[], sweep: boolean): boolean {
    if (axes.length !== 4 || axes.some(value => !Number.isFinite(value) || Math.abs(value) > 1.5)) return false
    this.count++
    for (let side = 0; side < 2; side++) {
      const x = axes[side * 2], y = axes[side * 2 + 1], radius = Math.hypot(x, y)
      if (!sweep) this.centers[side] = Math.max(this.centers[side], radius)
      else if (radius >= .5) { const sector = Math.floor((Math.atan2(y, x) + Math.PI) / (2 * Math.PI) * 8) % 8; this.sectors[side][sector] = Math.max(this.sectors[side][sector], radius) }
    }
    return true
  }
  suggestions(): Array<{ begin: number; end: number }> {
    if (!this.count) throw Error('No fresh controller samples were captured.')
    return this.centers.map((center, side) => ({ begin: Math.min(200, Math.ceil(center * 1000) + 5), end: this.sectors[side].every(radius => radius > 0) ? Math.max(600, Math.min(1000, Math.floor(Math.min(...this.sectors[side]) * 1000))) : 1000 }))
  }
}
