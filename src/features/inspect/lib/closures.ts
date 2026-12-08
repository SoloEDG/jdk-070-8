import type {Lane} from '../../../shared/document'
import type {FusedSegment} from '../model/segment'

export interface LaneClosure {lane: Lane; columns: number[]; segmentIds: string[]}

/** 只有“确认松动”触发临时关闭；松动栏段位于外缘，关闭其物理栏段相邻的外缘车道 */
export function planClosures(fused: FusedSegment[]): LaneClosure[] {
  const loose = fused.filter((s) => s.verdict === 'loose')
  const byLane = new Map<Lane, {columns: number[]; ids: string[]}>()
  for (const segment of loose) {
    const lane = segment.edgeLane
    const entry = byLane.get(lane) ?? {columns: [], ids: []}
    entry.columns.push(segment.column)
    entry.ids.push(segment.id)
    byLane.set(lane, entry)
  }
  return [...byLane.entries()].map(([lane, value]) => ({
    lane,
    columns: value.columns.sort((a, b) => a - b),
    segmentIds: value.ids,
  }))
}

export const laneName = (lane: Lane) => ['外侧', '中央', '内侧'][lane + 1]
