import type { Candidate } from './hid'

type Devices = Array<Candidate & { live: boolean | null }>

// Startup, Find controllers and Rescan USB share a single native scan.
export function createScanner(spawn: () => Electron.UtilityProcess, timeoutMs = 5000) {
  let current: Promise<Devices> | undefined
  return (activePath: string | null): Promise<Devices> => {
    if (current) return current
    current = new Promise<Devices>((resolve, reject) => {
      const child = spawn()
      let settled = false
      const timer = setTimeout(() => finish(undefined, 'Controller scan timed out. Try Rescan USB.'), timeoutMs)
      function finish(devices?: Devices, error = 'Controller scan failed. Try Rescan USB.', exited = false): void {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (devices) resolve(devices)
        else reject(new Error(error))
        if (!exited) child.kill()
      }
      child.once('exit', () => finish(undefined, undefined, true))
      child.once('error', () => finish())
      child.once('message', result => finish(Array.isArray(result) ? result : undefined))
      try { child.postMessage(activePath) } catch { finish() }
    }).finally(() => { current = undefined })
    return current
  }
}
