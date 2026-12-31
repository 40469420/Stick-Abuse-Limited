import assert from 'node:assert/strict'
import {parseProfile,serializeProfile,stick,fun} from '../src/shared/profile'
import {EXTENDED_BITS,bitsToWireRaw,describeRawResolution} from '../src/shared/sticklab'
import {stagePureRaw} from '../src/shared/pure-raw'
import {profileFields} from '../src/shared/profile-studio'
import {settingsDiff} from '../src/shared/profile-diff'
import {codeEvidence,comparePrecision} from '../src/shared/precision'

const base=new Uint8Array(1070)
for(let w=0;w<256;w++){
  const info=describeRawResolution(w)
  const copy=base.slice()
  copy[48]=w
  const label=profileFields(copy,'G7ProCE')['Stick resolution']
  assert.equal(info.label,label)
  if(w)assert.equal(settingsDiff(base,copy,'G7ProCE')[0].after,label)
  assert.ok(!label.includes('NaN')&&!label.includes('undefined')&&!/^-/.test(label))
  if(w<=4){
    assert.equal(info.bits,12-w)
    assert.equal(info.step,16*2**w)
    assert.equal(info.levels,4096/2**w)
  }else{
    assert.equal(info.standard,false)
    assert.ok(Number.isNaN(info.levels))
  }
}
for(const bits of EXTENDED_BITS){
  const wire=bitsToWireRaw(bits)
  assert.equal(describeRawResolution(wire).bits,bits)
  assert.match(describeRawResolution(wire).label,/experimental/)
}
const profile=parseProfile(base.slice())
for(const v of [NaN,0,9.5,13])assert.throws(()=>fun.extend.setStickResolutionBits(profile.funData,v))
const packet=profile.sticks[0]
packet.bytes.fill(0xac)
stick.setEnabled(packet,true)
const previous=serializeProfile(profile)
stagePureRaw(packet,'G7ProCE','0239')
const staged=serializeProfile(profile)
assert.deepEqual(staged.slice(0,916),previous.slice(0,916))
assert.deepEqual(staged.slice(944),previous.slice(944))
assert.deepEqual(staged.slice(940,943),previous.slice(940,943))
assert.equal(stick.enabled(packet),true)
assert.equal(stick.isRawLinear(packet),true)
assert.equal(stick.isIdentityCurve(packet),true)
assert.deepEqual(stick.deadzone(packet),{begin:0,end:1000,beginAnti:0,endAnti:1000})
packet.setU8(13,50)
assert.equal(stick.isRawLinear(packet),false)
stagePureRaw(packet,'G7ProCE','0238')
assert.equal(stick.enabled(packet),false)
assert.equal(packet.u8(13),50)
const sweep=(step:number)=>codeEvidence(Array.from({length:Math.floor(60000/step)},(_,i)=>i*step-30000))
const rest=[codeEvidence(Array(100).fill(0))]
assert.equal(comparePrecision({rest,sweep:[sweep(16)]},{rest,sweep:[sweep(170)]})[0].verdict,'Coarser reported output')
console.log('Resolution decoding, labels, neutral 0239 fallback, mapping preservation and coarser steps passed.')
