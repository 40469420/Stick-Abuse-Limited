import { stick, type Packet } from './profile'
import { fit } from './curve-editor'
/** Stages the hardware curve in the existing working packet; never performs I/O. */
export function stageCurve(packet:Packet,design:Array<{x:number;y:number}>,smooth:boolean):void {
 const points=fit(design,smooth)
 stick.setCurve(packet,points);stick.markCurveIdentity(packet)
}
