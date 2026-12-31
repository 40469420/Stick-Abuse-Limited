// Run with node scripts/ui-parity.mjs <other checkout> before shipping either build.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const here=resolve(dirname(fileURLToPath(import.meta.url)), '..')
if(!process.argv[2]) throw Error('Pass the path to the other Stick Abuse checkout')
const other=resolve(process.argv[2])
if(here===other) throw Error('Compare two different checkouts')
function list(root){
  const base=join(root,'src/renderer')
  return readdirSync(base,{recursive:true,withFileTypes:true})
    .filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(base.length+1))
}
const changed=[]
for(const name of new Set([...list(here),...list(other)])){
  const read=root=>{
    const bytes=readFileSync(join(root,'src/renderer',name))
    return /\.(tsx?|css|html)$/.test(name)?Buffer.from(bytes.toString().replaceAll('\r\n','\n')):bytes
  }
  try{if(!read(here).equals(read(other)))changed.push(name)}
  catch(e){if(e.code!=='ENOENT')throw e;changed.push(name)}
}
if(changed.length)throw Error('Desktop and web UI differ in '+changed.join(', '))
console.log('Renderer source, styles and artwork match.')
