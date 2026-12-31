import assert from 'node:assert/strict'
import { LiveSession, Sweep, estimate, axes, type Frame } from '../src/shared/live-analysis'
import {Packet,stick,LINEAR_CURVE} from '../src/shared/profile'
const sample=(timestamp:number,r=.01):Frame=>({timestamp,live:true,lx:128,ly:128,rx:128,ry:128,lt:0,rt:255,centerRaw:{lx:r,ly:0,rx:0,ry:-r}})
const session=new LiveSession(true)
session.start('rest',0)
for(let i=0;i<=5000;i+=40)session.push(sample(i),i)
assert.equal(session.mode,'idle')
assert.ok(Math.abs(session.rests[0].result!.mean-.01)<1e-6)
assert.equal(session.rests[1].result?.peak,.01)
assert.ok(session.frames.length<=63)
session.start('rest',5010)
session.push(sample(5020),5020)
session.push(sample(5020),5020)
assert.equal(session.rests[0].count,1)
session.push(sample(6020),6020)
assert.equal(session.mode,'idle')
assert.equal(session.rests[0].result,null)
session.start('rest',6100)
for(let i=6100;i<=11100;i+=40)session.push(sample(i,i===6140?.5:.01),i)
assert.equal(session.rests[0].result,null)
session.push(sample(11110),12500)
assert.equal(session.frames.length,0)
const ring=new Sweep()
for(let i=0;i<36;i++){
 const angle=2*Math.PI*(i+.5)/36
 if(i===35)assert.equal(ring.result,null)
 ring.add({x:.9*Math.cos(angle),y:.9*Math.sin(angle)})
}
assert.ok(Math.abs(ring.result!.error-.1)<1e-6)
assert.deepEqual(axes({...sample(0),lx:0,ly:255},0,false),{x:-1,y:1})
const packet=new Packet(new Uint8Array(36))
stick.setEnabled(packet,true);stick.setDeadEnabled(packet,true);stick.markCurveIdentity(packet)
stick.setDeadzone(packet,{begin:100,end:900,beginAnti:200,endAnti:1000})
stick.setCurve(packet,LINEAR_CURVE.map(p=>({...p})))
assert.equal(estimate({x:.05,y:0},packet)?.x,0)
assert.ok(Math.abs(estimate({x:.5,y:0},packet)!.x-.6)<1e-6)
stick.setSquareGate(packet,true)
assert.equal(estimate({x:.5,y:0},packet),null)
const noRaw=new LiveSession(false)
noRaw.start('sweep',0)
for(let i=0;i<72;i++){
 const angle=i*Math.PI/36+.03
 const x=Math.round(128+126*Math.cos(angle)),y=Math.round(128+126*Math.sin(angle))
 noRaw.push({...sample(i*40),centerRaw:undefined,lx:x,ly:y,rx:x,ry:y},i*40)
}
assert.equal(noRaw.mode,'idle')
assert.ok(noRaw.sweeps.every(s=>s.result&&s.result.error<.025))
console.log('Live inputs: drift, reporting gaps, duplicate frames, sweep coverage, output-only axes and range estimates passed.')
