import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'
process.env.NODE_ENV='production'
const require=createRequire(import.meta.url)
const {createElement}=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const result=await build({stdin:{contents:"export {default as App} from './src/renderer/App';export {RcFilters} from './src/renderer/RcFilters';export {Packet} from './src/shared/profile'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',external:['react','react-dom'],loader:{'.png':'dataurl','.webp':'dataurl','.svg':'dataurl','.mp4':'dataurl'}})
const m={exports:{}}
new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require)
const {App,RcFilters,Packet}=m.exports
globalThis.window={location:{hash:''}}
globalThis.document={documentElement:{}}
globalThis.getComputedStyle=()=>({getPropertyValue:()=> '#adbaff'})
const app=renderToStaticMarkup(createElement(App))
assert.match(app,/Main navigation/)
assert.doesNotMatch(app,/terms-backdrop|Before you tune|First — read this/)
const rc=renderToStaticMarkup(createElement(RcFilters,{fd:new Packet(new Uint8Array(64)),edit:()=>{},connected:true,busy:false,dirty:false,slot:1,firmware:'demo',bytes:new Uint8Array(1070)}))
assert.match(rc,/<fieldset class="rc-controls" aria-label="RC filter controls">/)
assert.doesNotMatch(rc,/rc-disclaimer|rc-controls-locked|I understand Machi/)
assert.match(rc,/Background protection/)
console.log('Direct entry: fresh startup and unlocked RC controls passed.')
