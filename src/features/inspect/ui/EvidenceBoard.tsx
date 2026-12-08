import type {BaselineEstimate} from '../lib/fusion'
import {passMeta, verdictMeta, type FusedSegment} from '../model/segment'

function readingCell(segment: FusedSegment, pass: 'cw' | 'ccw') {
  const sample = pass === 'cw' ? segment.cw : segment.ccw
  const baseline = pass === 'cw' ? segment.bcw : segment.bccw
  return (
    <div className="passCell">
      <small>{passMeta[pass].label} · {sample.logger}</small>
      <strong>{sample.reading >= 0 ? '+' : ''}{sample.reading.toFixed(2)}°</strong>
      <span>基准 {baseline >= 0 ? '+' : ''}{baseline.toFixed(2)}°</span>
    </div>
  )
}

export function EvidenceBoard({fused, baseline, onLocate}: {
  fused: FusedSegment[]
  baseline: BaselineEstimate
  onLocate?: (column: number, lane: number) => void
}) {
  const judged = fused.filter((s) => !s.holdout)
  return (
    <section className="evidence" aria-label="倾斜证据合并">
      <div className="evidenceHead">
        <h2>倾斜证据 <span>{judged.length} 个栏段 · 两趟相反方向合并</span></h2>
        <p className="baselineLine">
          每趟基准偏移（鲁棒估计，内点 {baseline.inliers.length}/{judged.length}）：
          <b> 顺行 b<sub>cw</sub> {baseline.bcw >= 0 ? '+' : ''}{baseline.bcw.toFixed(2)}°</b>
          <b> 逆行 b<sub>ccw</sub> {baseline.bccw >= 0 ? '+' : ''}{baseline.bccw.toFixed(2)}°</b>
        </p>
      </div>
      <div className="evidenceGrid">
        {fused.map((segment) => {
          const meta = verdictMeta[segment.verdict]
          return (
            <article key={segment.id} className="evidenceCard" data-verdict={segment.verdict}>
              <header>
                <div><strong>{segment.id}</strong><span>{segment.name}</span></div>
                <span className="verdictTag" style={{color: meta.color, borderColor: meta.color}}>{meta.label}</span>
              </header>
              <div className="passRow">
                {readingCell(segment, 'cw')}
                <i className="flip">接缝翻转 →</i>
                {readingCell(segment, 'ccw')}
              </div>
              {segment.verdict === 'holdout' ? (
                <p className="modelLine muted">盲样不参与基准估计与判定，见复测面板</p>
              ) : (
                <>
                  <p className="tiltLine">合并倾角 <b style={{color: meta.color}}>t̂ {segment.tHat >= 0 ? '+' : ''}{segment.tHat.toFixed(2)}°</b></p>
                  <p className="modelLine">松动模型残差 {segment.looseResid.toFixed(2)}° · 偏置模型残差 {segment.biasResid.toFixed(2)}°</p>
                  <p className="hintLine">{meta.hint}</p>
                </>
              )}
              {!segment.holdout && onLocate && (
                <button className="locateBtn" onClick={() => onLocate(segment.column, segment.edgeLane)}>在环带上定位</button>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
