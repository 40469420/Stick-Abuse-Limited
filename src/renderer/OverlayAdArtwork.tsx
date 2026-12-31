import { useEffect, useState } from 'react'
import desktopVideo from './assets/gamepad-overlay/desktop.mp4'
import mobileVideo from './assets/gamepad-overlay/mobile.mp4'
import desktopPoster from './assets/gamepad-overlay/desktop.webp'
import mobilePoster from './assets/gamepad-overlay/mobile.webp'

export function OverlayAdArtwork(): JSX.Element {
  const [mobile, setMobile] = useState(false)
  const [animate, setAnimate] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [missingPoster, setMissingPoster] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const narrow = window.matchMedia('(max-width: 700px)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = (): void => {
      setMobile(narrow.matches); setAnimate(!reduced.matches); setLoaded(false); setFailed(false)
    }
    update()
    narrow.addEventListener('change', update); reduced.addEventListener('change', update)
    return () => { narrow.removeEventListener('change', update); reduced.removeEventListener('change', update) }
  }, [])
  return <span className="overlay-ad-artwork">
    {missingPoster && !loaded && <span className="overlay-ad-backup"><strong>Gamepad Overlay</strong><span>OBS Studio plugin ↗</span></span>}
    <picture hidden={missingPoster}>
      <source media="(max-width: 700px)" srcSet={mobilePoster} />
      <img onError={()=>setMissingPoster(true)} onLoad={()=>setMissingPoster(false)} src={desktopPoster} width="1440" height="288" alt="Gamepad Overlay for OBS Studio. Xbox and PlayStation layouts. Download now for Windows." />
    </picture>
    {animate && !failed && <video key={mobile ? 'mobile' : 'desktop'} src={mobile ? mobileVideo : desktopVideo} muted autoPlay loop playsInline aria-hidden="true" className={loaded ? 'loaded' : ''} onLoadedData={() => setLoaded(true)} onError={() => setFailed(true)} />}
  </span>
}
