/**
 * 가입 없이 보는 한 끼 예시(2026-11-30).
 *
 * 처음 오신 분이 가장 먼저 만나는 것이 로그인과 다섯 단계 설정이라, 이 앱이 무엇을 해 주는지 보기도 전에
 * 계정부터 만들어야 했다(외부 평가 지적). 그래서 가상의 환자 한 분으로 실제 추천 엔진을 그대로 돌려 보여 준다.
 *  1) 점심에 된장찌개를 드시고 싶다고 담으면 — 나머지를 채운 한 상과 그 이유
 *  2) 같은 분이 입안이 헐었다(구강점막염)고 고르시면 — 무엇이 빠지고 무엇으로 바뀌는지
 *  3) 사흘 치 식단의 장보기 목록
 *
 * 그림을 따로 그리지 않고 엔진을 부르는 까닭: 앱이 바뀌면 예시도 함께 바뀌어, 예시가 앱과 다른 말을 할 수 없다.
 * 날짜는 고정한다 — 볼 때마다 다른 상이 나오면 설명(화면 문구·검사)이 따라갈 수 없다. 제철 딱지는 보이지 않게 덜어 낸다
 * (11월 날짜로 짰으므로 여름에 보면 어긋난다).
 *
 * 화면(SamplePreview)은 이 결과를 그리기만 한다 — 판단은 여기, 검사(scripts/checks/sample.ts)도 여기를 본다.
 */
import type { PatientContext, MealSlot } from '../data/types'
import { MEAL_SLOTS } from '../data/types'
import { buildDayMenu, type DayMenu, type MenuEntry } from '../engine/menu'
import { buildPlan, shoppingList, fmtQty } from '../engine/plan'
import { portionLabel } from './portion'
import { evaluateFood } from '../engine/rules'

export const SAMPLE_DAY = '2026-11-01'
export const SAMPLE_PICK = { foodId: 'doenjang-jjigae', name: '된장찌개', meal: '점심' as MealSlot }

/** 가상의 환자 — 화면에 그대로 밝힌다 */
export const SAMPLE_PATIENT: PatientContext = {
  cancer: 'breast',
  phase: 'during_rt',
  weightKg: 56,
  heightCm: 160,
  age: 55,
  sex: 'F',
  weightLossPct: 0,
  conditions: [],
  medications: [],
  history: [],
  cuisines: ['한식'],
  onboarded: true
}
export const SAMPLE_WHO = '유방암 · 방사선치료 중 · 55세 여성 · 56 kg'

export interface SampleRow {
  name: string
  portion: string
  chosen: boolean
  /** 무엇을 채우려고 넣었는지(짧은 이름표) — 제철 딱지는 뺀다 */
  tag?: string
  /** 왜 넣었는지 한 줄 */
  why?: string
  /** 그 이유의 출처(누르면 원문이 열린다 — 애플 1.4.1) */
  refIds: string[]
}

export interface SampleMeal {
  rows: SampleRow[]
  /** 빠진 음식에 붙은 규칙의 출처 */
  removedRefIds: string[]
  dayKcal: number
  dayProtein: number
  target: DayMenu['target']
  /** 드시고 싶다고 담으셨지만 지금 상태에서 빠진 것과 그 이유 */
  removed: { name: string; reason: string }[]
}

export interface SampleShop {
  days: number
  groups: { cat: string; items: { name: string; qty: string; uses: string[] }[] }[]
  itemCount: number
}

function rowOf(e: MenuEntry): SampleRow {
  const tag = e.contribution?.replace(/\s*·?\s*[가-힣]+\s*제철/g, '').trim() || undefined
  return {
    name: e.food.name,
    portion: portionLabel(e.food.serving.label, e.servings),
    chosen: e.origin === 'chosen',
    tag: e.origin === 'chosen' ? undefined : tag,
    why: e.origin === 'chosen' ? undefined : e.ruleTitle,
    refIds: e.origin === 'chosen' ? [] : (e.refIds ?? [])
  }
}

export function sampleMeal(conditions: PatientContext['conditions'] = []): SampleMeal {
  const p: PatientContext = { ...SAMPLE_PATIENT, conditions }
  const m = buildDayMenu([{ foodId: SAMPLE_PICK.foodId, servings: 1, meal: SAMPLE_PICK.meal }], p, { day: SAMPLE_DAY })
  return {
    rows: m.meals[SAMPLE_PICK.meal].map(rowOf),
    removedRefIds: removedRefs(m, p),
    dayKcal: Math.round(m.totals.kcal ?? 0),
    dayProtein: Math.round(m.totals.protein ?? 0),
    target: m.target,
    removed: m.removed.map((r) => ({ name: r.food.name, reason: r.reason }))
  }
}

/* 빠진 까닭이 된 규칙의 출처 — 엔진은 사유 문장만 넘기므로 같은 판정을 다시 내 본다 */
function removedRefs(m: DayMenu, p: PatientContext): string[] {
  const ids = new Set<string>()
  for (const r of m.removed) {
    const v = evaluateFood(r.food, p)
    for (const h of v.hits) if (h.rule.level === 'avoid') for (const id of h.rule.refIds ?? []) ids.add(id)
    for (const h of v.interactions) if (h.interaction.level === 'avoid') for (const id of h.interaction.refIds ?? []) ids.add(id)
  }
  return [...ids]
}

export function sampleShop(days = 3): SampleShop {
  const plan = buildPlan(SAMPLE_PATIENT, { days, startDay: SAMPLE_DAY })
  const list = shoppingList(plan)
  return {
    days,
    groups: list.groups.map((g) => ({
      cat: g.cat,
      items: g.items.map((it) => ({ name: it.name, qty: fmtQty(it), uses: it.uses }))
    })),
    itemCount: list.itemCount
  }
}

/** 사흘 치 식단의 끼니별 이름 — 장보기 위에 '무엇을 해 먹는지' 를 한 줄씩 보인다 */
export function samplePlanDays(days = 3): { label: string; meals: { slot: MealSlot; names: string[] }[] }[] {
  const plan = buildPlan(SAMPLE_PATIENT, { days, startDay: SAMPLE_DAY })
  return plan.map((d, i) => ({
    label: `${i + 1}일째`,
    meals: MEAL_SLOTS.map((slot) => ({ slot, names: d.menu.meals[slot].map((e) => e.food.name) })).filter((x) => x.names.length)
  }))
}
