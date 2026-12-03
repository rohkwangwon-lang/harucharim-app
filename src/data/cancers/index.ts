import type { CancerId, CancerProfile } from '../types'
import { breast } from './breast'
import { prostate } from './prostate'
import { lung } from './lung'
import { stomach } from './stomach'
import { colorectal } from './colorectal'
import { liver } from './liver'
import { pancreas } from './pancreas'
import { esophagus } from './esophagus'
import { headneck } from './headneck'
import { gyn } from './gyn'
import { thyroid } from './thyroid'
import { blood } from './blood'
import { biliary } from './biliary'
import { other } from './other'

/*
 * 화면의 순서다. 'other'(그 밖의 암)는 맨 뒤 — 목록에서 찾아 고르는 자리로 따로 보여 준다(components/CancerPicker.tsx).
 * 2026-12-04: 갑상선암·혈액암·담도·담낭암을 더했다(암종에 따라 먹는 것이 달라질 근거가 있는 것만).
 */
export const CANCERS: CancerProfile[] = [
  breast, stomach, colorectal, lung, liver, thyroid,
  prostate, pancreas, biliary, esophagus, headneck, gyn, blood, other
]

export const CANCER_BY_ID = Object.fromEntries(
  CANCERS.map((c) => [c.id, c])
) as Record<CancerId, CancerProfile>
