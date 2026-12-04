import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

if (process.platform !== 'win32') {
  console.log('Native virtual-controller self-test requires Windows.')
  process.exit(0)
}
const folder = mkdtempSync(join(tmpdir(), 'sal-virtual-native-'))
try {
  const host = join(folder, 'virtual-host.exe')
  const compiler = join(process.env.SystemRoot || 'C:/Windows', 'Microsoft.NET/Framework64/v4.0.30319/csc.exe')
  const compiled = spawnSync(compiler, ['/nologo', '/target:exe', '/platform:x64', '/reference:System.Web.Extensions.dll', `/out:${host}`, resolve('build/virtual/virtual-host.cs')], { encoding: 'utf8', windowsHide: true })
  assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr)
  const tested = spawnSync(host, ['--selftest'], { encoding: 'utf8', windowsHide: true, timeout: 10000 })
  assert.equal(tested.status, 0, tested.stdout + tested.stderr)
  assert.match(tested.stdout, /rumble conversion\/layout/)
  console.log('Native virtual controller: feedback delivery, duplicate suppression, stop release, wrong-device rejection, output failure and precision passed. No device APIs called.')
} finally {
  rmSync(folder, { recursive: true, force: true })
}
