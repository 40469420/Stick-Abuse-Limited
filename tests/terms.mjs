import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'
process.env.NODE_ENV='production'
const require=createRequire(import.meta.url)
const {createElement}=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const result=await build({stdin:{contents:"export {WhatsNew,shouldShowChanges,rememberVersion} from './src/renderer/WhatsNew';export {default as App} from './src/renderer/App';export {RcFilters} from './src/renderer/RcFilters';export {Packet} from './src/shared/profile'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',external:['react','react-dom'],loader:{'.png':'dataurl','.webp':'dataurl','.svg':'dataurl','.mp4':'dataurl','.md':'text'}})
const m={exports:{}}
new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require)
const {App,RcFilters,Packet,WhatsNew,shouldShowChanges,rememberVersion}=m.exports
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

const seen = new Map()
globalThis.localStorage = {getItem:key=>seen.get(key)??null,setItem:(key,value)=>seen.set(key,value)}
assert(shouldShowChanges(), 'first launch includes users without any earlier settings')
seen.set('sticklabs.changelog.4.1.0','seen')
assert(shouldShowChanges(), 'an earlier release does not suppress the new changelog')
rememberVersion()
assert(!shouldShowChanges(), 'repeat launches skip the changelog')
assert.match(app,/What’s new/)
const release=renderToStaticMarkup(createElement(WhatsNew,{dismiss:()=>{}}))
assert.match(release,/aria-labelledby="release-heading"/)
assert(release.includes(require('../package.json').version))
assert(!release.includes('## '))
delete globalThis.localStorage
assert(shouldShowChanges(), 'blocked storage must not hide the update')
rememberVersion()
console.log('Changelog: first launch, upgrade, repeat launch, manual access and blocked storage passed.')
