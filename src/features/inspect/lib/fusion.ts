import type {PassId, TiltSample} from '../../../shared/document'
import {railSegments} from '../model/dataset'
import type {FusedSegment, RailSegment, Verdict} from '../model/segment'

/** 判定阈值（单位：度） */
export const AMBIGUOUS_TILT = 0.3
export const LOOSE_TILT = 0.8
export const READING_TOLERANCE = 0.25

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export interface BaselineEstimate {bcw: number; bccw: number; inliers: string[]; iterations: number}

/**
 * 只用参与判断的栏段（盲样除外）估计两趟基准偏置。
 * 稳固栏段（真实倾角≈0）占少数时，全量中位数会被松动栏段污染，
 * 因此采用 RANSAC 式投票：每个栏段都作为一次“它是稳固的”候选基准，
 * 选出两趟同时满足偏置模型的内点最多、残差最小的假设，再用内点中位数精化。
 * 模型：r_cw = bcw + t，r_ccw = bccw - t；内点（t≈0）时两趟读数都应贴近各自基准。
 */
export function estimateBaselines(samples: TiltSample[]): BaselineEstimate {
  const judged = railSegments.filter((s) => !s.holdout)
  const cw = (id: string) => samples.find((s) => s.segmentId === id && s.pass === 'cw')!.reading
  const ccw = (id: string) => samples.find((s) => s.segmentId === id && s.pass === 'ccw')!.reading
  const fits = (id: string, bcw: number, bccw: number) =>
    Math.abs(cw(id) - bcw) <= READING_TOLERANCE && Math.abs(ccw(id) - bccw) <= READING_TOLERANCE
  const meanResid = (ids: string[], bcw: number, bccw: number) =>
    ids.reduce((sum, id) => sum + (Math.abs(cw(id) - bcw) + Math.abs(ccw(id) - bccw)) / 2, 0) / Math.max(1, ids.length)

  let best: {ids: string[]; bcw: number; bccw: number; score: number} = {ids: [], bcw: 0, bccw: 0, score: Number.POSITIVE_INFINITY}
  for (const candidate of judged) {
    const bcw0 = cw(candidate.id)
    const bccw0 = ccw(candidate.id)
    const ids = judged.filter((s) => fits(s.id, bcw0, bccw0)).map((s) => s.id)
    const score = meanResid(ids, bcw0, bccw0) - ids.length * 0.5
    if (ids.length > best.ids.length || (ids.length === best.ids.length && score < best.score)) {
      best = {ids, bcw: bcw0, bccw: bccw0, score}
    }
  }
  let inlierIds = best.ids
  if (inlierIds.length === 0) {
    // 兜底：数据异常时退回全量中位数，保证不产生 NaN
    inlierIds = judged.map((s) => s.id)
  }
  // 用内点中位数精化一次，并按精化后的基准重新收纳内点
  const bcw = median(inlierIds.map(cw))
  const bccw = median(inlierIds.map(ccw))
  const refined = judged.filter((s) => fits(s.id, bcw, bccw)).map((s) => s.id)
  return {
    bcw: Number(median((refined.length ? refined : inlierIds).map(cw)).toFixed(3)),
    bccw: Number(median((refined.length ? refined : inlierIds).map(ccw)).toFixed(3)),
    inliers: refined.length ? refined : inlierIds,
    iterations: best.ids.length + 1,
  }
}

function classify(tHat: number, looseResid: number, biasResid: number): Verdict {
  if (Math.abs(tHat) < AMBIGUOUS_TILT) return biasResid <= READING_TOLERANCE ? 'firm' : 'bias'
  if (Math.abs(tHat) >= LOOSE_TILT && looseResid + READING_TOLERANCE < biasResid) return 'loose'
  return 'ambiguous'
}

/** 合并同一物理栏段两趟相反方向的读数；盲样不判定，只原样归并 */
export function fuseSegments(samples: TiltSample[], baseline: BaselineEstimate): FusedSegment[] {
  return railSegments.map((segment: RailSegment) => {
    const cwSample = samples.find((s) => s.segmentId === segment.id && s.pass === 'cw')!
    const ccwSample = samples.find((s) => s.segmentId === segment.id && s.pass === 'ccw')!
    if (segment.holdout) {
      return {
        ...segment,
        cw: cwSample,
        ccw: ccwSample,
        bcw: baseline.bcw,
        bccw: baseline.bccw,
        tHat: 0,
        looseResid: 0,
        biasResid: 0,
        verdict: 'holdout',
      }
    }
    const tHat = (cwSample.reading - ccwSample.reading - (baseline.bcw - baseline.bccw)) / 2
    const looseResid =
      (Math.abs(cwSample.reading - (baseline.bcw + tHat)) + Math.abs(ccwSample.reading - (baseline.bccw - tHat))) / 2
    const biasResid = (Math.abs(cwSample.reading - baseline.bcw) + Math.abs(ccwSample.reading - baseline.bccw)) / 2
    return {
      ...segment,
      cw: cwSample,
      ccw: ccwSample,
      bcw: baseline.bcw,
      bccw: baseline.bccw,
      tHat: Number(tHat.toFixed(3)),
      looseResid: Number(looseResid.toFixed(3)),
      biasResid: Number(biasResid.toFixed(3)),
      verdict: classify(tHat, looseResid, biasResid),
    }
  })
}

export function passReading(samples: TiltSample[], segmentId: string, pass: PassId): TiltSample {
  return samples.find((s) => s.segmentId === segmentId && s.pass === pass)!
}
