import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'
const compiled=await build({stdin:{contents:`export {AppContent} from './src/renderer/App'`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',loader:{'.png':'dataurl','.gif':'dataurl','.webp':'dataurl','.mp4':'dataurl','.md':'text'},plugins:[{name:'web-ui-hooks',setup(b){b.onResolve({filter:/^react-dom$/},()=>({path:'react-dom',namespace:'portal'}));b.onLoad({filter:/.*/,namespace:'portal'},()=>({contents:'export const createPortal=n=>n;',loader:'js'}));b.onResolve({filter:/^react(?:\/jsx-runtime)?$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='react'?`export const useState=v=>globalThis.__webui.state(v);export const useRef=v=>globalThis.__webui.ref(v);export const useEffect=()=>{};export const useLayoutEffect=()=>{};export const createContext=value=>({value});export const useContext=context=>context.value;export const useMemo=fn=>fn();export const useId=()=>"test-id";`:`export const Fragment='fragment';export const jsx=(type,props,key)=>({type,props,key});export const jsxs=jsx;`,loader:'js'}))}}]})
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
const label=n=>[n?.props?.children].flat(Infinity).filter(v=>typeof v==='string'||typeof v==='number').join('')
const button=(tree,text)=>nodes(tree).find(n=>n.type==='button'&&label(n)===text)
try{
 let tree=render();assert(component(tree,'Home'))
 component(tree,'Navigation').props.onChange('home');tree=render();assert(component(tree,'Home'));const home=component(tree,'Home');const promo=component(home.type(home.props),'DownloadBanner');assert(promo)
 const links=nodes(promo.type(promo.props)).filter(n=>n.type==='a').map(n=>n.props.href)
 assert.deepEqual(links,['https://repo.adderall.pro/projects/stick-abuse/','https://repo.adderall.pro/projects/gamepad-overlay/'])
 component(tree,'Home').props.open('overview');tree=render();assert(!component(tree,'Home'));assert(!component(tree,'DownloadBanner'));
 assert(!component(tree,'OverlayAdArtwork'));assert(component(tree,'Navigation'));assert(button(tree,'Connect controller'));assert(nodes(tree).some(n=>n.props?.className==='page-heading'))
 button(tree,'Connect controller').props.onClick();await new Promise(resolve=>setImmediate(resolve));tree=render()
 button(tree,'Triggers').props.onClick();tree=render();const previousEditorKey=component(tree,'TriggerTuning').key
 button(tree,'Presets & sharing').props.onClick();tree=render();let studio=component(tree,'ProfileStudio');assert(studio)
 const originalBytes=studio.props.bytes.slice(),replacement=originalBytes.slice();replacement[replacement.length-1]=77
 studio.props.apply(replacement,'Load test preset');tree=render();studio=component(tree,'ProfileStudio');assert.deepEqual(studio.props.bytes,replacement);assert.equal(studio.props.history.points.length,2);assert.notEqual(component(tree,'TriggerTuning').key,previousEditorKey,'preset loads refresh cached editor values');assert.equal(button(tree,'Write to controller').props.disabled,false)
 await button(tree,'Undo').props.onClick();await new Promise(resolve=>setImmediate(resolve));tree=render();assert.deepEqual(component(tree,'ProfileStudio').props.bytes,originalBytes);assert.equal(button(tree,'Write to controller').props.disabled,true,'undo returns to the verified baseline')
 await button(tree,'Redo').props.onClick();await new Promise(resolve=>setImmediate(resolve));tree=render();assert.deepEqual(component(tree,'ProfileStudio').props.bytes,replacement)
 let sent
 window.sticklab.writeProfile=async(_slot,encoded)=>{sent=Buffer.from(encoded,'base64');return {verified:false,rolledBack:true}}
 button(tree,'Write to controller').props.onClick();await new Promise(resolve=>setImmediate(resolve));tree=render()
 assert.equal(button(tree,'Write to controller').props.disabled,false,'Unverified writes keep the draft')
 assert.equal(component(tree,'ProfileStudio').props.bytes.at(-1),77)
 assert.equal(component(tree,'ProfileStudio').props.baseline.at(-1),0)
 window.sticklab.writeProfile=async()=>({verified:true})
 window.sticklab.currentProfile=async()=>3
 button(tree,'Write to controller').props.onClick();await new Promise(resolve=>setTimeout(resolve,1150));tree=render()
 assert.equal(button(tree,'Write to controller').props.disabled,true)
 assert.equal(component(tree,'ProfileStudio').props.baseline.at(-1),77)
 button(tree,'Sticks').props.onClick();tree=render();assert(button(tree,'Sticks'));assert(button(tree,'Triggers'));assert(button(tree,'Device'));assert(button(tree,'Gyro'))
 assert.equal(button(tree,'PureRaw (Experimentals)').props.disabled,false,'0239 uses the enabled linear fallback')
 button(tree,'PureRaw (Experimentals)').props.onClick();tree=render()
 button(tree,'History').props.onClick();tree=render()
 const bytes0239=component(tree,'ProfileStudio').props.bytes
 assert.equal(bytes0239[916]&1,1)
 assert.equal(bytes0239[916+13],100)
 assert.deepEqual(Array.from(bytes0239.slice(930,940)),[0,0,64,64,128,128,191,191,255,255])
 button(tree,'Device').props.onClick();tree=render()
 for(const n of [8,9,10,11,12]) assert(button(tree,n+'-bit'))
 assert.deepEqual(nodes(tree).filter(n=>n.type==='button' && /^\d+-bit/.test(label(n))).map(label),['8-bit','9-bit','10-bit','11-bit','12-bit'])
 button(tree,'Triggers').props.onClick();tree=render();assert(component(tree,'TriggerTuning'));assert(!component(tree,'DesktopRequired'))
 assert.deepEqual(component(tree,'Navigation').props.hidden,[]);component(tree,'Navigation').props.onChange('calibrate');tree=render()
 assert(component(tree,'CenterOffsets'));assert(!component(tree,'DesktopRequired'))
 for(const page of ['simulated','firmware','rc','lab','steam','marius']){component(tree,'Navigation').props.onChange(page);tree=render();assert.equal(component(tree,'DesktopRequired')?.props.page,page);assert(!component(tree,'SimulatedController'));assert(!component(tree,'FirmwarePanel'));assert(!component(tree,'PerformanceBench'))}
 component(tree,'Navigation').props.onChange('macros');tree=render();assert(component(tree,'Macros'));assert.equal(component(tree,'Macros').props.virtual,undefined)
 button(tree,'PC macros · simulated output · Windows').props.onClick();tree=render();assert(component(tree,'DesktopRequired'))
 console.log('Web UI: Home-only project links, supported bit depths, connection picker, tuning subsections, experimental labels, center-offset routing and desktop-only service boundaries passed.')
}finally{globalThis.window=oldWindow;globalThis.localStorage=oldStorage;globalThis.document=oldDocument;globalThis.getComputedStyle=oldStyle;if(navDescriptor)Object.defineProperty(globalThis,'navigator',navDescriptor);else delete globalThis.navigator;delete globalThis.__webui}
