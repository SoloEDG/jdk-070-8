import type {PassId, Pose, TiltSample} from '../../../shared/document'

export type Verdict = 'loose' | 'ambiguous' | 'bias' | 'firm' | 'holdout'

/** 一个物理栏段：以“顺行朝向看到的外缘车道”为基准侧 edgeLane */
export interface RailSegment {
  id: string
  name: string
  column: number
  edgeLane: -1 | 1
  holdout: boolean
  /** 合成数据的真实倾角，仅用于离线自检，判定逻辑不得读取 */
  truth?: number
}

/** 同一物理栏段合并两趟相反方向读数后的证据 */
export interface FusedSegment extends RailSegment {
  cw: TiltSample
  ccw: TiltSample
  bcw: number
  bccw: number
  tHat: number
  looseResid: number
  biasResid: number
  verdict: Verdict
}

export interface RetestResult {
  segmentId: string
  cw: TiltSample
  ccw: TiltSample
  bcw: number
  bccw: number
  railCw: number
  railCcw: number
  agree: boolean
  tEstimate: number
}

export const verdictMeta: Record<Verdict, { label: string; color: string; hint: string }> = {
  loose: {label: '确认松动', color: '#ff8a73', hint: '两种模型中“松动”显著更优，建议关闭相邻车道'},
  ambiguous: {label: '松动 / 偏置并存', color: '#ffd166', hint: '读数可由松动与基准偏置共同解释，保留待复核'},
  bias: {label: '仅基准偏置', color: '#8ab6ff', hint: '偏置模型即可解释，栏杆稳固'},
  firm: {label: '稳固', color: '#7fd6a8', hint: '两趟合并后无显著倾角'},
  holdout: {label: '复测栏段（未参与判断）', color: '#c9a7f5', hint: '留作盲样，只保存复测结果，不参与基准估计与判定'},
}

export const passMeta: Record<PassId, { label: string; facing: 1 | -1; axis: string }> = {
  cw: {label: '顺行趟', facing: 1, axis: '车辆本地轴'},
  ccw: {label: '逆行趟', facing: -1, axis: '车辆本地轴'},
}

/** 某趟读数在环带上实际采到的格子：过接缝翻转后车道与朝向都取反 */
export function sampleCell(segment: RailSegment, pass: PassId): Pose {
  return pass === 'cw'
    ? {column: segment.column, lane: segment.edgeLane, facing: 1}
    : {column: segment.column, lane: (-segment.edgeLane) as -1 | 1, facing: -1}
}
