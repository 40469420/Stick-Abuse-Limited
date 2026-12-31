import { OverlayAdArtwork } from './OverlayAdArtwork'
import { api, isWebVersion } from './api'
import stickIcon from './assets/app-icon.png'

function openProject(event: React.MouseEvent<HTMLAnchorElement>) {
  if (isWebVersion()) return
  event.preventDefault()
  void api().openExternal(event.currentTarget.href)
}

export function DownloadBanner() {
  return <div className="website-downloads">
    <a className="desktop-download-banner" href="https://repo.adderall.pro/projects/stick-abuse/" target="_blank" rel="noopener noreferrer" onClick={openProject} aria-label="Stick Abuse project and Windows downloads">
      <img src={stickIcon} alt="" />
      <span className="stick-promo">
        <span className="stick-platform"><svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z"/></svg>Windows desktop app</span>
        <strong>Stick Abuse</strong>
        <span className="stick-cta">Download Stick Abuse <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M10 2v11m-5-5 5 5 5-5M3 14v3h14v-3"/></svg></span>
      </span>
    </a>
    <a className="overlay-ad-banner" href="https://repo.adderall.pro/projects/gamepad-overlay/" target="_blank" rel="noopener noreferrer" onClick={openProject} aria-label="Gamepad Overlay project and Windows downloads">
      <OverlayAdArtwork />
    </a>
  </div>
}
