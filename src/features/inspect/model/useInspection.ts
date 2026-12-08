import {useMemo, useState} from 'react'
import {buildRetestSamples, buildSamples, loggerIds, passBias, railSegments} from '../model/dataset'
import {estimateBaselines, fuseSegments, type BaselineEstimate} from '../lib/fusion'
import {evaluateRetest} from '../lib/retest'
import type {RetestResult} from '../model/segment'

export type LoggerPhase = 'vehicle' | 'rail' | 'stored'
export interface LoggerState {id: string; phase: LoggerPhase; zeroed: boolean; note: string}

const initialLoggers = (): LoggerState[] => [
  {id: 'L1', phase: 'vehicle', zeroed: true, note: '顺/逆行趟车轴采读，过接缝随车辆翻转'},
  {id: 'L2', phase: 'vehicle', zeroed: true, note: '复测时摘下、改用栏杆本地轴'},
  {id: 'L3', phase: 'vehicle', zeroed: true, note: '顺/逆行趟车轴采读，过接缝随车辆翻转'},
]

export function useInspection() {
  const samples = useMemo(() => buildSamples(), [])
  const retestSamples = useMemo(() => buildRetestSamples(), [])
  const baseline: BaselineEstimate = useMemo(() => estimateBaselines(samples), [samples])
  const fused = useMemo(() => fuseSegments(samples, baseline), [samples, baseline])
  const [retest, setRetest] = useState<RetestResult | null>(null)
  const [loggers, setLoggers] = useState<LoggerState[]>(initialLoggers)

  const runRetest = () => {
    if (retest) return
    setLoggers((prev) =>
      prev.map((logger) =>
        logger.id === 'L2' ? {...logger, phase: 'rail', zeroed: true, note: '已挂到复测盲样栏杆，改用栏杆本地轴'} : logger,
      ),
    )
    setRetest(evaluateRetest(retestSamples, baseline))
  }
  const resetRetest = () => {
    setLoggers(initialLoggers())
    setRetest(null)
  }

  return {
    samples,
    fused,
    baseline,
    trueBias: passBias,
    railSegments,
    loggerIds,
    loggers,
    retest,
    runRetest,
    resetRetest,
  }
}

export type Inspection = ReturnType<typeof useInspection>
