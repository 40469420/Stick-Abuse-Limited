import assert from 'node:assert/strict'
import { applyQuickTuning, cardSvg, createCard, exportPresetLibrary, parsePresetImport, initialSnapshot, parseCard, ProfileHistory, sameBytes, TuningSamples, validateCard } from '../src/shared/profile-studio'
import { GEOMETRIES, parseProfile, stick } from '../src/shared/profile'
const make = (length: number): Uint8Array => Uint8Array.from({length}, (_, index) => index * 31 % 256)
for (const [model,length] of [['G7ProCE',1070],['T3CE',1935]] as const) {
  const original=make(length), start=initialSnapshot(original,model), history=new ProfileHistory(start)
  const one=initialSnapshot(original,model);one.bytes[length-1]^=255;one.designs[0]=[{x:0,y:0},{x:120,y:200},{x:255,y:255}];one.spline=true
  history.record(one,'First edit');const index=history.cursor
  original[10]=77;one.bytes[5]=88;one.designs[0][1].y=9
  assert.notEqual(history.current.bytes[5],88,'caller mutations cannot corrupt snapshots')
  assert.equal(history.current.designs[0][1].y,200)
  history.move(history.undoTarget!,'undo');assert.deepEqual(history.current,start)
  history.move(history.redoTarget!,'redo');assert.equal(history.cursor,index)
  history.move(0);const branch=history.current;branch.bytes[3]^=2;history.record(branch,'New branch')
  assert.equal(history.points.length,3,'restoring and editing retains earlier branches')
  history.move(index);assert.equal(history.current.designs[0][1].y,200);assert.equal(history.current.spline,true)
  assert.throws(()=>history.move(500),/unavailable/)
  const card=createCard(Uint8Array.from(start.bytes),model,'My custom preset','A saved profile')
  assert.deepEqual(parseCard(JSON.stringify(card)).bytes,start.bytes)
  assert.deepEqual(parsePresetImport(exportPresetLibrary([card])),[card])
  assert.deepEqual(parsePresetImport(JSON.stringify(card)),[card])
  assert.throws(()=>parsePresetImport(JSON.stringify({format:'stick-abuse-preset-library',version:1,cards:[card,{...card,bytes:[]}]})),/Invalid/,'one corrupt card rejects the whole backup')
  assert.throws(()=>parsePresetImport(JSON.stringify({format:'stick-abuse-preset-library',version:9,cards:[card]})),/Invalid/)
  assert.equal(validateCard({...card,name:'Renamed'}).name,'Renamed')
  assert.throws(()=>validateCard({...card,model:'Apex5'}),/Invalid/)
  assert.throws(()=>validateCard({...card,bytes:card.bytes.slice(1)}),/Invalid/)
  assert.throws(()=>validateCard({...card,bytes:card.bytes.map((v,i)=>i===3?256:v)}),/Invalid/)
  assert.throws(()=>parseCard('x'.repeat(100001)),/too large/)
  const svg=cardSvg({...card,name:'<script>alert(1)</script>'});assert(!svg.includes('<script>'));assert(svg.includes('&lt;script&gt;'))
  const source=Uint8Array.from(start.bytes), before=source.slice(), updated=applyQuickTuning(source,model,[{begin:30,end:950},{begin:40,end:970}],false)
  assert.deepEqual(source,before,'wizard never mutates the input buffer')
  const sourceProfile=parseProfile(before,model), result=parseProfile(updated,model)
  assert.equal(stick.deadzone(result.sticks[0]).begin,30);assert.equal(stick.deadzone(result.sticks[1]).end,970)
  const allowed=new Set<number>();for(let side=0;side<2;side++)for(let i=3;i<=10;i++)allowed.add(GEOMETRIES[model].sticks.offset+side*36+i)
  for(let i=0;i<before.length;i++)if(!allowed.has(i))assert.equal(updated[i],before[i],`wizard preserved unrelated byte ${i} on ${model}`)
  assert.throws(()=>applyQuickTuning(source,model,[{begin:950,end:900},{begin:0,end:1000}],false),/valid/)
  assert(sameBytes(before,Uint8Array.from(start.bytes)))
}
const samples=new TuningSamples();assert.throws(()=>samples.suggestions(),/No fresh/)
samples.add([.01,0,.02,0],false);for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4-Math.PI;samples.add([Math.cos(a)*.95,Math.sin(a)*.95,Math.cos(a)*.9,Math.sin(a)*.9],true)}
const suggestions=samples.suggestions();assert.equal(suggestions[0].begin,15);assert.equal(suggestions[1].begin,25);assert(suggestions[0].end>=949&&suggestions[0].end<=950);assert(suggestions[1].end>=899&&suggestions[1].end<=900)
const partial=new TuningSamples();partial.add([1,0,1,0],true);assert.equal(partial.suggestions()[0].end,1000,'incomplete sweep never claims complete range')
assert.equal(samples.add([NaN,0,0,0],false),false)
samples.reset(true);assert.equal(samples.suggestions()[0].end,1000);assert.equal(samples.suggestions()[0].begin,15,'retrying the sweep retains measured rest')
samples.reset(false);samples.add([.001,0,.001,0],false);assert.equal(samples.suggestions()[0].begin,6,'retrying rest discards a previous disturbed capture')
console.log('Profile studio: immutable full-byte history, branch restoration, designer state, named-card validation, SVG escaping, wizard preservation and measured suggestions passed.')
