import { useEffect, useState } from 'react'
import overlayBanner from './assets/gamepad-overlay-ad-banner.gif'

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
    <a className="desktop-download-banner" href={download}>
    <strong>DOWNLOAD FOR FULL FEATURES <span aria-hidden="true">↓</span></strong>
    <span>Get the latest Windows desktop app</span>
    </a>
    <a className="overlay-ad-banner" href={overlayDownload} aria-label="Download the latest Gamepad Overlay installer — OBS Controller Plugin">
      <img src={overlayBanner} width="1081" height="323" alt="OBS Controller Plugin — Download Now" />
    </a>
  </div>
}
