import { describeRawResolution } from './sticklab'
import { GEOMETRIES } from './profile'
import { sameBytes } from './profile-studio'

export interface SettingChange { field: string; before: string; after: string; start: number; end: number }
type Values = ArrayLike<number>
const hex = (v:number) => v.toString(16).padStart(2,'0').toUpperCase()
const raw = (bytes:number[]) => bytes.map(hex).join(' ')
const percent = (v:number[]) => (v[0]*256+v[1])/10 + '%'
const flag = (v:number[]) => v[0]&1 ? 'On' : 'Off'
const number = (v:number[]) => String(v[0])

/** Keep multi-byte settings atomic. Unmapped packets are reverted as a unit. */
export function settingsDiff(before:Values, after:Values, model:string): SettingChange[] {
  const g = GEOMETRIES[model]
  if (!g || before.length !== g.total || after.length !== g.total || model === 'C2') return []
  const changes:SettingChange[] = []
  function field(name:string,start:number,end:number,format=raw) {
    let changed=false
    for(let i=start;i<end;i++) if(before[i]!==after[i]) { changed=true; break }
    if(!changed) return
    const a=Array.prototype.slice.call(before,start,end), b=Array.prototype.slice.call(after,start,end)
    let left=format(a),right=format(b)
    if(left===right){left=raw(a);right=raw(b)}
    changes.push({field:name,before:left,after:right,start,end})
  }
  const f=g.funOffset
  field('Profile name',0,f)
  field('Device settings',f,f+14)
  field('Polling gear',f+14,f+15,number)
  field('Device mode',f+15,f+16)
  field('Stick resolution',f+16,f+17,v=>describeRawResolution(v[0]).label)
  field('Left RC filter',f+17,f+18,number)
  field('Right RC filter',f+18,f+19,number)
  field('Device options',f+19,g.buttons.offset)
  for(const [group,name] of [[g.buttons,'Button'],...g.functionKeys.map(k=>[k,'Extra button'] as const),[g.motion,'Motion']] as const) {
    for(let i=0;i<group.count;i++){
      const start=group.offset+i*group.len
      field(name+' '+(i+1),start,start+group.len)
    }
  }
  for(const group of [g.sticks,g.triggers]){
    const stick=group===g.sticks
    for(let i=0;i<group.count;i++){
      const p=group.offset+i*group.len, name=(i?'Right ':'Left ')+(stick?'stick · ':'trigger · ')
      field(name+'Processing',p,p+1,flag)
      field(name+(stick?'Square gate':'Mode'),p+1,p+2,stick?flag:raw)
      field(name+'Deadzone enabled',p+2,p+3,flag)
      for(const [j,key] of ['Input minimum','Input maximum','Output minimum','Output maximum'].entries())
        field(name+key,p+3+j*2,p+5+j*2,percent)
      if(stick){
        field(name+'Curve',p+11,p+24,v=>v.slice(3).flatMap((x,j)=>j%2?[]:[x+'/'+v[j+4]]).join(' · ')+' (transform '+v.slice(0,3).join('/')+')')
        field(name+'Mapping',p+24,p+27)
        field(name+'Axis ratio',p+27,p+28,number)
        field(name+'Controller rate',p+28,p+29,number)
        field(name+'Options',p+29,p+group.len)
      } else {
        field(name+'Mapping',p+11,p+15)
        field(name+'Toggle',p+15,p+16,flag)
        field(name+'Quick trigger',p+16,p+group.len)
      }
    }
  }
  const tail=g.motion.offset+g.motion.count*g.motion.len
  if(tail<g.total) field('Extended controller settings',tail,g.total)
  return changes
}

export function revertSetting(saved:Uint8Array,current:Uint8Array,model:string,setting:SettingChange):Uint8Array {
  const match=settingsDiff(saved,current,model).find(c=>c.start===setting.start && c.end===setting.end)
  if(!match) throw Error('This setting has changed. Review the current draft.')
  const next=current.slice()
  next.set(saved.subarray(match.start,match.end),match.start)
  const g=GEOMETRIES[model]
  for(const group of [g.sticks,g.triggers]) for(let i=0;i<group.count;i++) for(const offset of [3,7]){
    const p=group.offset+i*group.len+offset
    if(match.start<p || match.start>=p+4 || sameBytes(saved.subarray(p,p+4),next.subarray(p,p+4))) continue
    if(next[p]*256+next[p+1]>=next[p+2]*256+next[p+3])
      throw Error('Revert the other end of this range first to keep the minimum below the maximum.')
  }
  return next
}
