import {laneName, type LaneClosure} from '../lib/closures'
import type {FusedSegment} from '../model/segment'

export function ClosurePanel({closures, fused}: {closures: LaneClosure[]; fused: FusedSegment[]}) {
  const loose = fused.filter((s) => s.verdict === 'loose').length
  const ambiguous = fused.filter((s) => s.verdict === 'ambiguous').length
  return (
    <section className="closurePanel">
      <h2>临时车道关闭 <span>仅确认松动触发</span></h2>
      {closures.length === 0 ? (
        <p className="emptyLine">当前无确认松动栏段，无需关闭车道。</p>
      ) : (
        <ul className="closureList">
          {closures.map((closure) => (
            <li key={closure.lane}>
              <b>{laneName(closure.lane)}车道</b>
              <span>{closure.columns.map((column) => `${String(column + 1).padStart(2, '0')} 区`).join('、')}</span>
              <small>关联栏段 {closure.segmentIds.join('、')}</small>
            </li>
          ))}
        </ul>
      )}
      <p className="decisionNote">
        确认松动 <b>{loose}</b> 处已建议关闭；并存（松动/偏置双解释）<b>{ambiguous}</b> 处保留观察、暂不扩大关闭范围。
      </p>
    </section>
  )
}
