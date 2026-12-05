import assert from 'node:assert/strict'
import { build } from 'esbuild'
const compiled = await build({ stdin: { contents: `export {ProfileStudio} from './src/renderer/ProfileStudio'`, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic', plugins: [{ name: 'wizard-hooks', setup(b) {
  b.onResolve({ filter: /^react(?:\/jsx-runtime)?$/ }, a => ({ path: a.path, namespace: 'mock' }))
  b.onLoad({ filter: /.*/, namespace: 'mock' }, a => ({ contents: a.path === 'react' ? `export const useState=v=>globalThis.__wizard.state(v);export const useRef=v=>globalThis.__wizard.ref(v);export const useEffect=(fn,deps)=>globalThis.__wizard.effect(fn,deps);` : `export const Fragment='fragment';export const jsx=(type,props)=>({type,props});export const jsxs=jsx;`, loader: 'js' }))
} }] })
const mod = { exports: {} }; new Function('module', 'exports', compiled.outputFiles[0].text)(mod, mod.exports)
const original = { now: Date.now, set: globalThis.setInterval, clear: globalThis.clearInterval }
let now = 100000, slots = [], index = 0, pending = [], nextTimer = 0
const timers = new Map()
const nodes = n => n && typeof n === 'object' ? [n, ...[n.props?.children].flat(Infinity).flatMap(nodes)] : []
const text = n => [n?.props?.children].flat(Infinity).filter(v => typeof v === 'string').join('')
const button = (tree, label) => nodes(tree).find(n => n.type === 'button' && text(n) === label)
let staged = null
const props = { tool: 'wizard', bytes: new Uint8Array(1070), baseline: null, model: 'G7ProCE', history: null, locked: false, live: { live: true, timestamp: now, centerRaw: { lx: .01, ly: 0, rx: .01, ry: 0 } }, close() {}, restore: async () => {}, apply(bytes) { staged = bytes } }
globalThis.__wizard = {
  state(initial) { const i = index++; if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial; return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value }] },
  ref(value) { const i = index++; return slots[i] ?? (slots[i] = { current: value }) },
  effect(fn, deps) { const i = index++, old = slots[i]; if (old && deps.every((value, j) => Object.is(value, old.deps[j]))) return; pending.push(() => { old?.cleanup?.(); slots[i] = { deps, cleanup: fn() } }) }
}
function render() {
  index = 0; pending = []
  const outer = mod.exports.ProfileStudio(props), component = nodes(outer).find(n => n.type?.name === 'TuningWizard')
  const tree = component.type(component.props)
  pending.forEach(fn => fn()); return tree
}
function capture(axes) {
  for (let i = 0; i < 13; i++) {
    now += 400
    props.live = { live: true, timestamp: now, centerRaw: axes(i) }
    render(); for (const tick of [...timers.values()]) tick()
  }
  return render()
}
try {
  Date.now = () => now
  globalThis.setInterval = fn => { timers.set(++nextTimer, fn); return nextTimer }
  globalThis.clearInterval = id => timers.delete(id)
  let tree = render(); button(tree, 'Begin guided tuning').props.onClick(); tree = render()
  button(tree, 'Capture resting noise').props.onClick(); render()
  tree = capture(() => ({ lx: .5, ly: 0, rx: .5, ry: 0 }))
  assert(nodes(tree).some(n => n.props?.role === 'alert' && text(n).includes('moved too far')))
  assert(button(tree, 'Capture resting noise'), 'disturbed rest stays on the same step')
  button(tree, 'Capture resting noise').props.onClick(); render()
  tree = capture(() => ({ lx: .01, ly: 0, rx: .02, ry: 0 }))
  assert(button(tree, 'Capture full range'), 'a clean retry replaces the earlier disturbed samples')
  button(tree, 'Capture full range').props.onClick(); render()
  props.locked = true; props.live = null; render(); tree = render()
  assert(nodes(tree).some(n => n.props?.role === 'alert' && text(n).includes('interrupted')))
  assert.equal(timers.size, 0, 'disconnect cancels the capture timer')
  props.locked = false; props.live = { live: true, timestamp: now, centerRaw: { lx: 0, ly: 0, rx: 0, ry: 0 } }
  tree = render(); button(tree, 'Capture full range').props.onClick(); render()
  tree = capture(i => { const angle = ((i % 8) + .5) * Math.PI / 4 - Math.PI; return { lx: .95 * Math.cos(angle), ly: .95 * Math.sin(angle), rx: .9 * Math.cos(angle), ry: .9 * Math.sin(angle) } })
  assert(button(tree, 'Stage these settings')); assert.equal(staged, null, 'measurements never apply automatically')
  const numbers = nodes(tree).filter(n => n.type === 'input' && n.props.type === 'number')
  assert.equal(numbers[0].props.value, 1.5); assert.equal(numbers[2].props.value, 2.5)
  button(tree, 'Stage these settings').props.onClick(); assert.equal(staged.length, 1070)
  console.log('Tuning wizard: disturbed-rest rejection, clean retry, interrupted-capture cancellation, complete sweep and explicit staged application passed.')
} finally {
  for (const slot of slots) slot?.cleanup?.()
  Date.now = original.now; globalThis.setInterval = original.set; globalThis.clearInterval = original.clear
  delete globalThis.__wizard
}
