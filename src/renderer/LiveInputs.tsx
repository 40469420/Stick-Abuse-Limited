import {useEffect,useState} from 'react'
import {axes,estimate,LiveSession,magnitude,sectors,staleMs,type XY} from '@shared/live-analysis'
import {stick,type Profile,type Packet} from '@shared/profile'
import {api,type LiveSample} from './api'

const percent=(n:number)=> (n*100).toFixed(1)+'%'
const colors=['#64e6c3','var(--accent)','#f7bb69']
const xy=(p:XY)=> (120+p.x*100).toFixed(2)+','+(120+p.y*100).toFixed(2)
const position=(p:XY|null)=>p?p.x.toFixed(3)+' / '+p.y.toFixed(3):'—'
const names=['Original','Reported','Estimated']
function StickView({session,packet,side,trails,showEstimate}:{session:LiveSession;packet:Packet;side:number;trails:boolean;showEstimate:boolean}){
  const {frames,original}=session,last=frames.at(-1)
  const raw=original&&last?axes(last,side,true):null
  const output=last?axes(last,side,false):null
  const predicted=showEstimate&&raw?estimate(raw,packet):null
  const points=[raw,output,predicted]
  const range=stick.deadzone(packet)
  const zones=stick.enabled(packet)&&stick.deadEnabled(packet)
  const sweep=session.sweeps[side],result=sweep.result,rest=session.rests[side]
  const paths=[true,false].map(o=>trails&&(!o||original)?frames.map(f=>axes(f,side,o)).map(p=>p?xy(p):'').join(' '):'')
  const trigger=last?(side?last.rt:last.lt)/255:null
  const travel=last?frames.map(f=>(300-(last.timestamp-f.timestamp)*.12)+','+(39-(side?f.rt:f.lt)*36/255)).join(' '):''
  return <article className="card input-scope">
    <div className="tune-section"><h3>{side?'Right':'Left'} stick</h3><span>{zones?'Deadzone '+percent(range.begin/1000):'Deadzone off'}</span></div>
    <svg viewBox="0 0 240 240" className="scope-grid" role="img" aria-label="Stick positions and measured outer range" fill="none">
      <rect x="20" y="20" width="200" height="200" rx="3" stroke="var(--line)"/>
      {[25,50,75,100].map(r=><circle key={r} cx="120" cy="120" r={r} stroke={r===100?'var(--text-3)':'var(--line-2)'}/>)}
      <path d="M20 20L220 220M20 220L220 20M120 12V228M12 120H228" stroke="var(--line-2)" strokeDasharray="3 3"/>
      {zones&&<>
        <circle cx="120" cy="120" r={Math.min(100,range.begin/10)} stroke="#f7bb69" fill="#f7bb6926"/>
        {range.end<1000&&<circle cx="120" cy="120" r={range.end/10} stroke="#f7bb69" strokeDasharray="4 3"/>}
      </>}
      {sweep.radii.map((r,i)=>{
        const angle=(i+.5)*2*Math.PI/sectors-Math.PI
        return r>0?<circle key={i} cx={120+100*r*Math.cos(angle)} cy={120+100*r*Math.sin(angle)} r="2.4" fill={colors[original?0:1]}/>:null
      })}
      {paths.map((line,i)=>line&&<polyline key={i} points={line} stroke={colors[i]} strokeWidth="1.6" opacity=".54" strokeLinejoin="round"/>)}
      {points.map((p,i)=>p&&<circle key={i} cx={120+100*p.x} cy={120+100*p.y} r={[9,4,6.5][i]} stroke={colors[i]} strokeWidth="1.8" fill={i===1?colors[i]:'none'} strokeDasharray={i===2?'3 2':undefined}/>)}
    </svg>
    {points.map((p,i)=>i===0&&!original||i===2&&(!showEstimate||!original)?null:
      <div className="scope-row" key={i}><span style={{color:colors[i]}}>{names[i]}</span><code>{position(p)}</code><b>{p?percent(magnitude(p)):'—'}</b></div>)}
    {showEstimate&&raw&&!predicted&&<small className="hint">Estimate unavailable for this processing mode or curve.</small>}
    <div className="tune-section scope-trigger"><strong>{side?'RT':'LT'} · Reported travel</strong><span>{trigger===null?'—':percent(trigger)}</span></div>
    <div className="travel-track"><div style={{width:percent(trigger??0)}}/></div>
    <svg className="scope-travel" viewBox="0 0 300 42" preserveAspectRatio="none" role="img" aria-label="Trigger output over the last 2.5 seconds">
      <path d="M0 21H300" stroke="var(--line-2)" strokeDasharray="3 4"/>
      <polyline points={travel} stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none"/>
    </svg>
    <div className="scope-results">
      <span>Rest drift · mean / peak</span><strong>{session.mode==='rest'?'Sampling…':rest.result?percent(rest.result.mean)+' / '+percent(rest.result.peak):'—'}</strong>
      <span>Rotation coverage</span><strong>{sweep.covered} / {sectors}</strong>
      <span>Circularity error</span><strong>{result?percent(result.error):'—'}</strong>
      <span>Outer reach · min / max</span><strong>{result?percent(result.min)+' / '+percent(result.max):'—'}</strong>
    </div>
  </article>
}

export function LiveInputs({profile,original,running,slot}:{profile:Profile;original:boolean;running?:number;slot:number}){
  const [session]=useState(()=>new LiveSession(original))
  const [trails,setTrails]=useState(true),[estimateOn,setEstimate]=useState(true)
  const [,refresh]=useState(0)
  useEffect(()=>{
    let pending=false
    const clear=()=>{session.clear();refresh(n=>n+1)}
    const off=api().on('input:sample',value=>{
      if(!document.hidden){session.push(value as LiveSample,Date.now());pending=true}
    })
    const timer=setInterval(()=>{
      const last=session.frames.at(-1)
      if(last&&Date.now()-last.timestamp>staleMs)clear()
      else if(pending){pending=false;refresh(n=>n+1)}
    },40)
    document.addEventListener('visibilitychange',clear)
    return ()=>{off();clearInterval(timer);document.removeEventListener('visibilitychange',clear)}
  },[session])
  const last=session.frames.at(-1)
  const ready=!!last&&(!original||!!last.centerRaw)
  const busy=session.mode!=='idle'
  return <section id="setting-live" className="live-workspace">
    <div className="card scope-controls">
      <div className="tune-section"><h3>Input monitor</h3><span>{last?'Receiving reports':'Waiting for reports'} · {original?'Original-axis tests':'Output-only tests'}</span></div>
      <div className="row wrap">
        <button className="btn primary sm" disabled={!ready||busy} onClick={()=>{session.start('rest',Date.now());refresh(n=>n+1)}}>Test drift · 5 s</button>
        <button className="btn ghost sm" disabled={!ready||busy} onClick={()=>{session.start('sweep',Date.now());refresh(n=>n+1)}}>Test circularity</button>
        {busy&&<button className="btn ghost sm" onClick={()=>{session.clear();session.message='Capture cancelled.';refresh(n=>n+1)}}>Cancel</button>}
        <button className="btn ghost sm" onClick={()=>{Object.assign(session,new LiveSession(original));refresh(n=>n+1)}}>Clear</button>
        <label><input type="checkbox" checked={trails} onChange={e=>setTrails(e.target.checked)}/>Trails</label>
        {original&&<label><input type="checkbox" checked={estimateOn} onChange={e=>setEstimate(e.target.checked)}/>Staged estimate</label>}
      </div>
      <span className="hint" role="status">{session.mode==='rest'?'Leave both sticks untouched · '+Math.max(0,Math.ceil((session.startTime+5000-Date.now())/1000))+' s remaining':session.mode==='sweep'?'Slowly rotate both sticks against the outer rim. Fill all 36 directions on each side.':session.message||(!ready&&last?'Waiting for original stick axes.':'Release both sticks before testing drift. For circularity, rotate each stick fully around its rim.')}</span>
      {running!==slot&&<span className="hint">Reports reflect the active controller profile. Staged settings belong to the slot being edited.</span>}
    </div>
    <div className="overview-pair">{profile.sticks.map((packet,side)=><StickView key={side} packet={packet} side={side} session={session} trails={trails} showEstimate={estimateOn}/>)}</div>
    <div className="hint scope-info">Trails and trigger plots cover 2.5 seconds of sampled reports. The shaded center and dashed outer ring show staged input limits. {original?'Original axes come from the controller sensor report. The estimated point applies radial input and output ranges, then the five-point curve. It excludes calibration, filtering and firmware-specific processing.':'Only reported output is available. Controller processing can mask drift.'} Circularity error averages the absolute distance of each sector’s farthest sample from 100% radius. Square gates can exceed 100%.</div>
  </section>
}
