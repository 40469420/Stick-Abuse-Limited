import { useEffect, useState } from 'react'
import { BannerArtwork } from './BannerArtwork'

const RELEASES = 'https://github.com/40469420/Stick-Abuse-Limited/releases/latest'
const API = 'https://api.github.com/repos/40469420/Stick-Abuse-Limited/releases/latest'

export function DownloadBanner({ playing }: { playing: boolean }) {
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
      <BannerArtwork product="stick-abuse" playing={playing} />
    </a>
    <a className="overlay-ad-banner" href={overlayDownload} aria-label="Download the latest Gamepad Overlay installer — OBS Controller Plugin">
      <BannerArtwork product="gamepad-overlay" playing={playing} />
    </a>
    <a className="aimshift-banner" href="https://alc.adderall.pro/" target="_blank" rel="noopener noreferrer" aria-label="Open ALC Aimshift, the Apex Legends sensitivity calculator (new tab)">
      <BannerArtwork product="aimshift" playing={playing} />
    </a>
  </section>
}
