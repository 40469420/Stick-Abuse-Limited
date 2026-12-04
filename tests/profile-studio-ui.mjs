import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result=await build({stdin:{contents:`export {ProfileStudio,profileLink,cardFromHash} from './src/renderer/ProfileStudio';export {searchSettings} from './src/renderer/SettingsSearch';export {useProfileHistory} from './src/renderer/useProfileHistory';`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',plugins:[{name:'studio-hooks',setup(b){b.onResolve({filter:/^react(?:\/jsx-runtime)?$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='react'?`export const useState=v=>globalThis.__studio.state(v);export const useRef=v=>globalThis.__studio.ref(v);export const useEffect=()=>{};`:`export const Fragment='fragment';export const jsx=(type,props)=>({type,props});export const jsxs=jsx;`,loader:'js'}))}}]})
const m={exports:{}};new Function('module','exports',result.outputFiles[0].text)(m,m.exports)
const {ProfileStudio,profileLink,cardFromHash,searchSettings,useProfileHistory}=m.exports
let state=[],index=0
const originals={storage:globalThis.localStorage,window:globalThis.window,navigator:Object.getOwnPropertyDescriptor(globalThis,'navigator')}
const stored=new Map();let copied='',applied=null
const storage={getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)}
globalThis.localStorage=storage;globalThis.window={location:{hash:''},confirm:()=>true}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>{copied=text}}}})
globalThis.__studio={state(initial){const i=index++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return[state[i],value=>{state[i]=typeof value==='function'?value(state[i]):value}]},ref(value){const i=index++;return state[i]??(state[i]={current:value})}}
const nodes=n=>n&&typeof n==='object'?[n,...[n.props?.children].flat(Infinity).flatMap(nodes)]:[]
const button=(tree,text)=>nodes(tree).find(n=>n.type==='button'&&n.props.children===text)
const input=(tree,label)=>nodes(tree).find(n=>n.props?.['aria-label']===label)
const bytes=Uint8Array.from({length:1070},(_,i)=>i%256)
try{
 const outer=ProfileStudio({tool:'presets',close:()=>{},bytes,baseline:bytes,model:'G7ProCE',history:null,locked:false,live:null,restore:async()=>{},apply:(value,label)=>{applied={value,label}}})
 const component=nodes(outer).find(n=>n.type?.name==='PresetLibrary');assert(component)
 const render=()=>{index=0;return component.type(component.props)}
 let tree=render();input(tree,'Preset name').props.onChange({target:{value:'My settings 雪'}});tree=render();input(tree,'Preset description').props.onChange({target:{value:'A test profile'}});tree=render();button(tree,'Save current profile').props.onClick();tree=render()
 let cards=JSON.parse(stored.get('sal.profile-presets.v1'));assert.equal(cards[0].name,'My settings 雪');assert.deepEqual(cards[0].bytes,Array.from(bytes))
 button(tree,'Rename').props.onClick();tree=render();input(tree,'Preset name').props.onChange({target:{value:'Renamed settings'}});tree=render();button(tree,'Save name & description').props.onClick();tree=render();cards=JSON.parse(stored.get('sal.profile-presets.v1'));assert.equal(cards[0].name,'Renamed settings');assert.deepEqual(cards[0].bytes,Array.from(bytes))
 button(tree,'Load preset').props.onClick();assert.deepEqual(Array.from(applied.value),Array.from(bytes));assert.match(applied.label,/Renamed/)
 button(tree,'Copy share link').props.onClick();await Promise.resolve();assert.equal(cardFromHash(new URL(copied).hash).name,'Renamed settings');assert.deepEqual(cardFromHash(new URL(copied).hash).bytes,Array.from(bytes));assert.equal(cardFromHash(''),null)
 assert.throws(()=>cardFromHash('#profile='+'x'.repeat(16000)),/large/)
 const before=stored.get('sal.profile-presets.v1');const file=nodes(tree).find(n=>n.type==='input'&&n.props.type==='file');file.props.onChange({target:{files:[{size:3,text:async()=>'{x}'}],value:'fake'}});await new Promise(resolve=>setImmediate(resolve));assert.equal(stored.get('sal.profile-presets.v1'),before,'bad import never overwrites the library')
 tree=render();const shared={...cards[0],name:'Shared Unicode 雪'};nodes(tree).find(n=>n.type==='input'&&n.props.type==='file').props.onChange({target:{files:[{size:100,text:async()=>JSON.stringify(shared)}],value:'fake'}});await new Promise(resolve=>setImmediate(resolve));tree=render();assert(button(tree,'Save to my presets'));assert.equal(JSON.parse(stored.get('sal.profile-presets.v1')).length,1,'import waits for explicit review')
 button(tree,'Save to my presets').props.onClick();assert.equal(JSON.parse(stored.get('sal.profile-presets.v1')).length,2)
 assert.equal(searchSettings('deadzone')[0].id,'deadzones');assert(searchSettings('gyro').some(r=>r.id==='gyro'));assert.equal(searchSettings('no such setting').length,0);assert.equal(searchSettings('before saved')[0].id,'compare')
 state=[];let editor={side:0,design:[],spline:false,pcMacros:null};const renderHook=()=>{index=0;return useProfileHistory(editor)}
 let hook=renderHook();hook.loaded(bytes,'G7ProCE','pad-a',1);hook=renderHook();const changed=bytes.slice();changed[100]^=1;hook.record(changed,'Change binding');assert(hook.dirty(changed));hook.saved(changed);assert(!hook.dirty(changed))
 hook.loaded(bytes,'G7ProCE','pad-a',2);assert.equal(hook.active.current.history.points.length,1)
 hook.loaded(changed,'G7ProCE','pad-a',1);assert.equal(hook.active.current.history.points.length,2,'switching profiles retains that slot’s timeline')
 const restored=hook.move(0,'undo');assert.deepEqual(restored.bytes,Array.from(bytes));assert(hook.dirty(restored.bytes),'undo after a verified write is dirty against the new baseline')
 console.log('Profile tools UI: user-named presets, rename, exact staged loads, Unicode share links, reviewed imports, search destinations, scoped history and verified-write baselines passed.')
}finally{globalThis.localStorage=originals.storage;globalThis.window=originals.window;if(originals.navigator)Object.defineProperty(globalThis,'navigator',originals.navigator);else delete globalThis.navigator;delete globalThis.__studio}
