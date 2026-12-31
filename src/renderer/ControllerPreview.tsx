import {usePreviewSample} from './TuningPreviews'
import {sensorWords,signedAxis} from '@shared/ui-preview'

export function ControllerPreview({originalAvailable,open}:{originalAvailable:boolean;open:()=>void}):JSX.Element {
  const sample=usePreviewSample()
  const raw=originalAvailable ? sample?.centerRaw : null
  const imu=originalAvailable && sample?.imuBytes ? sensorWords(sample.imuBytes) : []
  const keys=originalAvailable ? sample?.recordKeys : null
  const labels:Record<number,string>={1:'↑',2:'↓',3:'←',4:'→',5:'LB',6:'RB',7:'LS',8:'RS',9:'A',10:'B',11:'X',12:'Y',13:'Home',14:'View',15:'Menu',16:'Capture',17:'L4',18:'R4',31:'L5',32:'R5',40:'↖',41:'↗',42:'↙',43:'↘'}
  const pressed=keys?.filter(k=>k!==0).map(k=>labels[k]??'Key '+k)
  const pair=(x:number,y:number)=>x.toFixed(3)+' / '+y.toFixed(3)
  return <section className="card live-readings" aria-label="Live inputs">
    <div className="tune-section"><h3>Live inputs</h3>
      <span style={{color:sample?'var(--good)':undefined}}>{sample?'Receiving data':'Waiting for input reports'}</span>
    </div>
    <table className="tbl">
      <thead><tr><th>Control</th><th>Left</th><th>Right</th></tr></thead>
      <tbody>
        {originalAvailable && <tr><th>Original X / Y</th><td>{raw?pair(raw.lx,raw.ly):'—'}</td><td>{raw?pair(raw.rx,raw.ry):'—'}</td></tr>}
        <tr><th>Output X / Y</th><td>{sample?pair(signedAxis(sample.lx),signedAxis(sample.ly)):'—'}</td><td>{sample?pair(signedAxis(sample.rx),signedAxis(sample.ry)):'—'}</td></tr>
        <tr><th>Trigger</th>{[sample?.lt,sample?.rt].map((value,i)=><td key={i}>
          {value===undefined?'—':(value/2.55).toFixed(1)+'%'}
          <div className="live-level" aria-hidden="true"><span style={{width:((value??0)/255*100)+'%'}}/></div>
        </td>)}</tr>
      </tbody>
    </table>
    {originalAvailable && <>
      <div className="row spread wrap"><span>Buttons pressed</span><strong>{pressed?.join(' · ') || (keys?'None':'—')}</strong></div>
      <details><summary>Motion sensors</summary>
        <p>Gyro XYZ · {imu.length?imu.slice(0,3).join(' / '):'—'}</p>
        <p>Accelerometer XYZ · {imu.length?imu.slice(3).join(' / '):'—'}</p>
        <small>Raw sensor counts</small>
      </details>
    </>}
    <button className="btn ghost sm" onClick={open}>Open input monitor ↗</button>
  </section>
}
