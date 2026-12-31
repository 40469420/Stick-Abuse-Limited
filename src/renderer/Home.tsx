import { DownloadBanner } from './DownloadBanner'
import { SignalArt } from './SignalArt'
import { tuningPages, type TuningPage } from './TuningOverview'

export function Home({ device, firmware, profile, open, presets, showChanges }: {
  device?: string
  firmware?: string
  profile?: number
  open: (page:TuningPage)=>void
  presets: ()=>void
  showChanges: () => void
}) {
  const actions = [
    ['curves','Response curves','Edit the five stored points for each stick.'],
    ['live','Live inputs','Inspect movement and trigger travel.'],
    ['profiles','Preset library','Organize, share and import profiles.']
  ] as const
  return <div className="studio-home">
    <section className="card home-mast">
      <SignalArt/>
      <span className="tune-kicker">{device?'Connected controller':'Stick Abuse'}</span>
      <h3>{device || 'Controller studio'}</h3>
      <p>{device ? [firmware && 'Firmware '+firmware, profile && 'Active profile P'+profile].filter(Boolean).join('   ·   ') || 'Connected' : 'Connect a controller to tune your sticks or browse saved presets.'}</p>
      <div className="home-buttons">
        <button className="btn primary" onClick={()=>open('overview')}>{device?'Open tuning':'Set up controller'} ↗</button>
        <button type="button" className="btn ghost" aria-haspopup="dialog" onClick={showChanges}>What’s new</button>
      </div>
    </section>
    <div className="home-actions">
      {actions.map(([id,title,copy])=><button key={id} className="card" onClick={id==='profiles'?presets:()=>open(id)} disabled={!device&&id!=='profiles'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={id==='profiles'?'M3 7V4h7l2 3h9v13H3z':tuningPages.find(item=>item[0]===id)?.[2]}/></svg>
        <strong>{title}</strong><span>{copy}</span>
      </button>)}
    </div>
    <DownloadBanner/>
  </div>
}
