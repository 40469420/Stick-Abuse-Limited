import { HistoryDetails } from './PendingSettings'
import { useEffect, useRef, useState } from 'react'
import { parseProfile, stick } from '@shared/profile'
import { applyQuickTuning, changedBytes, profileChanges, profileFields, TuningSamples, type CurveData, type ProfileHistory } from '@shared/profile-studio'
import type { LiveSample } from './api'

export type StudioTool = 'history' | 'compare' | 'wizard' | 'presets'
type Props = { tool: StudioTool; close: () => void; bytes: Uint8Array | null; baseline: Uint8Array | null; model: string; history: ProfileHistory | null; locked: boolean; live: LiveSample | null; restore: (index: number, direction?: 'undo' | 'redo' | 'jump') => Promise<void>; apply: (bytes: Uint8Array, label: string, curves?: CurveData) => void }
export { profileLink, cardFromHash } from './profile-sharing'
import { PresetLibrary } from './PresetLibrary'

export function ProfileStudio(props: Props): JSX.Element {
  return <section className="card profile-studio" aria-label="Profile tools"><div className="row spread wrap"><h3>{({ history: 'Change history', compare: 'Before / after', wizard: 'Quick tuning wizard', presets: 'Your presets & profile cards' })[props.tool]}</h3><button className="btn ghost sm" onClick={props.close}>Close tools</button></div>
    {props.tool === 'presets' ? <PresetLibrary curves={props.history?.current} bytes={props.bytes} model={props.model} locked={props.locked} apply={props.apply} /> : !props.bytes ? <p className="hint">Connect a supported controller and load a profile to use this tool.</p> : props.tool === 'history' ? <HistoryPanel model={props.model} history={props.history} locked={props.locked} restore={props.restore} /> : props.tool === 'compare' ? <ProfileComparison bytes={props.bytes} baseline={props.baseline} history={props.history} model={props.model} locked={props.locked} apply={props.apply} /> : <TuningWizard bytes={props.bytes} model={props.model} live={props.live} locked={props.locked} apply={props.apply} />}
  </section>
}
function HistoryPanel({ model, history, locked, restore }: Pick<Props, 'model' | 'history' | 'locked' | 'restore'>): JSX.Element {
  return <div className="stack"><p className="hint">Select a point to stage its controller settings and curves. PC macros and calibration stay unchanged. The latest 250 points are kept per device and profile during this session.</p><div className="history-list">{history?.points.map((point, index) => <button key={index} className={`history-point${index === history.cursor ? ' selected' : ''}`} disabled={locked} aria-current={index === history.cursor ? 'step' : undefined} onClick={() => void restore(index)}><span className="history-number">{index + 1}</span><span><strong>{point.label}</strong><small>{new Date(point.at).toLocaleTimeString()}{point.parent !== null && point.parent !== index - 1 ? ` · continues from point ${point.parent + 1}` : ''}</small><HistoryDetails history={history} index={index} model={model}/></span><span>{index === history.cursor ? 'Current' : 'Restore'}</span></button>)}</div></div>
}
function CurveComparison({ before, after, label }: { before: Array<{ x: number; y: number }>; after: Array<{ x: number; y: number }>; label: string }): JSX.Element {
  const points = (curve: typeof before): string => curve.map(point => `${20 + point.x * 280 / 255},${180 - point.y * 160 / 255}`).join(' ')
  return <div><h4>{label}</h4><svg viewBox="0 0 320 205" role="img" aria-label={`${label} response before and after`}><path d="M20 20V180H300M20 180L300 20" stroke="var(--line)" fill="none"/><polyline points={points(before)} fill="none" stroke="var(--text-3)" strokeWidth="2" strokeDasharray="6 4"/><polyline points={points(after)} fill="none" stroke="var(--accent)" strokeWidth="3"/></svg></div>
}
function ProfileComparison({ bytes, baseline, history, model, locked, apply }: { bytes: Uint8Array; baseline: Uint8Array | null; history: ProfileHistory | null; model: string; locked: boolean; apply: Props['apply'] }): JSX.Element {
  const [reference, setReference] = useState('saved'), [all, setAll] = useState(false)
  const before = reference === 'saved' ? baseline : history?.points[Number(reference)] ? Uint8Array.from(history.points[Number(reference)].snapshot.bytes) : baseline
  if (!before) return <p>Load a profile to create the comparison baseline.</p>
  const changes = profileChanges(before, bytes, model), oldProfile = parseProfile(before.slice(), model), newProfile = parseProfile(bytes.slice(), model)
  const oldFields = profileFields(before, model), newFields = profileFields(bytes, model)
  const rows = all ? Object.keys(oldFields).map(field => ({ field, before: oldFields[field], after: newFields[field] })) : changes
  return <div className="stack"><label className="stack">Compare current staged settings with<select className="input" value={reference} onChange={event => setReference(event.target.value)}><option value="saved">Last read / verified controller settings</option>{history?.points.map((point, index) => <option key={index} value={index}>Point {index + 1}: {point.label}</option>)}</select></label><div className="row wrap"><label className="check-row"><input type="checkbox" checked={all} onChange={event => setAll(event.target.checked)} />Show unchanged settings too</label><button className="btn ghost" disabled={locked || !changedBytes(before, bytes)} onClick={() => apply(before.slice(), 'Restore comparison reference', reference==='saved'?undefined:history?.points[Number(reference)]?.snapshot)}>Stage reference profile</button><span className="hint">Reference restoration is undoable; Write to apply.</span></div><div className="comparison-curves">{[0, 1].map(side => <CurveComparison key={side} label={side ? 'Right stick' : 'Left stick'} before={stick.curve(oldProfile.sticks[side])} after={stick.curve(newProfile.sticks[side])} />)}</div><div className="preview-legend"><span>Dashed: before</span><span>Accent: current staged curve</span><span>Stored response curves, not measured physical output</span></div><p className="hint">{changedBytes(before, bytes)} profile bytes differ. Unlisted fields, including complete bindings, macro timing and reserved bytes, are still included in exact history snapshots and presets.</p>{rows.length ? <div className="bench-table-wrap"><table className="tbl"><thead><tr><th>Setting</th><th>Before</th><th>After</th></tr></thead><tbody>{rows.map(change => <tr key={change.field} className={change.before !== change.after ? 'comparison-changed' : undefined}><td>{change.field}</td><td>{change.before}</td><td>{change.after}</td></tr>)}</tbody></table></div> : <p className="hint">{changedBytes(before, bytes) ? 'Changes affect fields outside the summary above.' : 'Current profile matches this reference exactly.'}</p>}</div>
}

function TuningWizard({ bytes, model, live, locked, apply }: { bytes: Uint8Array; model: string; live: LiveSample | null; locked: boolean; apply: Props['apply'] }): JSX.Element {
  const [phase, setPhase] = useState<'intro' | 'rest' | 'sweep' | 'review'>('intro'), [capturing, setCapturing] = useState(false), [remaining, setRemaining] = useState(5), [error, setError] = useState(''), [linear, setLinear] = useState(false)
  const profile = parseProfile(bytes.slice(), model)
  const [ranges, setRanges] = useState(() => profile.sticks.map(packet => { const range = stick.deadzone(packet); return { begin: range.begin, end: range.end } }))
  const samples = useRef(new TuningSamples()), last = useRef(0), received = useRef(0), captureStarted = useRef(0)
  const rawAvailable = !!live?.centerRaw
  useEffect(() => {
    if (!capturing || !live?.live || !live.centerRaw || live.timestamp <= captureStarted.current || Date.now() - live.timestamp > 600 || live.timestamp === last.current) return
    if (samples.current.add([live.centerRaw.lx, live.centerRaw.ly, live.centerRaw.rx, live.centerRaw.ry], phase === 'sweep')) { last.current = live.timestamp; received.current++ }
  }, [live, capturing, phase])
  useEffect(() => {
    if (capturing && (locked || !live?.live || !live.centerRaw)) {
      setCapturing(false); setError('Capture interrupted. Reconnect the controller, then retry this step.')
    }
  }, [capturing, locked, live?.live, !!live?.centerRaw])
  useEffect(() => {
    if (!capturing) return
    const started = Date.now()
    const timer = setInterval(() => {
      const left = Math.max(0, 5 - Math.floor((Date.now() - started) / 1000)); setRemaining(left)
      if (!left) { clearInterval(timer); setCapturing(false); if (received.current < 10 || Date.now()-last.current>600) { setError('Not enough fresh original-axis samples. Reconnect and retry.'); return } if (phase === 'rest') { if (samples.current.centers.some(center => center > .2)) { setError('The sticks moved too far during the rest capture. Release both sticks and retry.'); return } setPhase('sweep') } else { setRanges(samples.current.suggestions()); setPhase('review') } }
    }, 100)
    return () => clearInterval(timer)
  }, [capturing, phase])
  function capture(): void { samples.current.reset(phase === 'sweep'); captureStarted.current = Date.now(); setError(''); received.current = 0; last.current = 0; setRemaining(5); setCapturing(true) }
  function review(): void { if (capturing) return; setPhase('review') }
  return <div className="stack"><p className="hint">This wizard stages two stick input ranges as one undoable change. It does not calibrate, change firmware, or write to the controller. Mappings, triggers and unrelated profile bytes are preserved.</p><ol className="wizard-progress"><li className={phase === 'intro' || phase === 'rest' ? 'selected' : ''}>Rest</li><li className={phase === 'sweep' ? 'selected' : ''}>Range</li><li className={phase === 'review' ? 'selected' : ''}>Review</li></ol>
    {phase === 'intro' && <><h4>Start with a resting controller</h4><p>Put the controller on a stable surface and release both sticks. We’ll sample the original axes for five seconds, then measure full rotations.</p>{!rawAvailable && <p className="note">Original-axis data is unavailable. Connect an identified G7 Pro 8K for measured suggestions, or review the ranges manually.</p>}<div className="row wrap"><button className="btn primary" disabled={locked || !rawAvailable} onClick={() => { samples.current = new TuningSamples(); setPhase('rest') }}>Begin guided tuning</button><button className="btn ghost" disabled={locked} onClick={review}>Set ranges manually</button></div></>}
    {phase === 'rest' && <><h4>Keep both sticks untouched</h4><p>Leave the sticks centered for the full capture.</p><button className="btn primary" disabled={locked || capturing || !rawAvailable} onClick={capture}>{capturing ? `Sampling rest · ${remaining}s` : 'Capture resting noise'}</button>{capturing && <button className="btn ghost" onClick={() => setCapturing(false)}>Cancel capture</button>}</>}
    {phase === 'sweep' && <><h4>Rotate both sticks fully</h4><p>Rotate both sticks around their outer edges several times. Cover every direction during the five-second capture.</p><button className="btn primary" disabled={locked || capturing || !rawAvailable} onClick={capture}>{capturing ? `Sampling range · ${remaining}s` : 'Capture full range'}</button>{capturing && <button className="btn ghost" onClick={() => setCapturing(false)}>Cancel capture</button>}<button className="btn ghost" disabled={capturing || locked} onClick={() => { setRanges(samples.current.suggestions()); setPhase('review') }}>Skip range capture</button></>}
    {phase === 'review' && <><h4>Review suggested input ranges</h4><p className="hint">Rest suggestions include a 0.5% margin and are capped at 20%. Full range is retained when a sweep does not cover all eight directions. These are starting points, not an optimal setting for every game.</p><div className="settings-grid">{ranges.map((range, side) => <div className="stack" key={side}><strong>{side ? 'Right stick' : 'Left stick'}</strong>{(['begin', 'end'] as const).map(key => <label key={key}>{key === 'begin' ? 'Inner deadzone %' : 'Full output at input %'}<input className="input" type="number" min={key === 'begin' ? 0 : 1} max={100} step={.1} value={range[key] / 10} disabled={locked} onChange={event => setRanges(ranges.map((old, index) => index === side ? { ...old, [key]: Math.round(Number(event.target.value) * 10) } : old))} /></label>)}<small className="hint">Sweep directions: {samples.current.sectors[side].filter(value => value > 0).length}/8</small></div>)}</div><label className="check-row"><input type="checkbox" checked={linear} disabled={locked} onChange={event => setLinear(event.target.checked)} /> Also use a linear response curve</label><div className="row wrap"><button className="btn primary" disabled={locked} onClick={() => { try { apply(applyQuickTuning(bytes, model, ranges, linear), 'Quick tuning wizard'); setError(''); setPhase('intro') } catch (e) { setError((e as Error).message) } }}>Stage these settings</button><button className="btn ghost" disabled={locked} onClick={() => { samples.current = new TuningSamples(); setPhase('intro') }}>Start over</button></div></>}
    {error && <p className="note bad" role="alert">{error}</p>}
  </div>
}
