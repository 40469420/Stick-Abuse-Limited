import { useEffect, useState } from 'react'
import { OverlayAdArtwork } from './OverlayAdArtwork'
import stickIcon from './assets/app-icon.png'
import aimshiftDesktop from './assets/aimshift/desktop.webp'
import aimshiftMobile from './assets/aimshift/mobile.webp'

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
  return <section className="website-downloads" aria-label="Controller software">
    <a className="desktop-download-banner" href={download} aria-label="Download Stick Abuse for Windows">
      <span className="stick-promo">
        <span className="stick-platform"><svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z"/></svg>Windows desktop app</span>
        <strong>Stick Abuse</strong>
        <span>Controller tuning &amp; profiles</span>
      </span>
      <img src={stickIcon} alt="" />
      <span className="stick-action">
        <span className="stick-cta">Download now</span>
        <span>Free for Windows x64</span>
      </span>
    </a>
    <a className="overlay-ad-banner" href={overlayDownload} aria-label="Download the latest Gamepad Overlay installer — OBS Controller Plugin">
      <OverlayAdArtwork />
    </a>
    <a className="aimshift-banner" href="https://alc.adderall.pro/" target="_blank" rel="noopener noreferrer" aria-label="Open ALC Aimshift, the Apex Legends sensitivity calculator (new tab)">
      <picture>
        <source media="(max-width: 980px)" srcSet={aimshiftMobile} />
        <img src={aimshiftDesktop} width="1440" height="288" alt="ALC Aimshift. Fine-tune your Apex Legends controller sensitivity." />
      </picture>
    </a>
  </section>
}
