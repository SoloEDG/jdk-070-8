import type {LoggerId, PassId, TiltSample} from '../../../shared/document'
import {sampleCell, type RailSegment} from './segment'

/**
 * 12 个外缘物理栏段，每列一个：
 * 5 个稳固（基准共识的多数派）、4 个松动（正负倾角混合，无法自行结成大簇）、
 * 2 个松动/偏置并存、1 个不参与判断的复测盲样。
 */
export const railSegments: RailSegment[] = [
  {id: 'S1', name: '潮口栏', column: 0, edgeLane: 1, holdout: false, truth: 1.35},
  {id: 'S2', name: '盐风栏', column: 1, edgeLane: 1, holdout: false, truth: 0.05},
  {id: 'S3', name: '灯湾栏', column: 2, edgeLane: 1, holdout: false, truth: -1.15},
  {id: 'S4', name: '礁背栏', column: 3, edgeLane: 1, holdout: false, truth: 0.45},
  {id: 'S5', name: '舷梯栏', column: 4, edgeLane: 1, holdout: false, truth: 1.28},
  {id: 'S6', name: '雾台栏', column: 5, edgeLane: 1, holdout: false, truth: 0.08},
  {id: 'S7', name: '锚位栏', column: 6, edgeLane: 1, holdout: false, truth: -1.05},
  {id: 'S8', name: '礁尾栏', column: 7, edgeLane: 1, holdout: false, truth: -0.55},
  {id: 'S9', name: '汐平台栏', column: 8, edgeLane: 1, holdout: false, truth: -0.06},
  {id: 'S10', name: '风车架', column: 9, edgeLane: 1, holdout: false, truth: 0.04},
  {id: 'S11', name: '灯塔背栏', column: 10, edgeLane: 1, holdout: false, truth: 0.02},
  {id: 'H1', name: '复测盲样栏', column: 11, edgeLane: 1, holdout: true, truth: 1.18},
]

/** 每次通过（每趟）一次的基准偏移：装上车校零后过接缝翻转引入，全程恒定 */
export const passBias: Record<PassId, number> = {cw: 0.5, ccw: -0.35}
export const loggerIds: LoggerId[] = ['L1', 'L2', 'L3']
export const noiseSigma = 0.05

/** 确定性伪随机（mulberry32），保证数据集可复现 */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const gaussian = (rand: () => number) => {
  let u = 0
  let v = 0
  while (u === 0) u = rand()
  while (v === 0) v = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/**
 * 车轴读数模型：
 * 顺行趟 r_cw = b_cw + t + 噪声；逆行趟过接缝翻转，r_ccw = b_ccw - t + 噪声。
 * 单趟无法区分“栏杆倾角 t”与“该趟基准偏移 b”，必须按同一物理栏段合并两趟。
 */
export function buildSamples(): TiltSample[] {
  const rand = rng(20261208)
  const samples: TiltSample[] = []
  railSegments.forEach((segment, i) => {
    const t = segment.truth ?? 0
    const logger = loggerIds[i % loggerIds.length]
    ;(['cw', 'ccw'] as PassId[]).forEach((pass) => {
      const tilt = (pass === 'cw' ? t : -t) + passBias[pass] + gaussian(rand) * noiseSigma
      samples.push({
        segmentId: segment.id,
        pass,
        logger,
        axis: 'vehicle',
        reading: Number(tilt.toFixed(3)),
        cell: sampleCell(segment, pass),
      })
    })
  })
  return samples
}

/** 盲样栏段的栏杆本地轴复测：摘下记录器挂到栏杆，改用栏杆轴；松动时两趟符号一致 */
export function buildRetestSamples(): Record<PassId, TiltSample> {
  const rand = rng(7701)
  const segment = railSegments.find((s) => s.holdout)!
  const result = {} as Record<PassId, TiltSample>
  ;(['cw', 'ccw'] as PassId[]).forEach((pass) => {
    const reading = Number(((segment.truth ?? 0) + gaussian(rand) * noiseSigma).toFixed(3))
    result[pass] = {
      segmentId: segment.id,
      pass,
      logger: 'L2',
      axis: 'rail',
      reading,
      cell: sampleCell(segment, pass),
    }
  })
  return result
}
