import { useEffect, useState } from 'react'
import { OverlayAdArtwork } from './OverlayAdArtwork'
import stickIcon from './assets/app-icon.png'

const RELEASES = 'https://github.com/40469420/Stick-Abuse-Limited/releases/latest'
const API = 'https://api.github.com/repos/40469420/Stick-Abuse-Limited/releases/latest'

export function DownloadBanner() {
  const [download, setDownload] = useState(RELEASES)
  const [overlayDownload, setOverlayDownload] = useState('https://github.com/40469420/gamepad-overlay/releases/latest')
  useEffect(() => {
    const controller = new AbortController()
    void fetch(API, { signal: controller.signal }).then(async response => {
      if (!response.ok) return
      const release = await response.json()
      const asset = release.assets?.find((item: { name: string; browser_download_url: string }) => /^Stick-Abuse-Limited-setup-.*\.exe$/i.test(item.name))
      if (asset?.browser_download_url?.startsWith('https://github.com/40469420/Stick-Abuse-Limited/releases/download/')) setDownload(asset.browser_download_url)
    }).catch(() => undefined)
    void fetch('https://api.github.com/repos/40469420/gamepad-overlay/releases/latest', { signal: controller.signal }).then(async response => {
      if (!response.ok) return
      const release = await response.json()
      const asset = release.assets?.find((item: { name: string; browser_download_url: string }) => /^gamepad-overlay-.*-setup\.exe$/i.test(item.name))
      if (asset?.browser_download_url?.startsWith('https://github.com/40469420/gamepad-overlay/releases/download/')) setOverlayDownload(asset.browser_download_url)
    }).catch(() => undefined)
    return () => controller.abort()
  }, [])
  return <div className="website-downloads">
    <a className="desktop-download-banner" href={download} aria-label="Download Stick Abuse for Windows">
      <img src={stickIcon} alt="" />
      <span className="stick-promo">
        <span className="stick-platform"><svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z"/></svg>Windows desktop app</span>
        <strong>Stick Abuse</strong>
        <span className="stick-cta">Download Stick Abuse <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M10 2v11m-5-5 5 5 5-5M3 14v3h14v-3"/></svg></span>
      </span>
    </a>
    <a className="overlay-ad-banner" href={overlayDownload} aria-label="Download the latest Gamepad Overlay installer — OBS Controller Plugin">
      <OverlayAdArtwork />
    </a>
  </div>
}
