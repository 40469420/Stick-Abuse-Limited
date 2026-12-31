import { interpolate, validPoints } from './curve-editor'
import { stick, type Packet } from './profile'
import { previewRange, signedAxis } from './ui-preview'

export type XY = {x:number;y:number}
export type Axes = {lx:number;ly:number;rx:number;ry:number}
export type Frame = Axes & {lt:number;rt:number;timestamp:number;live:boolean;centerRaw?:Axes}
export const sectors=36
export const staleMs=600
export const magnitude=(p:XY)=>Math.hypot(p.x,p.y)
export function axes(frame:Frame,side:number,original:boolean):XY|null {
  const source=original?frame.centerRaw:frame
  if(!source)return null
  const x=side?source.rx:source.lx,y=side?source.ry:source.ly
  if(!Number.isFinite(x)||!Number.isFinite(y))return null
  if(original)return Math.max(Math.abs(x),Math.abs(y))<=1?{x,y}:null
  return x>=0&&y>=0&&x<=255&&y<=255?{x:signedAxis(x),y:signedAxis(y)}:null
}

export function estimate(input:XY,packet:Packet):XY|null {
  const module=stick.linearModule(packet),points=stick.curve(packet)
  if(!stick.enabled(packet)||stick.squareGate(packet)||!module.en||module.type!==0||module.rate!==100||!validPoints(points))return null
  const radius=magnitude(input)
  if(!radius)return {x:0,y:0}
  const range=stick.deadzone(packet)
  if(stick.deadEnabled(packet) && (range.begin>=range.end||range.end>1000||range.beginAnti>range.endAnti||range.endAnti>1000))return null
  const value=stick.deadEnabled(packet)?previewRange(radius,range):Math.min(1,radius)
  const scale=value>0?interpolate(points,value*255)/255/radius:0
  return {x:input.x*scale,y:input.y*scale}
}

export class Sweep {
  radii=Array<number>(sectors).fill(0)
  add(point:XY){
    const radius=magnitude(point)
    if(!Number.isFinite(radius)||radius<.5)return
    const i=Math.floor((Math.atan2(point.y,point.x)/Math.PI+1)*sectors/2)%sectors
    this.radii[i]=Math.max(this.radii[i],radius)
  }
  get covered(){return this.radii.filter(Boolean).length}
  get result(){
    if(this.covered!==sectors)return null
    return {error:this.radii.reduce((sum,r)=>sum+Math.abs(1-r),0)/sectors,min:Math.min(...this.radii),max:Math.max(...this.radii)}
  }
}
export class Rest {
  count=0
  peak=0
  sum=0
  add(point:XY){
    const r=magnitude(point)
    this.peak=Math.max(this.peak,r)
    this.count++
    this.sum+=r
  }
  get result(){
    return this.count>=30&&this.peak<=.2?{mean:this.sum/this.count,peak:this.peak}:null
  }
}

export class LiveSession {
  frames:Frame[]=[]
  sweeps=[new Sweep(),new Sweep()]
  rests=[new Rest(),new Rest()]
  mode:'idle'|'rest'|'sweep'='idle'
  startTime=0
  message=''
  constructor(public original:boolean){}
  start(mode:'rest'|'sweep',now:number){
    this.mode=mode
    this.startTime=now
    this.message=''
    if(mode==='rest')this.rests=[new Rest(),new Rest()]
    else this.sweeps=[new Sweep(),new Sweep()]
  }
  clear(){
    this.frames=[]
    if(this.mode!=='idle'){
      this.message='Capture interrupted. Start again when reports resume.'
      if(this.mode==='rest')this.rests=[new Rest(),new Rest()]
      else this.sweeps=[new Sweep(),new Sweep()]
      this.mode='idle'
    }
  }
  push(frame:Frame,now:number){
    const last=this.frames.at(-1)?.timestamp
    if(!frame.live||!Number.isFinite(frame.timestamp)||frame.timestamp>now+100||now-frame.timestamp>staleMs||
      ![frame.lt,frame.rt].every(n=>Number.isFinite(n)&&n>=0&&n<=255)||!axes(frame,0,false)||!axes(frame,1,false)){
      this.clear();return
    }
    if(last!==undefined && frame.timestamp<=last)return
    if(last!==undefined && frame.timestamp-last>staleMs)this.clear()
    this.frames.push(frame)
    while(this.frames.length>180||this.frames[0].timestamp<frame.timestamp-2500)this.frames.shift()
    if(this.mode==='idle'||frame.timestamp<this.startTime)return
    for(let i=0;i<2;i++){
      const p=axes(frame,i,this.original)
      if(!p){this.clear();return}
      if(this.mode==='sweep')this.sweeps[i].add(p)
      else this.rests[i].add(p)
    }
    if(this.mode==='rest'&&frame.timestamp-this.startTime>=5000){
      this.mode='idle'
      this.message=this.rests.some(r=>!r.result)?'Too much movement or too few samples. Release both sticks and retry.':'Rest test complete.'
    }
    if(this.mode==='sweep'&&this.sweeps.every(s=>s.result)){
      this.mode='idle';this.message='Both rotations complete.'
    }
  }
}
