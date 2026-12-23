import { useEffect, useRef, useState } from 'react'
import stickVideo from './assets/stick-abuse/desktop.mp4'
import stickMobileVideo from './assets/stick-abuse/mobile.mp4'
import stickPoster from './assets/stick-abuse/desktop.webp'
import stickMobilePoster from './assets/stick-abuse/mobile.webp'
import overlayVideo from './assets/gamepad-overlay/desktop.mp4'
import overlayMobileVideo from './assets/gamepad-overlay/mobile.mp4'
import overlayPoster from './assets/gamepad-overlay/desktop.webp'
import overlayMobilePoster from './assets/gamepad-overlay/mobile.webp'
import aimshiftVideo from './assets/aimshift/desktop.mp4'
import aimshiftMobileVideo from './assets/aimshift/mobile.mp4'
import aimshiftPoster from './assets/aimshift/desktop.webp'
import aimshiftMobilePoster from './assets/aimshift/mobile.webp'

const banners = {
  'stick-abuse': { desktop: [stickPoster, stickVideo], mobile: [stickMobilePoster, stickMobileVideo] },
  'gamepad-overlay': { desktop: [overlayPoster, overlayVideo], mobile: [overlayMobilePoster, overlayMobileVideo] },
  aimshift: { desktop: [aimshiftPoster, aimshiftVideo], mobile: [aimshiftMobilePoster, aimshiftMobileVideo] }
} as const

// The surrounding link supplies the accessible name. Retain the artwork if
// autoplay is unavailable, the video fails, or motion is disabled at entry.
export function BannerArtwork({ product, playing }: { product: keyof typeof banners; playing: boolean }): JSX.Element {
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 980px)').matches)
  const [poster, movie] = banners[product][mobile ? 'mobile' : 'desktop']
  const [active, setActive] = useState('')
  const [started, setStarted] = useState(playing)
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 980px)')
    const update = (): void => { setMobile(media.matches); setActive('') }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (playing && !started) { setStarted(true); return }
    const el = video.current
    if (!el) return
    if (!playing) el.pause()
    else void el.play().catch(() => { if (video.current === el && el.paused) setActive('') })
  }, [movie, playing, started])
  return <span className="banner-artwork" aria-hidden="true">
    <img src={poster} alt="" />
    {started && <video ref={video} key={movie} src={movie} loop muted playsInline
      className={active === movie ? 'loaded' : ''}
      onPlaying={() => setActive(movie)} onError={() => setActive('')} />}
  </span>
}
