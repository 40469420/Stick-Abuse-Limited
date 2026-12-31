import { useRef, useState } from 'react'
import { initialSnapshot, ProfileHistory, sameBytes, type Point, type StudioSnapshot, type CurveData, restoreCurves } from '@shared/profile-studio'

type Entry = { model:string; history:ProfileHistory; saved:Uint8Array; baseline:StudioSnapshot; key:string; slot:number }
type Override = { points:Point[]; smooth:boolean; side?:number }
type Draft = { key:string; at:number; snapshot:StudioSnapshot }
const session = Math.random().toString(36).slice(2)
const prefix = 'sal.draft.v1.'
const curves = 'sticklab.curves.v2.'

export function useProfileHistory(editor:{side:number}) {
  const [,revise]=useState(0)
  const all=useRef(new Map<string,Entry>())
  const active=useRef<Entry|null>(null)
  const recovery=useRef<Draft|null>(null)
  const storageError=useRef(false)
  const gesture=useRef<object|null>(null)
  const refresh=()=>revise(n=>n+1)

  function readDraft(entry:Entry) {
    recovery.current=null
    try {
      const keys=[prefix+entry.key]
      // WebHID paths are allocated per page. Never silently bind yesterday's webhid-1 to today's.
      if(entry.key.startsWith('web:')) for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i)
        if(key?.startsWith(prefix+'web:') && !key.startsWith(prefix+'web:'+session+':')
          && key.endsWith(':'+entry.model+':'+entry.slot)) keys.push(key)
      }
      for(const key of keys){
        const value=localStorage.getItem(key)
        if(!value) continue
        const draft=JSON.parse(value)
        if(!Array.isArray(draft.saved) || !sameBytes(draft.saved,entry.saved) ||
          !Array.isArray(draft.bytes) || draft.bytes.length!==entry.saved.length ||
          !draft.bytes.every((v:number)=>Number.isInteger(v)&&v>=0&&v<=255) || !Number.isFinite(draft.at)) continue
        const snapshot=initialSnapshot(Uint8Array.from(draft.bytes),entry.model)
        restoreCurves(snapshot,draft)
        recovery.current={key,at:draft.at,snapshot}
        break
      }
    } catch { storageError.current=true }
  }
  function persist(entry:Entry,snapshot:StudioSnapshot){
    try {
      if(sameBytes(entry.saved,snapshot.bytes)){
        entry.baseline=snapshot
        localStorage.setItem(curves+entry.key,JSON.stringify({designs:snapshot.designs,smoothing:snapshot.smoothing}))
        localStorage.removeItem(prefix+entry.key)
      } else {
        localStorage.setItem(prefix+entry.key,JSON.stringify({at:Date.now(),saved:Array.from(entry.saved),
          bytes:snapshot.bytes,designs:snapshot.designs,smoothing:snapshot.smoothing}))
      }
      storageError.current=false
    } catch { storageError.current=true }
  }
  function loaded(bytes:Uint8Array,model:string,device:string,slot:number){
    gesture.current=null
    const id=device.startsWith('webhid-')?'web:'+session+':'+device:device
    const key=id+':'+model+':'+slot
    const snapshot=initialSnapshot(bytes,model)
    try { restoreCurves(snapshot,JSON.parse(localStorage.getItem(curves+key)??'null')) }
    catch { storageError.current=true }
    let entry=all.current.get(key)
    if(!entry){
      entry={model,key,slot,history:new ProfileHistory(snapshot),saved:bytes.slice(),baseline:snapshot}
      all.current.set(key,entry)
    } else {
      if(!sameBytes(entry.history.current.bytes,bytes)) entry.history.record(snapshot,'Read controller profile')
      entry.saved=bytes.slice()
      entry.baseline=snapshot
    }
    active.current=entry
    readDraft(entry)
    refresh()
  }
  function record(bytes:Uint8Array,label:string,override?:Override,source?:CurveData){
    const entry=active.current
    if(!entry) return
    const snapshot=initialSnapshot(bytes,entry.model)
    const prior=entry.history.current
    const designs=source?.designs?.slice() ?? prior.designs
    const smoothing=source?.smoothing?.slice() ?? prior.smoothing ?? [false,false]
    if(override){
      const side=override.side??editor.side
      designs[side]=override.points
      smoothing[side]=override.smooth
    }
    restoreCurves(snapshot,{designs,smoothing})
    if(entry.history.record(snapshot,label,gesture.current)){
      persist(entry,snapshot)
      refresh()
    }
  }
  function saved(bytes:Uint8Array){
    const entry=active.current
    if(!entry) return
    gesture.current=null
    entry.saved=bytes.slice()
    entry.baseline=initialSnapshot(bytes,entry.model)
    const current=entry.history.current
    restoreCurves(entry.baseline,current)
    persist(entry,current)
    refresh()
  }
  function dirty(bytes:ArrayLike<number>){return !active.current || !sameBytes(bytes,active.current.saved)}
  function move(index:number,direction:'undo'|'redo'|'jump'){
    const entry=active.current
    if(!entry) return null
    gesture.current=null
    const snapshot=entry.history.move(index,direction)
    persist(entry,snapshot)
    refresh()
    return snapshot
  }
  function dismiss(){
    if(recovery.current) try { localStorage.removeItem(recovery.current.key) } catch { storageError.current=true }
    recovery.current=null
    refresh()
  }
  function reset(){
    active.current=null
    recovery.current=null
    gesture.current=null
    refresh()
  }
  return {active,loaded,record,saved,dirty,move,gesture,recovery,dismiss,storageError,reset}
}
