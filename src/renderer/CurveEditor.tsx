import { useEffect, useMemo, useRef, useState } from 'react'
import { addDesignPoint } from '@shared/sticklab'
import { fit, move, nativeGrid, preview, validPoints } from '@shared/curve-editor'
import type { Point } from '@shared/profile-studio'
import { stick, type Packet } from '@shared/profile'
import { usePreviewSample } from './TuningPreviews'

interface Props {
  design: Point[]
  smooth: boolean
  packet: Packet
  saved?: Packet
  side: number
  raw: boolean
  disabled: boolean
  commit: (points: Point[], smooth: boolean) => void
  copy: () => void
  reload: () => void
  presets: Record<string, { label: string; hint: string; pts: readonly Point[] }>
}

function Exact({value, label, disabled, change}: {
  value: number; label: string; disabled: boolean; change: (v: number) => void
}) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  return <label>{label}<input className="input" type="number" min={0} max={255}
    disabled={disabled} value={text} onChange={e => setText(e.target.value)}
    onKeyDown={e => {
      if (e.key === 'Enter') e.currentTarget.blur()
      if (e.key === 'Escape') { e.stopPropagation(); setText(String(value)) }
    }}
    onBlur={() => {
      setText(String(value))
      if (text.trim() && Number.isFinite(+text) && +text !== value) change(+text)
    }}/></label>
}

function LiveInput({side}: {side: number}) {
  const raw = usePreviewSample()?.centerRaw
  if (!raw) return null
  const radius = Math.min(1, Math.hypot(side ? raw.rx : raw.lx, side ? raw.ry : raw.ly))
  return <div className="curve-live" style={{left: radius * 100 + '%'}} title="Original stick travel">
    <span style={radius > .6 ? {right: 2} : {left: 2}}>Input {Math.round(radius * 255)}</span>
  </div>
}

const ticks = [0, 64, 128, 191, 255]
const coords = (points: Point[]) => points.map(p => p.x + ',' + (255 - p.y)).join(' ')
const equal = (a: readonly Point[], b: readonly Point[]) => a.length === b.length && a.every((p,i)=>p.x===b[i].x && p.y===b[i].y)
function transformed(packet: Packet) {
  const m = stick.linearModule(packet)
  return !m.en || m.type !== 0 || m.rate !== 100
}

export function CurveEditor({ design, smooth, packet, saved, side, raw, disabled, commit, copy, reload, presets }: Props) {
  const [expanded, expand] = useState(false)
  const [free, setFree] = useState(!nativeGrid(design) || smooth)
  const [selected, select] = useState(2)
  const [draft, setDraft] = useState<Point[] | null>(null)
  const graph = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; index: number; x: number; y: number; next: Point[] } | null>(null)
  const staged = stick.curve(packet)
  const original = saved && stick.curve(saved)
  const usable = validPoints(design) && validPoints(staged)
  const fixed = !free && nativeGrid(design) && !smooth
  const points = draft ?? design
  const index = Math.min(selected, points.length - 1)
  const current = points[index]
  const signature = JSON.stringify([design, staged, smooth, disabled])
  useEffect(() => { drag.current = null; setDraft(null) }, [signature])
  const chart = useMemo(() => {
    if (!usable) return null
    const output = draft ? fit(draft, smooth) : staged
    return { ...preview(points, smooth, output), output }
  }, [signature, draft])
  const canAdd = points.length < 10 && points.some((p,i) => i && p.x - points[i-1].x > 1)
  function update(next: Point[], spline = smooth) {
    if (!disabled && validPoints(next) && (!equal(next, design) || spline !== smooth)) commit(next, spline)
  }
  const activePreset = smooth ? undefined : Object.keys(presets).find(id=>equal(points,presets[id].pts))
  function choosePreset(id:string) {
    if (!presets[id] || disabled) return
    const next = presets[id].pts.map(p=>({...p}))
    cancel()
    setFree(!nativeGrid(next))
    select(0)
    update(next,false)
  }
  function locate(e: React.PointerEvent | React.MouseEvent) {
    const r = graph.current!.getBoundingClientRect()
    return { x: (e.clientX-r.left)*255/r.width, y: (r.bottom-e.clientY)*255/r.height }
  }
  function remove(i: number) {
    if (fixed || points.length <= 2) return
    update(points.filter((_, j) => i !== j))
    select(Math.max(0, i-1))
  }
  function insert(p: Point) {
    if (fixed || !canAdd || points.some(v => v.x === p.x)) return
    const next = [...points,p].sort((a,b) => a.x-b.x)
    select(next.indexOf(p)); update(next)
  }
  function cancel() { drag.current = null; setDraft(null) }
  return <fieldset disabled={disabled} className={'curve-panel card' + (expanded ? ' curve-large' : '')} id="setting-curve"
    onKeyDown={e => { if (e.key === 'Escape') { cancel(); expand(false) } }}>
    <div className="row spread wrap"><h3>{side ? 'Right' : 'Left'} stick response</h3>
    <div className="row wrap curve-presets" role="group" aria-label="Curve presets">
      <span className="label">Presets</span>
      <button type="button" aria-pressed={activePreset==='machixo'} className={'btn sm machixo-preset '+(activePreset==='machixo'?'primary':'ghost')}
        title={presets.machixo.hint} onClick={()=>choosePreset('machixo')}>
        <svg width="24" height="20" viewBox="0 0 26 22" aria-hidden="true"><path d="M2 20 22 6 24 1" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="22" cy="6" r="2" fill="currentColor"/></svg>
        Machixo
      </button>
      <select aria-label="Other curve presets" className="input" value={activePreset && activePreset!=='machixo'?activePreset:''} onChange={e=>choosePreset(e.target.value)}>
        <option value="" disabled>Other presets</option>
        {Object.entries(presets).filter(([id])=>id!=='machixo').map(([id,c])=><option key={id} value={id} title={c.hint}>{c.label}</option>)}
      </select>
    </div>
      <button className="btn sm ghost" onClick={() => expand(!expanded)}>{expanded ? 'Collapse' : 'Expand'}</button>
    </div>
    {!stick.enabled(packet) && <div className="note warn">Bypass requested. Firmware can retain the last active curve. Re-enable processing to apply curve edits.</div>}
    {(transformed(packet) || (saved && transformed(saved))) && <div className="note warn">The profile includes additional response settings. Lines show stored points only. Editing the curve resets its transform to neutral.</div>}
    <div className="curve-layout">
    <div className="curve-plot-area">
    {!chart ? <div className="note warn">These inputs are out of order or overlap. Reload or choose a preset to replace them.</div> : <>
      <div className="curve-key">
        <span>Design</span><span>{draft ? 'Proposed' : 'Staged'} · 5 points</span>
        {original && <span>Last read{equal(original,chart.output) ? ' · same points' : ''}</span>}
      </div>
      <div className="curve-graph" ref={graph}
        onContextMenu={e => {
          e.preventDefault()
          if (disabled || drag.current) return
          const p = locate(e)
          insert({x:Math.round(p.x),y:Math.round(p.y)})
        }}
        onPointerMove={e => {
          const d = drag.current
          if (!d || d.id !== e.pointerId || disabled) return
          const p = locate(e)
          d.next = move(design,d.index,{x:p.x-d.x,y:p.y-d.y},fixed)
          setDraft(d.next)
        }}
        onPointerUp={e => {
          const d = drag.current
          if (d && d.id === e.pointerId) { cancel(); update(d.next) }
        }}
        onLostPointerCapture={cancel} onPointerCancel={cancel}>
        {ticks.map(n => <div key={n}>
          <span className="cx" style={{left:n/2.55+'%'}}>{n}</span>
          <span className="cy" style={{bottom:n/2.55+'%'}}>{n}</span>
        </div>)}
        <svg width="100%" height="100%" viewBox="0 0 255 255" preserveAspectRatio="none" fill="none" aria-label="Input versus output">
          {ticks.map(n => <path key={n} d={'M'+n+' 0V255 M0 '+(255-n)+'H255'} stroke="var(--line-2)"/>)}
          <path d="M0 255L255 0" stroke="var(--text-3)" strokeDasharray="2 5"/>
          {original && <polyline points={coords(original)} stroke="var(--good)" strokeWidth="5" opacity=".6"/>}
          <polyline points={coords(chart.line)} stroke="var(--accent)" strokeWidth="3"/>
          <polyline points={coords(chart.output)} stroke="var(--warn)" strokeWidth="2" strokeDasharray="7 5"/>
        </svg>
        {raw && <LiveInput side={side}/>}
        {points.map((p,i) => <button key={i} className="curve-node" aria-label={'Point '+(i+1)+', input '+p.x+', output '+p.y}
          aria-pressed={i===index} style={{left:p.x/2.55+'%',bottom:p.y/2.55+'%',zIndex:i===index?2:1}}
          onFocus={() => select(i)}
          onContextMenu={e => { e.preventDefault(); e.stopPropagation(); remove(i) }}
          onPointerDown={e => {
            if (e.button || drag.current || disabled) return
            e.currentTarget.focus({preventScroll:true}); select(i)
            const pos = locate(e)
            drag.current = {id:e.pointerId,index:i,x:pos.x-p.x,y:pos.y-p.y,next:points}
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onKeyDown={e => {
            if (e.key === 'Delete') { remove(i); return }
            if (!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)) return
            e.preventDefault(); e.stopPropagation()
            const step = e.shiftKey ? 10 : 1
            update(move(points,i,{x:p.x+step*(+('ArrowRight'===e.key)-+('ArrowLeft'===e.key)),
              y:p.y+step*(+('ArrowUp'===e.key)-+('ArrowDown'===e.key))},fixed))
          }}/>)}
      </div>
      <div className="row spread wrap"><small>Input → &nbsp; Output ↑</small>
        <strong style={{color:chart.error>.5?'var(--warn)':'var(--good)'}}>
          {chart.error < .001 ? 'Exact match' : 'Max gap '+chart.error.toFixed(1)+' / 255 at input '+chart.at}
        </strong>
      </div>
      <div className="mono curve-values">{chart.output.map(p=>p.x+' → '+p.y).join('   ·   ')}</div>
    </>}
    </div>
    <div className="curve-inspector">
    <div className="row wrap">
      <button className={'btn sm '+(fixed?'primary':'ghost')} disabled={!usable}
        onClick={() => { update(staged,false); setFree(false); select(2) }}>Native · 5 points</button>
      <button className={'btn sm '+(!fixed?'primary':'ghost')} onClick={() => setFree(true)}>Freeform</button>
      {!fixed && <label className="row"><input type="checkbox" checked={smooth} disabled={!usable}
        onChange={e => update(points,e.target.checked)}/>Smooth spline</label>}
    </div>
    <small className="hint">{fixed ? 'Fixed inputs · adjust output directly.' : 'Native mode replaces the design with five points.'}</small>
    {chart && <>
      <div className="row wrap curve-fields">
        <select className="input" aria-label="Selected point" value={index} onChange={e=>select(+e.target.value)}>
          {points.map((p,i)=><option key={i} value={i}>Point {i+1} · {p.x}, {p.y}</option>)}
        </select>
        <Exact key={'x'+index} label="X" value={current.x} disabled={fixed} change={x=>update(move(points,index,{...current,x},fixed))}/>
        <Exact key={'y'+index} label="Y" value={current.y} disabled={false} change={y=>update(move(points,index,{...current,y},fixed))}/>
        {!fixed && <>
          <button className="btn sm ghost" disabled={!canAdd} onClick={()=>{
            const next=addDesignPoint(points)
            select(next.findIndex(p=>!points.some(q=>q.x===p.x))); update(next)
          }}>+ Point</button>
          <button className="btn sm ghost" disabled={points.length<=2} onClick={()=>remove(index)}>Remove</button>
        </>}
      </div>
    {activePreset==='machixo' && <div className="machixo-details">
      <span className="hint">Input → output (%)</span>
      {points.map((p,i)=><button key={i} type="button" aria-pressed={index===i} title={'Select point '+(i+1)} onClick={()=>select(i)}>{Math.round(p.x*100/255)} → {Math.round(p.y*100/255)}</button>)}
      <small>Seven design points. The controller stores five, so the 92% bend is approximate.</small>
    </div>}
      <details className="curve-tips"><summary>Editing tips</summary>
      <small className="hint">Drag or use arrow keys · Shift steps by 10.{!fixed && ' Right-click the grid to add or a point to remove.'} Lines estimate point interpolation, not measured output.</small>
      </details>
    </>}
    <div className="row wrap">
      <button className="btn sm ghost" onClick={reload}>Reload from pad</button>
      <button className="btn sm ghost" disabled={!usable} onClick={copy}>Copy to {side?'left':'right'} stick</button>

    </div>
    </div>
    </div>
  </fieldset>
}
