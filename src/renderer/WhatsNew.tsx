import { useEffect, useRef } from 'react'
import { version, build } from '../../package.json'
import notes from '../../RELEASE-NOTES.md?raw'
import { SignalArt } from './SignalArt'

const versionKey = 'sticklabs.changelog.' + version

export function shouldShowChanges(): boolean {
  try { return localStorage.getItem(versionKey) !== 'seen' }
  catch { return true }
}

export function rememberVersion(): void {
  try { localStorage.setItem(versionKey, 'seen') } catch { /* Storage may be blocked. */ }
}

// Use the same release copy as GitHub. Only headings and bullet lists need special styling.
const [headline, ...blocks] = notes.trim().split(/\r?\n\s*\r?\n/)

export function WhatsNew({ dismiss }: { dismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog className="release-dialog" aria-labelledby="release-heading" ref={ref}
      onCancel={dismiss} onKeyDown={event => event.stopPropagation()}>
      <header>
        <SignalArt />
        <span className="tune-kicker">WHAT’S NEW</span>
        <h2 id="release-heading">Stick Abuse {build.releaseInfo.releaseName.replace(/^Stick Abuse\s+/i, '')}</h2>
        <button type="button" className="btn ghost" aria-label="Close changelog" onClick={dismiss}>×</button>
      </header>
      <div className="release-copy">
        <p>{headline}</p>
        {blocks.map((block, index) => {
          if (block.startsWith('## ')) return <h3 key={index}>{block.slice(3)}</h3>
          if (block.startsWith('- ')) return <ul key={index}>
            {block.split(/\r?\n- /).map((line, i) => <li key={i}>{line.replace(/^- /, '')}</li>)}
          </ul>
          return <p key={index}>{block}</p>
        })}
      </div>
      <footer>
        <span>Version {version}</span>
        <button type="button" className="btn primary" onClick={dismiss}>Got it</button>
      </footer>
    </dialog>
  )
}
