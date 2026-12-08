import type {Pose, RouteStep} from '../../../shared/document'
import type {LaneClosure} from './closures'
import {sampleCell, type FusedSegment} from '../model/segment'

export const cellKey = (column: number, lane: number) => `${column}:${lane}`

/** 回放帧按“到达格子”建索引，值为历史中的步号（从 1 开始） */
export function buildFrameIndex(history: RouteStep[]): Map<string, number[]> {
  const index = new Map<string, number[]>()
  history.forEach((step, i) => {
    const key = cellKey(step.to.column, step.to.lane)
    const list = index.get(key) ?? []
    list.push(i + 1)
    index.set(key, list)
  })
  return index
}

export interface SegmentFrames {cw?: number; ccw?: number}

/** 一个物理栏段两趟相反方向采读位置，对应到回看中的帧（若该趟巡检经过） */
export function segmentFrames(segment: FusedSegment, frameIndex: Map<string, number[]>): SegmentFrames {
  const cwCell: Pose = sampleCell(segment, 'cw')
  const ccwCell: Pose = sampleCell(segment, 'ccw')
  return {
    cw: frameIndex.get(cellKey(cwCell.column, cwCell.lane))?.[0],
    ccw: frameIndex.get(cellKey(ccwCell.column, ccwCell.lane))?.[0],
  }
}

export interface OverlayCell {key: string; column: number; lane: number; verdict: FusedSegment['verdict']; segmentId: string; closed: boolean}

/** 把每个栏段展开成环带上的一到两个采读格子（顺/逆行两趟的位置） */
export function buildOverlayCells(fused: FusedSegment[], closures: LaneClosure[]): OverlayCell[] {
  const closedKeys = new Set<string>()
  closures.forEach((closure) => closure.columns.forEach((column) => closedKeys.add(cellKey(column, closure.lane))))
  return fused.flatMap((segment) => {
    const cw = sampleCell(segment, 'cw')
    const ccw = sampleCell(segment, 'ccw')
    const cells: OverlayCell[] = [
      {key: cellKey(cw.column, cw.lane), column: cw.column, lane: cw.lane, verdict: segment.verdict, segmentId: segment.id, closed: closedKeys.has(cellKey(cw.column, cw.lane))},
      {key: cellKey(ccw.column, ccw.lane), column: ccw.column, lane: ccw.lane, verdict: segment.verdict, segmentId: segment.id, closed: closedKeys.has(cellKey(ccw.column, ccw.lane))},
    ]
    return cells.filter((cell, i, arr) => arr.findIndex((other) => other.key === cell.key) === i)
  })
}
