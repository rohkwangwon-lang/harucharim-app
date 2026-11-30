/**
 * 같은 재료 되풀이·반찬 없는 밥상·몸 상태별 어긋남(2026-11-30 전문의 요청).
 *
 * "중복 식단이나 반찬 없이 밥과 찌개·과일만 나오는 식단은 가능은 하지만 빈도를 조정해 주면 좋겠다.
 *  입이 헐었다든지 몸의 상태 변화에 따른 식단도 다시 점검해 달라."
 *
 * 고치기 전(같은 씨앗): 두부가 끼니의 40–51 %, 한 끼 두부 둘 6–10 %, 사흘 치 두부 가운데 6개,
 * 밥상 반찬 0가지 7–17 %, 점심에 된장찌개를 담으면 반찬 0가지 50 %,
 * 입안이 헌 분 끼니의 11 % 에 생채소·백김치, 위 절제·설사에 단팥빵.
 *
 * 잣대는 엔진에서 빌리지 않는다 — 주재료·반찬·생채소를 여기서 따로 정한다.
 */
import { buildDayMenu, recentFoods } from '../../src/engine/menu'
import { buildPlan } from '../../src/engine/plan'
import { mealRole } from '../../src/data/foods'
import { CANCERS } from '../../src/data/cancers'
import { DEFAULT_PATIENT } from '../../src/lib/store'
import { MEAL_SLOTS } from '../../src/data/types'
import type { Food, MealSlot, PatientCondition, Phase, SelectedItem } from '../../src/data/types'
import { envSeed } from './_seed'

const bads: string[] = []
const no = (cond: boolean, msg: string) => { if (cond) bads.push(msg) }
let seed = envSeed(20261130)
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]
const PHASES: Phase[] = ['during_rt', 'during_chemo', 'neutropenia', 'post_op', 'survivorship']
const person = (cancer: string, conds: PatientCondition[]) => ({
  ...DEFAULT_PATIENT, cancer, phase: pick(PHASES), conditions: conds,
  weightKg: Math.round((42 + rnd() * 40) * 10) / 10, heightCm: Math.round(150 + rnd() * 30),
  age: 35 + Math.floor(rnd() * 45), sex: (rnd() < 0.5 ? 'F' : 'M') as 'F' | 'M', onboarded: true
}) as typeof DEFAULT_PATIENT
const dayOf = (n: number) => new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString().slice(0, 10)

/* 검사 쪽 잣대 */
const TOFU = /두부/
const PASTE = /된장|청국장/
const COOKED = /찌개|국$|탕$|전골|나물|무침|볶음|조림|찜|구이|전$|튀김|김치|장아찌|쌈|절임|자반|강정|산적|불고기|수육|편육|숙회|샐러드/
const DISH_GROUPS = ['반찬·조림·볶음', '육류', '가금류·난류', '어패류']
const isSide = (f: Food) => {
  const r = mealRole(f)
  if (r === 'soup' || r === 'dessert' || r === 'supp' || r === 'staple' || r === 'onedish') return false
  return COOKED.test(f.name) || DISH_GROUPS.includes(f.group) || (f.group === '두류·대두가공' && !/\((삶은 것|찐 것)\)$/.test(f.name))
}
/* 날로 먹는 채소 — 이름으로 */
const RAW_VEG = /^(상추|깻잎|치커리|오이|파프리카|적양배추|양배추|셀러리|물냉이)(\(|$)|샐러드|겉절이|생채|쌈밥|백김치|동치미/

/* 1. 기록을 남기는 분 21일 — 반찬 수·두부 */
{
  let meals = 0, zero = 0, two = 0, slots = 0, tofuMeals = 0
  for (let p = 0; p < 120; p++) {
    const pt = person(CANCERS[p % CANCERS.length].id, [])
    const diary: Record<string, SelectedItem[]> = {}
    for (let d = 0; d < 21; d++) {
      const day = dayOf(d)
      const m = buildDayMenu([], pt, { day, recent: recentFoods(diary, day) })
      diary[day] = MEAL_SLOTS.flatMap((s) => m.meals[s].map((e) => ({ foodId: e.food.id, servings: e.servings, meal: s })))
      let tofuDay = 0, pasteDay = 0
      for (const s of MEAL_SLOTS) {
        const fs = m.meals[s].map((e) => e.food)
        tofuDay += fs.filter((f) => TOFU.test(f.name)).length
        pasteDay += fs.filter((f) => PASTE.test(f.name)).length
        if (fs.filter((f) => TOFU.test(f.name)).length > 1) no(true, `한 끼에 두부 요리 둘: ${s} ${fs.map((f) => f.name).join('+')}`)
        if (fs.filter((f) => PASTE.test(f.name)).length > 1) no(true, `한 끼에 된장·청국장 요리 둘: ${s} ${fs.map((f) => f.name).join('+')}`)
        if (!(['아침', '점심', '저녁'] as MealSlot[]).includes(s) || fs.length === 0) continue
        slots++
        if (fs.some((f) => TOFU.test(f.name))) tofuMeals++
        if (!fs.some((f) => mealRole(f) === 'staple') || fs.some((f) => mealRole(f) === 'onedish')) continue
        meals++
        const n = fs.filter(isSide).length
        if (n === 0) zero++
        if (n >= 2) two++
      }
      no(tofuDay > 1, `하루에 두부 요리 ${tofuDay}번 — 하루 한 번까지`)
      no(pasteDay > 1, `하루에 된장·청국장 요리 ${pasteDay}번 — 하루 한 번까지`)
    }
  }
  const pc = (x: number, of: number) => Math.round((x / Math.max(1, of)) * 100)
  console.log(`  밥상 ${meals}: 반찬 없음 ${pc(zero, meals)}% · 두 가지 이상 ${pc(two, meals)}% · 두부 든 끼니 ${pc(tofuMeals, slots)}%`)
  no(pc(zero, meals) > 8, `반찬 없는 밥상이 ${pc(zero, meals)}% — 8% 아래로 낮추기로 함(고치기 전 7–17%)`)
  no(pc(two, meals) < 50, `반찬 두 가지 이상인 밥상이 ${pc(two, meals)}% — 50% 이상으로(고치기 전 43–52%)`)
  no(pc(tofuMeals, slots) > 30, `두부가 끼니의 ${pc(tofuMeals, slots)}% — 30% 아래로(고치기 전 40–51%)`)
}

/* 2. 점심에 찌개를 담으셨을 때 */
{
  let meals = 0, zero = 0
  for (let p = 0; p < 150; p++) {
    const m = buildDayMenu([{ foodId: 'doenjang-jjigae', servings: 1, meal: '점심' }], person(pick(CANCERS).id, []), { day: dayOf(p) })
    const fs = m.meals['점심'].map((e) => e.food)
    if (!fs.some((f) => mealRole(f) === 'staple')) continue
    meals++
    if (fs.filter(isSide).length === 0) zero++
  }
  const z = Math.round((zero / Math.max(1, meals)) * 100)
  console.log(`  점심에 된장찌개를 담으시면 반찬 없음 ${z}%`)
  no(z > 35, `찌개를 담은 점심의 반찬 없음이 ${z}% — 35% 아래로(고치기 전 50%, 찌개 나트륨이 크면 더 못 놓는다)`)
}

/* 3. 며칠 치 — 사흘에 두부 */
{
  const dist: number[] = []
  for (let p = 0; p < 80; p++) {
    const plan = buildPlan(person(pick(CANCERS).id, []), { days: 3, startDay: dayOf(p * 2) })
    dist.push(plan.flatMap((d) => MEAL_SLOTS.flatMap((s) => d.menu.meals[s])).filter((e) => TOFU.test(e.food.name)).length)
  }
  const worst = Math.max(...dist)
  console.log(`  사흘 치 두부 요리 — 최대 ${worst}`)
  no(worst > 3, `사흘 치에 두부 요리가 ${worst}개 — 셋까지(고치기 전 가운데 6)`)
}

/* 4. 몸 상태별 — 식단에 오르면 안 되는 것(이름으로) */
const MUST_NOT: [PatientCondition, RegExp, string][] = [
  ['구강점막염', RAW_VEG, 'NCI: 생채소 피하기'],
  ['구강점막염', /토마토|귤|오렌지|레몬|자몽|파인애플|키위|김치|고추|매운|튀김|크래커|누룽지|견과|아몬드|호두|땅콩|바게트|젓갈|초무침|피클/, 'NCI: 감귤·토마토·매운 것·짠 것·바삭한 것'],
  ['위절제후', /단팥빵|케이크|도넛|주스|식혜|꿀|사탕|아이스크림|양갱/, '덤핑: 단 음식'],
  ['설사', /단팥빵|케이크|도넛|식혜|양갱|약과/, 'NCI: 당이 많은 음식'],
  ['호중구감소증', /회$|회\(|초밥|육회|생굴|반숙|훈제연어|생햄|새싹/, '날것·덜 익힌 것'],
  ['간성뇌증위험', /회$|회\(|초밥|생굴|육회|게장/, '날 해산물']
]
for (const [cond, re, why] of MUST_NOT) {
  const seen = new Map<string, number>()
  for (let p = 0; p < 60; p++) {
    const pt = person(pick(CANCERS).id, [cond])
    const diary: Record<string, SelectedItem[]> = {}
    for (let d = 0; d < 5; d++) {
      const day = dayOf(p * 7 + d)
      const m = buildDayMenu([], pt, { day, recent: recentFoods(diary, day) })
      diary[day] = MEAL_SLOTS.flatMap((s) => m.meals[s].map((e) => ({ foodId: e.food.id, servings: e.servings, meal: s })))
      for (const s of MEAL_SLOTS) for (const e of m.meals[s]) if (re.test(e.food.name)) seen.set(e.food.name, (seen.get(e.food.name) ?? 0) + 1)
    }
  }
  no(seen.size > 0, `${cond} 식단에 ${[...seen].map(([n, k]) => `${n} ${k}회`).join(', ')} — ${why}`)
}

console.log(bads.length
  ? `되풀이·몸 상태 검사 — 문제 ${bads.length}종\n` + [...new Set(bads)].slice(0, 20).map((b) => '■ ' + b).join('\n')
  : '되풀이·몸 상태 검사 완료 — 문제 없음')
if (bads.length) process.exitCode = 1
