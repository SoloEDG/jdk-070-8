import type {TiltSample} from '../../../shared/document'
import type {RetestResult} from '../model/segment'
import type {BaselineEstimate} from './fusion'

/**
 * 复测在栏杆本地轴上读数（摘下记录器、挂到栏杆并重新校零）。
 * 栏杆轴读数只反映栏杆自身倾角，不再带车轴趟基准：真正松动时两趟符号一致、量级接近；
 * 这与车轴上“过接缝翻转、两趟符号相反”形成对照。车轴趟基准仅作对照留档，不参与改正。
 */
export function evaluateRetest(retest: Record<'cw' | 'ccw', TiltSample>, baseline: BaselineEstimate): RetestResult {
  const railCw = retest.cw.reading
  const railCcw = retest.ccw.reading
  const agree = railCw * railCcw > 0
  return {
    segmentId: retest.cw.segmentId,
    cw: retest.cw,
    ccw: retest.ccw,
    bcw: baseline.bcw,
    bccw: baseline.bccw,
    railCw,
    railCcw,
    agree,
    tEstimate: Number(((railCw + railCcw) / 2).toFixed(3)),
  }
}
