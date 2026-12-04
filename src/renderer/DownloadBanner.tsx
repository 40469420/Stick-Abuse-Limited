import { useEffect, useState } from 'react'

const RELEASES = 'https://github.com/40469420/Stick-Abuse-Limited/releases/latest'
const API = 'https://api.github.com/repos/40469420/Stick-Abuse-Limited/releases/latest'

export function DownloadBanner() {
  const [download, setDownload] = useState(RELEASES)
  useEffect(() => {
    const controller = new AbortController()
    void fetch(API, { signal: controller.signal }).then(async response => {
      if (!response.ok) return
      const release = await response.json()
      const asset = release.assets?.find((item: { name: string; browser_download_url: string }) => /^Stick-Abuse-Limited-setup-.*\.exe$/i.test(item.name))
      if (asset?.browser_download_url?.startsWith('https://github.com/40469420/Stick-Abuse-Limited/releases/download/')) setDownload(asset.browser_download_url)
    }).catch(() => undefined)
    return () => controller.abort()
  }, [])
  return <a className="desktop-download-banner" href={download}>
    <strong>DOWNLOAD FOR FULL FEATURES <span aria-hidden="true">↓</span></strong>
    <span>Get the latest Windows desktop app</span>
  </a>
}
