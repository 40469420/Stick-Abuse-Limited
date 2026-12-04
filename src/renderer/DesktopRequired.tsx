import { api } from './api'
import { FIRMWARE_IMAGES } from '@shared/firmware'
export const WEB_DESKTOP_PAGES = new Set(['rc', 'calibrate', 'lab', 'firmware', 'steam', 'marius', 'simulated'])
export function DesktopRequired({ page }: { page?: string }): JSX.Element {
  return <section className="card stack"><h3>Available in the desktop app</h3><p className="hint">{page === 'simulated' ? 'Simulated-controller playback, PC macros and rumble forwarding use Windows drivers. Download Stick Abuse 4.0 to use them.' : 'This tool uses local desktop services that a browser cannot provide.'}</p>
    {page === 'firmware' && <><p className="hint">The desktop app includes these controller firmware versions. Receiver firmware is excluded.</p><div className="row wrap">{FIRMWARE_IMAGES.filter(image => image.variant === 'Key').map(image => <span className="pill" key={`${image.modelId}:${image.version}`}>{image.modelId === 'T3CE' ? 'Tarantula 8K' : 'G7 Pro 8K'} · {image.version}</span>)}</div></>}
    <button className="btn primary" style={{ alignSelf: 'flex-start' }} onClick={() => void api().openExternal('https://github.com/40469420/Stick-Abuse-Limited/releases/latest')}>Download Stick Abuse for Windows</button>
  </section>
}
