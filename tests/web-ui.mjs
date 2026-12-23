import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'
const compiled=await build({stdin:{contents:`export {AppContent, WebApp} from './src/renderer/App'`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',loader:{'.png':'dataurl','.gif':'dataurl','.webp':'dataurl','.mp4':'dataurl'},plugins:[{name:'web-ui-hooks',setup(b){b.onResolve({filter:/^react-dom$/},()=>({path:'react-dom',namespace:'portal'}));b.onLoad({filter:/.*/,namespace:'portal'},()=>({contents:'export const createPortal=n=>n;',loader:'js'}));b.onResolve({filter:/^react(?:\/jsx-runtime)?$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='react'?`export const useState=v=>globalThis.__webui.state(v);export const useRef=v=>globalThis.__webui.ref(v);export const useEffect=()=>{};export const useLayoutEffect=()=>{};export const createContext=value=>({value});export const useContext=context=>context.value;export const useMemo=fn=>fn();export const useId=()=>"test-id";`:`export const Fragment='fragment';export const jsx=(type,props,key)=>({type,props,key});export const jsxs=jsx;`,loader:'js'}))}}]})
const mod={exports:{}};new Function('module','exports','require',compiled.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url))
const oldWindow=globalThis.window,oldStorage=globalThis.localStorage,oldDocument=globalThis.document,oldStyle=globalThis.getComputedStyle
const navDescriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator')
let slots=[],index=0
const storage={getItem:key=>key==='sticklabs.seenSafety'?'1':null,setItem:()=>{}}
globalThis.localStorage=storage
globalThis.window={sticklabWeb:true,localStorage:storage,sticklab:{requestController:async()=>[{path:'fake',productId:0x10c5,product:'G7ProCE',preferred:true,live:true}],connect:async()=>({firmware:'0239',dongle:'',currentProfile:3}),flyClose:async()=>true,readProfile:async()=>({bytes:Buffer.alloc(1070).toString('base64'),length:1070})}}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{hid:{}}})
globalThis.document={documentElement:{}};globalThis.getComputedStyle=()=>({getPropertyValue:()=> '#a6b5ff'})
globalThis.__webui={state(initial){const i=index++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return[slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value}]},ref(value){const i=index++;return slots[i]??(slots[i]={current:value})}}
const render=()=>{index=0;return mod.exports.AppContent()}
const nodes=n=>n&&typeof n==='object'?[n,...[n.props?.children].flat(Infinity).flatMap(nodes)]:[]
const component=(tree,name)=>nodes(tree).find(n=>n.type?.name===name)
const label=n=>[n?.props?.children].flat(Infinity).filter(v=>typeof v==='string').join('')
const button=(tree,text)=>nodes(tree).find(n=>n.type==='button'&&label(n)===text)
try{
 const web=()=>{index=0;return mod.exports.WebApp()}
 globalThis.window.location={hash:''}
 const first=component(web(),'Home')
 assert(first,'web visitors should land on Home')
 assert(!component(web(),'AppContent'),'hardware editor is not mounted on first visit')
 const publicHome=first.type(first.props)
 component(publicHome,'Navigation').props.onChange('bindings')
 const gate=web()
 assert.equal(gate.type.name,'TermsGate')
 assert.equal(component(gate,'AppContent').props.entry.page,'bindings')
 gate.props.onBack()
 assert(component(web(),'Home'))
 slots=[];globalThis.window.location.hash='#profile=test'
 assert.equal(component(web(),'AppContent').props.entry.page,'profiles')
 slots=[];globalThis.window.location.hash=''
 let tree=render();assert(!component(tree,'DownloadBanner'));assert(component(tree,'Navigation'));assert(button(tree,'Connect controller'));assert(nodes(tree).some(n=>n.props?.className==='page-heading'))
 component(tree,'Navigation').props.onHome()
 const home=render()
 assert.equal(home.type.name,'Home')
 const appSlots=slots;slots=[];index=0
 const landing=home.type(home.props)
 assert.equal(component(landing,'DownloadBanner').props.playing,true)
 nodes(landing).find(node=>node.props?.['aria-label']==='Pause banners').props.onClick()
 index=0
 assert.equal(component(home.type(home.props),'DownloadBanner').props.playing,false)
 slots=appSlots
 assert(component(landing,'DownloadBanner'))
 assert.equal(component(landing,'Navigation').props.page,'home')
 assert(!button(landing,'Connect controller'))
 button(landing,'Open tuning').props.onClick()
 tree=render()
 assert.equal(component(tree,'Navigation').props.page,'sticks')
 button(tree,'Connect controller').props.onClick();await new Promise(resolve=>setImmediate(resolve));tree=render()
 button(tree,'Triggers').props.onClick();tree=render();const previousEditorKey=component(tree,'TriggerTuning').key
 button(tree,'Presets & sharing').props.onClick();tree=render();let studio=component(tree,'ProfileStudio');assert(studio)
 const originalBytes=studio.props.bytes.slice(),replacement=originalBytes.slice();replacement[replacement.length-1]=77
 studio.props.apply(replacement,'Load test preset');tree=render();studio=component(tree,'ProfileStudio');assert.deepEqual(studio.props.bytes,replacement);assert.equal(studio.props.history.points.length,2);assert.notEqual(component(tree,'TriggerTuning').key,previousEditorKey,'preset loads refresh cached editor values');assert.equal(button(tree,'Write to controller').props.disabled,false)
 component(tree,'Navigation').props.onHome()
 const revisit=render()
 revisit.props.open({page:'sticks'})
 tree=render()
 assert.deepEqual(component(tree,'ProfileStudio').props.bytes,replacement,'Home preserves unsaved profile edits')
 assert.equal(button(tree,'Write to controller').props.disabled,false)
 await button(tree,'Undo').props.onClick();await new Promise(resolve=>setImmediate(resolve));tree=render();assert.deepEqual(component(tree,'ProfileStudio').props.bytes,originalBytes);assert.equal(button(tree,'Write to controller').props.disabled,true,'undo returns to the verified baseline')
 await button(tree,'Redo').props.onClick();await new Promise(resolve=>setImmediate(resolve));tree=render();assert.deepEqual(component(tree,'ProfileStudio').props.bytes,replacement)
 button(tree,'Sticks').props.onClick();tree=render();assert(button(tree,'Sticks'));assert(button(tree,'Triggers'));assert(button(tree,'Device'));assert(button(tree,'Gyro'))
 assert(button(tree,'PureRaw (Experimentals)').props.disabled,'experimental bypass is visible but requires desktop reconnect recovery')
 button(tree,'Triggers').props.onClick();tree=render();assert(component(tree,'TriggerTuning'));assert(!component(tree,'DesktopRequired'))
 component(tree,'Navigation').props.onChange('calibrate');tree=render();assert(component(tree,'DesktopRequired'))
 button(tree,'Center offsets').props.onClick();tree=render();assert(component(tree,'CenterOffsets'));assert(!component(tree,'DesktopRequired'))
 for(const page of ['simulated','firmware','rc','lab','steam','marius']){component(tree,'Navigation').props.onChange(page);tree=render();assert.equal(component(tree,'DesktopRequired')?.props.page,page);assert(!component(tree,'SimulatedController'));assert(!component(tree,'FirmwarePanel'));assert(!component(tree,'PerformanceBench'))}
 component(tree,'Navigation').props.onChange('macros');tree=render();assert(component(tree,'Macros'));assert.equal(component(tree,'Macros').props.virtual,undefined)
 button(tree,'Any button · simulated controller').props.onClick();tree=render();assert.equal(component(tree,'DesktopRequired').props.page,'simulated')
 console.log('Web UI: 4.0 shell, connection picker, tuning subsections, experimental labels, center-offset routing and desktop-only service boundaries passed.')
}finally{globalThis.window=oldWindow;globalThis.localStorage=oldStorage;globalThis.document=oldDocument;globalThis.getComputedStyle=oldStyle;if(navDescriptor)Object.defineProperty(globalThis,'navigator',navDescriptor);else delete globalThis.navigator;delete globalThis.__webui}
