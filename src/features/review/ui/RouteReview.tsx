import type {CSSProperties} from 'react'
import type {RouteStep} from '../../../shared/document'
import {seamEvents} from '../lib/frames'
import {faceName} from '../model/face'
import {buildFrameIndex, segmentFrames, verdictMeta, type FusedSegment} from '../../inspect'

export function RouteReview({history,index,setIndex,playing,play,fused}:{
  history:RouteStep[]
  index:number|null
  setIndex:(frame:number|null)=>void
  playing:boolean
  play:()=>void
  fused?:FusedSegment[]
}) {
  const frameIndex=buildFrameIndex(history)
  return <section className="replay"><div className="replayHeader"><h2>路线回看 · 证据叠加</h2>
    <div><button disabled={!history.length} onClick={play}>{playing?'暂停回放':'播放路线'}</button>
    <button disabled={index===null} onClick={()=>setIndex(null)}>返回当前</button></div></div>
    <label><span>{index??history.length} / {history.length}</span><input aria-label="回放步序" type="range" min="0" max={Math.max(1,history.length)} value={index??history.length} disabled={!history.length} onChange={e=>setIndex(+e.target.value)}/></label>
    {fused && <div className="evidenceChips" aria-label="按物理栏段合并的两趟证据">
      {fused.map(segment=>{
        const frames=segmentFrames(segment,frameIndex)
        const meta=verdictMeta[segment.verdict]
        const jump=(frame?:number)=>{if(frame) setIndex(frame)}
        return <div className="chip" key={segment.id} data-verdict={segment.verdict} style={{'--chip':meta.color} as CSSProperties}>
          <span className="chipTitle">{segment.id} <i style={{color:meta.color}}>{meta.label}</i></span>
          <span className="chipFrames">
            <button disabled={!frames.cw} onClick={()=>jump(frames.cw)}>顺行 {frames.cw?`第${frames.cw}步`:'未经过'}</button>
            <button disabled={!frames.ccw} onClick={()=>jump(frames.ccw)}>逆行 {frames.ccw?`第${frames.ccw}步`:'未经过'}</button>
          </span>
        </div>
      })}
    </div>}
    <div className="crossings">{seamEvents(history).map(({index,step})=><button key={index} onClick={()=>setIndex(index)}>第 {index} 步 · {faceName(step.from.facing)} → {faceName(step.to.facing)}</button>)}
    {!history.some(step=>step.seam)&&<small>穿过接缝后可核对两侧朝向</small>}</div>
  </section>
}
