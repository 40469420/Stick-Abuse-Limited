import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createScanner } from '../src/main/scanner'

class FakeScanner extends EventEmitter {
  active: string | null = null
  stopped = false
  postMessage(path: string | null) { this.active = path }
  kill() { this.stopped = true }
}

const workers: FakeScanner[] = []
const scan = createScanner(() => {
  const child = new FakeScanner()
  workers.push(child)
  return child as unknown as Electron.UtilityProcess
}, 40)

const first = scan('current')
assert.equal(scan('current'), first)
assert.equal(workers.length, 1)
assert.equal(workers[0].active, 'current')
workers[0].emit('exit', 1)
await assert.rejects(first, /Rescan USB/)

await assert.rejects(scan(null), /timed out/)
assert.equal(workers[1].stopped, true)
const retry = scan(null)
workers[1].emit('message', [{path: 'stale'}])
workers[2].emit('message', [])
assert.deepEqual(await retry, [])
assert.equal(workers[2].stopped, true)
console.log('Controller discovery passed concurrency, failure, timeout and retry checks.')
