import {useMemo, useState} from 'react'
import {BandMap,boxes,budget,gates} from '../features/band'
import {GateList} from '../features/gates'
import {Manifest,routeStatus} from '../features/mail'
import {faceName,RouteReview} from '../features/review'
import {WalkControls} from '../features/walk'
import {
  buildOverlayCells, ClosurePanel, EvidenceBoard, LoggerPanel, planClosures, RetestPanel, useInspection,
} from '../features/inspect'
import {useRoute} from './useRoute'
export function Workspace() {
  const session=useRoute()
  const {route,view,index,spend}=session
  const status=routeStatus(view.delivered.length,boxes.length,view.spent,budget)
  const disabled=index!==null||status!=='配送中'
  const inspection=useInspection()
  const closures=useMemo(()=>planClosures(inspection.fused),[inspection.fused])
  const overlayCells=useMemo(()=>buildOverlayCells(inspection.fused,closures),[inspection.fused,closures])
  const [focusColumn,setFocusColumn]=useState<number|null>(null)
  return <main className="workspace">
    <header className="mast"><div><span className="subtitle">外缘路况巡检 / RAIL TILT SURVEY</span><h1>栏杆松动判定</h1></div><button onClick={session.reset}>重开邮路</button></header>
    <div className="board">
      <div className="mapColumn"><BandMap pose={view.pose} route={view.history} delivered={view.delivered} overlay={overlayCells} focusColumn={focusColumn}/>
        <div className="walkBar"><div><b>{String(view.pose.column+1).padStart(2,'0')} 区 · {['外侧','中央','内侧'][view.pose.lane+1]}</b><small data-facing={view.pose.facing}>{faceName(view.pose.facing)}</small></div>
          <p aria-live="polite">{view.history.at(-1)?.message || (view.history.at(-1)?.seam?'通过扭转接缝，朝向和车道已翻转':'用方向键行走，空格投信；环带上叠加倾斜证据')}</p>
          <WalkControls spend={spend} disabled={disabled}/>
        </div>
      </div>
      <aside>
        <LoggerPanel loggers={inspection.loggers}/>
        <ClosurePanel closures={closures} fused={inspection.fused}/>
        <Manifest boxes={boxes} delivered={view.delivered} post={()=>spend('mail')} disabled={disabled}/>
        <GateList gates={gates} delivered={view.delivered}/>
      </aside>
    </div>
    <EvidenceBoard fused={inspection.fused} baseline={inspection.baseline} onLocate={(column)=>setFocusColumn(column)}/>
    <RetestPanel retest={inspection.retest} onRun={inspection.runRetest} onReset={inspection.resetRetest} disabled={disabled}/>
    <RouteReview history={route.history} index={index} setIndex={session.setIndex} playing={session.playing} play={session.play} fused={inspection.fused}/>
  </main>
}
