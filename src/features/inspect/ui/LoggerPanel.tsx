import type {LoggerState} from '../model/useInspection'

const phaseLabel = {vehicle: '挂车辆 · 车轴', rail: '挂栏杆 · 栏杆轴', stored: '收纳'} as const

export function LoggerPanel({loggers}: {loggers: LoggerState[]}) {
  return (
    <section className="loggerPanel">
      <h2>可移除倾斜记录器 <span>{loggers.length} 枚 · 装上即校零</span></h2>
      {loggers.map((logger) => (
        <div className="loggerRow" key={logger.id} data-phase={logger.phase}>
          <strong>{logger.id}</strong>
          <div>
            <span className="phaseTag">{phaseLabel[logger.phase]}</span>
            <small>{logger.note}</small>
          </div>
          <i className="zeroDot" title={logger.zeroed ? '已校零' : '未校零'} data-zeroed={logger.zeroed} />
        </div>
      ))}
    </section>
  )
}
