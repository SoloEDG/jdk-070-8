import {railSegments} from '../model/dataset'
import type {RetestResult} from '../model/segment'

export function RetestPanel({retest, onRun, onReset, disabled}: {
  retest: RetestResult | null
  onRun: () => void
  onReset: () => void
  disabled: boolean
}) {
  const holdout = railSegments.find((s) => s.holdout)!
  return (
    <section className="retestPanel">
      <h2>盲样复测 <span>{holdout.id} · {holdout.name} · 未参与判断</span></h2>
      <p className="retestNote">
        摘下记录器挂到该栏杆后改用<b>栏杆本地轴</b>。真松动时栏杆轴两趟符号一致；这与车轴上“过接缝翻转、两趟相反”形成对照。
      </p>
      {!retest ? (
        <button className="retestBtn" disabled={disabled} onClick={onRun}>在 {holdout.id} 挂表复测</button>
      ) : (
        <div className="retestResult" data-agree={retest.agree}>
          <div className="retestReadings">
            <div><small>顺行 · 栏杆轴</small><strong>{fmt(retest.railCw)}</strong><span>挂表重新校零，无车轴基准</span></div>
            <div><small>逆行 · 栏杆轴</small><strong>{fmt(retest.railCcw)}</strong><span>挂表重新校零，无车轴基准</span></div>
          </div>
          <p className="retestVerdict">
            {retest.agree ? '两趟符号一致 → 复测确认该栏段松动，可据此安排关闭' : '两趟符号不一致 → 更像基准偏置，栏杆稳固'}
          </p>
          <p className="retestEstimate">栏杆轴独立倾角估计 t ≈ {fmt(retest.tEstimate)}（结论未用于上方判定，仅盲样留档）</p>
          <button className="ghostBtn" onClick={onReset}>收回记录器</button>
        </div>
      )}
    </section>
  )
}

const fmt = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}°`
