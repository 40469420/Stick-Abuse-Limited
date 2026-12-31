import { useState } from 'react'
import { settingsDiff, revertSetting } from '@shared/profile-diff'
import type { ProfileHistory } from '@shared/profile-studio'

export function HistoryDetails({history,index,model}:{history:ProfileHistory;index:number;model:string}) {
  const point=history.points[index]
  if(point.parent===null) return null
  const changes=settingsDiff(history.points[point.parent].snapshot.bytes,point.snapshot.bytes,model)
  if(!changes.length) return <small>Curve design only · stored values unchanged</small>
  return <span className="change-summary">{changes.map(change=>
    <small key={change.start}>{change.field} · {change.before} → {change.after}</small>)}</span>
}

export function PendingSettings({saved,bytes,model,disabled,apply,discard}:{
  saved:Uint8Array; bytes:Uint8Array; model:string; disabled:boolean
  apply:(next:Uint8Array,label:string)=>void; discard:()=>void
}) {
  const [open,setOpen]=useState(false)
  const [error,setError]=useState('')
  const changes=settingsDiff(saved,bytes,model)
  return <div className="pending-settings" onKeyDown={event=>{if(event.key==='Escape') setOpen(false)}}>
    <button className="btn sm ghost" aria-expanded={open} onClick={()=>setOpen(!open)}>
      {changes.length} pending {changes.length===1?'change':'changes'} {open?'▴':'▾'}
    </button>
    {open && <section className="card pending-review" aria-label="Pending settings">
      <div className="row spread"><strong>Controller → Draft</strong><button className="btn sm ghost" onClick={()=>setOpen(false)}>Close</button></div>
      <p className="hint">Revert a setting to its last read or verified value. Linked settings revert together.</p>
      {error && <p role="alert" className="note warn">{error}</p>}
      {changes.map(change=><div className="pending-item" key={change.start}>
        <div><strong>{change.field}</strong><small>{change.before} → {change.after}</small></div>
        <button className="btn sm ghost" disabled={disabled} onClick={()=>{
          try {setError(''); apply(revertSetting(saved,bytes,model,change),'Revert '+change.field)}
          catch(e){setError((e as Error).message)}
        }}>Revert</button>
      </div>)}
      <button className="btn sm ghost" disabled={disabled} onClick={discard}>Discard all changes</button>
    </section>}
  </div>
}
