import { stick, type Profile } from '@shared/profile'
import { SignalArt } from './SignalArt'
import { ControllerPreview } from './ControllerPreview'

export const tuningPages = [
  ['overview','Overview','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['live','Live inputs','M2 12h5l3-8 4 16 3-8h5'],
  ['sticks','Sticks','M6 20h12M12 16V9M8 5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M6 14c-7 5 19 5 12 0'],
  ['curves','Curves','M3 20C4 4 18 20 21 4M3 4v16h18'],
  ['triggers','Triggers','M5 17V8q0-4 4-4h7q4 0 4 5v2c-7 0-7 9-12 9q-3 0-3-3Z'],
  ['gyro','Gyro','M3 12a9 4 0 1 0 18 0a9 4 0 1 0-18 0M12 3a4 9 0 1 0 0 18a4 9 0 1 0 0-18'],
  ['device','Device','M6 4h12v16H6zM9 8h6M11 16h2'],
  ['advanced','Advanced','M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11M9 4v4h4V4zM15 10v4h4v-4zM6 16v4h4v-4z']
] as const
export type TuningPage = typeof tuningPages[number][0]

type Props = {
  profile: Profile; model: string; rate:number; resolution:string
  firmware?:string; running?:number; slot:number; original:boolean
  open:(page:TuningPage,side?:number)=>void
}

export function TuningOverview({profile,model,rate,resolution,firmware,running,slot,original,open}:Props) {
  return <section className="tune-overview">
    <div className="overview-top">
      <div className="card tune-device">
        <SignalArt/><div className="tune-kicker"><i/> Connected</div>
        <h3>{model}</h3>
        <div className="device-numbers">
          <div><span>Polling target</span><b>{rate ? rate.toLocaleString() : '—'} <small>Hz</small></b></div>
          <div title={resolution}><span>Stick resolution</span><b>{resolution.split(' · ')[0]}</b></div>
        </div>
        <dl><dt>Firmware</dt><dd>{firmware || 'Unavailable'}</dd>
          <dt>Active profile</dt><dd>{running ? 'P'+running : 'Unknown'}{running && running!==slot ? ' · editing another slot' : ''}</dd></dl>
        <button className="btn ghost" onClick={()=>open('device')}>Device settings <span>↗</span></button>
      </div>
      <ControllerPreview originalAvailable={original} open={()=>open('live')}/>
    </div>
    <div className="tune-section"><h3>Stick response</h3><span>Five stored points per stick</span></div>
    <div className="overview-pair">{profile.sticks.map((packet,side)=>{
      const range=stick.deadzone(packet)
      const line=stick.curve(packet).map(p=>p.x+','+(255-p.y)).join(' ')
      const enabled=stick.enabled(packet)
      return <article className="card tune-stick" key={side}>
        <div className="tune-section"><h3>{side?'Right':'Left'} stick</h3><span>{enabled?stick.squareGate(packet)?'Square gate':'Round gate':'Bypass requested'}</span></div>
        <div className="tune-mini">
          <div><span>Input range</span><strong>{range.begin/10}% – {range.end/10}%</strong>
            <span>Output range</span><strong>{range.beginAnti/10}% – {range.endAnti/10}%</strong></div>
          <svg viewBox="0 0 255 255" preserveAspectRatio="none" role="img" aria-label="Stored response points">
            <path d="M0 255L255 0" stroke="var(--text-3)" strokeDasharray="5 6"/>
            <polygon points={'0,255 '+line+' 255,255'} fill="currentColor" opacity=".09"/>
            <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
            {stick.curve(packet).map((p,i)=><circle key={i} cx={p.x} cy={255-p.y} r="5" fill="var(--bg-1)" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"/>)}
          </svg>
        </div>
        <div className="row wrap"><button className="btn ghost sm" onClick={()=>open('sticks',side)}>Tune stick</button>
          <button className="btn ghost sm" onClick={()=>open('curves',side)}>Edit curve ↗</button></div>
      </article>
    })}</div>
  </section>
}
