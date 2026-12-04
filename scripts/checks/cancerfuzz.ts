/**
 * 새 암종 무작위 시험(2026-12-04, 아이폰 1.0.2 심사 전 — 전문의 요청).
 *
 * 갑상선암·혈액암·담도·담낭암·그 밖의 암을 고른 가상의 환자를 무작위로 만들어
 * 앱이 쓰는 문(restoreState)으로 넣고, 규칙·판정·하루 식단·며칠치 식단을 모두 돌린다.
 * 치료 시기·증상·약·알레르기·몸 치수·세부 사항(저요오드식·이식·휘플)·'그 밖의 암' 목록의 항목을 함께 흔든다.
 *
 * 잣대는 엔진에서 빌리지 않는다([[harucharim-testing]]) — 해조류는 엔진의 '해조류' 태그가 아니라
 * 여기 따로 적은 이름 목록으로, 날것도 여기 적은 이름으로 본다. 엔진이 놓친 것을 잡으려는 것이다.
 *
 *   PEOPLE=2000 SEED=7 node_modules/.bin/jiti scripts/checks/cancerfuzz.ts
 */
import { envSeed } from './_seed'
import { buildDayMenu } from '../../src/engine/menu'
import { buildPlan } from '../../src/engine/plan'
import { activeRules, evaluateFood } from '../../src/engine/rules'
import { personalTarget } from '../../src/engine/nutrition'
import { CANCER_BY_ID } from '../../src/data/cancers'
import { CANCER_CATALOG, CATALOG_BY_ID, cancerDisplayName } from '../../src/data/cancerCatalog'
import { MEDICATIONS } from '../../src/data/interactions'
import { ALLERGENS } from '../../src/data/allergens'
import { FOODS } from '../../src/data/foods'
import { MEAL_SLOTS, SUBTYPE_OPTIONS } from '../../src/data/types'
import type { Food, PatientContext, SelectedItem } from '../../src/data/types'
import { restoreState } from '../../src/lib/store'

const PEOPLE = Number(process.env.PEOPLE ?? 1200)
let seed = envSeed(20261204)
const rnd = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length) % a.length]
const some = <T,>(a: readonly T[], p: number): T[] => a.filter(() => rnd() < p)

const found = new Map<string, { n: number; first: string[] }>()
const seen = new Map<string, number>()
const hit = (what: string, detail: string) => {
  const r = found.get(what) ?? { n: 0, first: [] }
  r.n++
  if (r.first.length < 6) r.first.push(detail.slice(0, 260))
  found.set(what, r)
}
const cover = (k: string) => seen.set(k, (seen.get(k) ?? 0) + 1)

/* ── 잣대(엔진과 따로) ─────────────────────────────── */
/** 해조류 — 김(김밥·김가루·김자반 포함, 김치·튀김·김장 제외)·미역·다시마 등 */
const SEA = /김밥|(?<!튀)김가루|김자반|김부각|조미김|김말이|돌김|파래김|구운 ?김|(^|[\s(,])김($|[\s),])|미역(?!취)|다시마|매생이|톳|모자반|감태|꼬시래기|곰피|해초|파래/
/** 날것·덜 익힌 동물성 — 회·초밥·육회·생굴·게장·날달걀·반숙 등 */
const RAW = /육회|생굴|굴회|(^|[\s(])회($|[\s)])|생선회|회덮밥|물회|회무침|초밥|스시|사시미|연어롤|날달걀|생달걀|반숙|간장게장|양념게장|꽃게장|타다키|카르파초|생간/
/** 이름에 '익힌·구운·튀긴' 이 든 것은 날것 잣대에서 뺀다 */
const COOKED = /익힌|구운|튀김|볶음|조림|찜|탕|국|전$|구이|데친|유부|초밥김/
const SALT = /^(소금|천일염|정제염|꽃소금|구운소금|죽염)$/
/** 생과일·생채소 — 이식 뒤에도 끊지 않는다 */
const FRESH = /^(사과|배|바나나|귤|오렌지|딸기|포도|상추|오이|토마토|방울토마토|깻잎|단감)$/

const seaFoods = FOODS.filter((f) => SEA.test(f.name) && !/김치/.test(f.name))
const rawFoods = FOODS.filter((f) => RAW.test(f.name) && !COOKED.test(f.name))
const saltFoods = FOODS.filter((f) => SALT.test(f.name))
const freshFoods = FOODS.filter((f) => FRESH.test(f.name))
const fishDairy = FOODS.filter((f) => f.group === '어패류' || f.group === '우유·유제품')

/* 어느 암종의 규칙인지 — 다른 암종 규칙이 새어 들어오는지 본다 */
const OWNER = new Map<string, string>()
for (const c of Object.values(CANCER_BY_ID)) for (const r of c.rules) if (r.id) OWNER.set(r.id, c.id)

const PHASES = ['during_rt', 'during_chemo', 'neutropenia', 'post_op', 'survivorship'] as const
const CONDITIONS = ['연하곤란', '구강점막염', '설사', '변비', '오심·구토', '식욕부진', '체중감소', '호중구감소증',
  '위절제후', '장루보유', '복수', '신기능저하', '당뇨', '고혈압', '와파린복용'] as const
const ALL_SUBS = Object.values(SUBTYPE_OPTIONS).flatMap((o) => (o ?? []).map((x) => x.id))
const TODAY = '2026-12-04'

type Kind = 'thyroid' | 'blood' | 'biliary' | 'catalog'
const KINDS: Kind[] = ['thyroid', 'blood', 'biliary', 'catalog']
const STRICT_SUB: Record<string, string> = { thyroid: '방사성요오드치료예정', blood: '조혈모세포이식', biliary: '췌십이지장절제' }

const ruleIds = (f: Food, p: PatientContext) => evaluateFood(f, p).hits.map((h) => h.rule.id ?? '')
const levelOf = (f: Food, p: PatientContext) => evaluateFood(f, p).level

for (let i = 0; i < PEOPLE; i++) {
  const kind = pick(KINDS)
  /* '그 밖의 암' 목록에서 고르는 길 — 화면의 pickEntry 와 같게 */
  const entry = kind === 'catalog' ? pick(CANCER_CATALOG) : undefined
  const cancer = entry ? entry.profile : kind
  const ownSubs = (SUBTYPE_OPTIONS[cancer] ?? []).map((o) => o.id)
  const wantStrict = kind !== 'catalog' && rnd() < 0.6
  let subtypes = some(ownSubs, 0.3)
  if (wantStrict && !subtypes.includes(STRICT_SUB[kind] as never)) subtypes.push(STRICT_SUB[kind] as never)
  if (!wantStrict) subtypes = subtypes.filter((s) => s !== STRICT_SUB[kind])
  /* 다른 암종의 세부 사항이 섞여 저장된 경우 — 1/10 */
  const stray = rnd() < 0.1 ? [pick(ALL_SUBS)] : []
  const raw = {
    patient: {
      cancer,
      cancerDetail: entry && entry.id !== entry.profile ? entry.id : (rnd() < 0.05 ? pick(CANCER_CATALOG).id : undefined),
      phase: pick(PHASES),
      weightKg: Math.round((38 + rnd() * 60) * 10) / 10,
      heightCm: Math.round(145 + rnd() * 45),
      age: Math.round(18 + rnd() * 75),
      sex: pick(['M', 'F'] as const),
      subtypes: [...subtypes, ...stray],
      conditions: some(CONDITIONS, pick([0, 0, 0.08, 0.2])),
      medications: some(MEDICATIONS.map((m) => m.id), pick([0, 0, 0.05, 0.15])),
      allergies: some(ALLERGENS, pick([0, 0, 0.05, 0.2])),
      weightLossPct: pick([0, 0, 3, 6, 12]),
      cuisines: rnd() < 0.6 ? ['한식'] : some(['한식', '양식', '중식', '일식', '동남아'], 0.5),
      onboarded: true
    }
  }
  const ctx = `#${i} ${cancer}${raw.patient.cancerDetail ? '/' + raw.patient.cancerDetail : ''} ${raw.patient.phase} [${raw.patient.subtypes.join(',')}] 증상[${raw.patient.conditions.join(',')}]`

  let p: PatientContext
  try { p = restoreState(JSON.parse(JSON.stringify(raw)), TODAY as never).patient } catch (e) { hit('불러오다 무너짐', `${ctx} ${(e as Error).message}`); continue }
  cover(`암종:${p.cancer}`); cover(`시기:${p.phase}`)
  if (entry) cover(`목록:${entry.id}`)

  /* ── 불러오기 ── */
  if (p.cancer !== cancer) hit('암종이 바뀜', ctx)
  for (const s of p.subtypes ?? []) if (!ownSubs.includes(s)) hit('다른 암종의 세부 사항이 남음', `${ctx} → ${s}`)
  if (p.cancerDetail && CATALOG_BY_ID[p.cancerDetail]?.profile !== p.cancer) hit('묶음과 맞지 않는 세부 암이 남음', `${ctx} → ${p.cancerDetail}`)
  if (entry && entry.id !== entry.profile) {
    if (p.cancerDetail !== entry.id) hit('목록에서 고른 암이 사라짐', ctx)
    const shown = cancerDisplayName(p, CANCER_BY_ID[p.cancer].name)
    if (shown !== entry.name) hit('화면 이름이 고른 암과 다름', `${ctx} → '${shown}'`)
  }

  /* ── 규칙 — 다른 암종 규칙이 새어 들지 않는다 ── */
  const rules = activeRules(p)
  for (const h of rules) {
    cover(`규칙:${h.rule.id}`)
    const owner = h.rule.id ? OWNER.get(h.rule.id) : undefined
    if (h.source === '암종' && owner !== p.cancer) hit('다른 암종 규칙이 켜짐', `${ctx} → ${h.rule.id}`)
    if (h.rule.subtypesStrict && !(h.rule.subtypes ?? []).some((s) => p.subtypes?.includes(s))) hit('세부 사항 없이 켜진 안내', `${ctx} → ${h.rule.id}`)
  }
  if (p.cancer === 'other' && rules.some((h) => h.source === '암종')) hit('그 밖의 암에 암종 규칙', ctx)

  const prof = CANCER_BY_ID[p.cancer]
  const tgt = personalTarget(p, prof.target.kcalPerKg, prof.target.proteinPerKg, TODAY)
  if (![...tgt.kcal, ...tgt.protein].every((v) => Number.isFinite(v) && v > 0) || tgt.kcal[0] > tgt.kcal[1]) hit('목표가 깨짐', `${ctx} kcal=${tgt.kcal} protein=${tgt.protein}`)

  const lid = p.cancer === 'thyroid' && !!p.subtypes?.includes('방사성요오드치료예정')
  const hsct = p.cancer === 'blood' && !!p.subtypes?.includes('조혈모세포이식')
  const whip = p.cancer === 'biliary' && !!p.subtypes?.includes('췌십이지장절제')
  const allergic = (p.allergies ?? []).length > 0

  /* ── 음식 판정(잣대 음식 몇 가지씩) ── */
  for (let k = 0; k < 6; k++) {
    if (seaFoods.length) {
      const f = pick(seaFoods), ids = ruleIds(f, p), on = ids.includes('thy-lid-seaweed')
      if (lid && !on) hit('저요오드식인데 해조류에 안내가 없음', `${ctx} → ${f.name}`)
      if (!lid && on) hit('저요오드식 아닌데 해조류 안내', `${ctx} → ${f.name}`)
      if (lid && levelOf(f, p) !== 'avoid') hit('저요오드식인데 해조류가 피하세요가 아님', `${ctx} → ${f.name} (${levelOf(f, p)})`)
    }
    if (rawFoods.length) {
      const f = pick(rawFoods), on = ruleIds(f, p).includes('blood-hsct-raw')
      if (hsct && !on) hit('이식 뒤인데 날것에 안내가 없음', `${ctx} → ${f.name}`)
      if (!hsct && on) hit('이식 아닌데 이식 날것 안내', `${ctx} → ${f.name}`)
    }
    if (fishDairy.length && lid) {
      const f = pick(fishDairy), lv = levelOf(f, p)
      if (lv !== 'avoid' && lv !== 'caution') hit('저요오드식인데 생선·유제품이 주의도 아님', `${ctx} → ${f.name} (${lv})`)
    }
  }
  for (const f of saltFoods) if (ruleIds(f, p).some((id) => id.startsWith('thy-lid'))) hit('저요오드식 안내가 소금에 붙음', `${ctx} → ${f.name}`)
  for (const f of freshFoods) {
    const v = evaluateFood(f, p)
    if (v.hits.some((h) => h.rule.id?.startsWith('blood-') && h.rule.level === 'avoid')) hit('이식 뒤 씻은 생과일·채소에 피하세요', `${ctx} → ${f.name}`)
  }
  if (p.cancer === 'biliary') {
    const fat = FOODS.find((f) => f.name === '삼겹살')
    if (fat) {
      const ids = ruleIds(fat, p)
      if (whip !== ids.includes('bil-pert-whipple')) hit('휘플 효소 안내가 세부 사항과 어긋남', `${ctx} → 삼겹살 [${ids.join(',')}]`)
      if (evaluateFood(fat, p).hits.some((h) => h.source === '암종' && h.rule.level === 'avoid')) hit('담도암 암종 규칙이 지방을 피하라고 함', ctx)
    }
  }

  /* ── 하루 식단 — 앱이 올린 것 ── */
  const chosen: SelectedItem[] = rnd() < 0.3 ? [{ foodId: pick(FOODS).id, servings: 1, meal: pick(MEAL_SLOTS) }] : []
  let menu
  try { menu = buildDayMenu(chosen, p, { day: TODAY, nonce: Math.floor(rnd() * 5) }) } catch (e) { hit('식단이 무너짐', `${ctx} ${(e as Error).message}`); continue }
  const added = MEAL_SLOTS.flatMap((m) => menu.meals[m]).filter((e) => e.origin === 'added')
  if (!added.length && !allergic) hit('식단이 비었음', ctx)
  if (!Number.isFinite(menu.totals.kcal) || menu.totals.kcal <= 0) hit('식단 열량이 깨짐', `${ctx} ${menu.totals.kcal}`)
  const checkMenu = (es: { food: Food; origin: string }[], where: string) => {
    for (const e of es) {
      if (e.origin !== 'added') continue
      if (lid && SEA.test(e.food.name) && !/김치/.test(e.food.name)) hit(`저요오드식 ${where}에 해조류`, `${ctx} → ${e.food.name}`)
      if (hsct && RAW.test(e.food.name) && !COOKED.test(e.food.name)) hit(`이식 뒤 ${where}에 날것`, `${ctx} → ${e.food.name}`)
      const lv = levelOf(e.food, p)
      if (lv === 'avoid') hit(`${where}에 피하세요 음식`, `${ctx} → ${e.food.name} [${evaluateFood(e.food, p).hits.filter((h) => h.rule.level === 'avoid').map((h) => h.rule.id).join(',')}]`)
      if (lid) cover('저요오드식 식단 음식')
    }
  }
  checkMenu(added, '하루 식단')

  /* ── 며칠치 — 다섯 번에 한 번 ── */
  if (i % 5 === 0) {
    try {
      const plan = buildPlan(p, { days: pick([2, 3, 5]), startDay: TODAY, nonce: Math.floor(rnd() * 3) })
      for (const d of plan) checkMenu(MEAL_SLOTS.flatMap((m) => d.menu.meals[m]), '며칠치 식단')
      cover('며칠치')
    } catch (e) { hit('며칠치가 무너짐', `${ctx} ${(e as Error).message}`) }
  }
}

/* ── 전수 — 기본 환자 하나로 잣대 음식 전부 ── */
const base = (cancer: PatientContext['cancer'], subtypes: string[]) =>
  restoreState({ patient: { cancer, phase: 'post_op', weightKg: 60, heightCm: 165, age: 60, sex: 'F', subtypes, conditions: [], medications: [], onboarded: true } }, TODAY as never).patient
const pLid = base('thyroid', ['방사성요오드치료예정']), pThy = base('thyroid', [])
const pTx = base('blood', ['조혈모세포이식']), pBl = base('blood', [])
const seaMiss = seaFoods.filter((f) => levelOf(f, pLid) !== 'avoid')
const seaLeak = seaFoods.filter((f) => ruleIds(f, pThy).some((x) => x.startsWith('thy-lid')))
const rawMiss = rawFoods.filter((f) => !ruleIds(f, pTx).includes('blood-hsct-raw') && levelOf(f, pTx) !== 'avoid')
const rawLeak = rawFoods.filter((f) => ruleIds(f, pBl).includes('blood-hsct-raw'))
if (seaMiss.length) hit('전수: 저요오드식에서 피하세요가 아닌 해조류', `${seaMiss.length}종 — ${seaMiss.slice(0, 15).map((f) => f.name).join(', ')}`)
if (seaLeak.length) hit('전수: 저요오드식 아닌데 안내가 붙은 해조류', `${seaLeak.length}종`)
if (rawMiss.length) hit('전수: 이식 뒤 날것인데 피하세요가 아님', `${rawMiss.length}종 — ${rawMiss.slice(0, 15).map((f) => f.name).join(', ')}`)
if (rawLeak.length) hit('전수: 이식 아닌데 날것 안내', `${rawLeak.length}종`)

/* 엔진의 해조류 태그가 잣대보다 넓게 잡은 것(오탐 후보) — 이름만 보여 드린다 */
const engineSea = FOODS.filter((f) => ruleIds(f, pLid).includes('thy-lid-seaweed'))
const extra = engineSea.filter((f) => !SEA.test(f.name))

/* ── 보고 ── */
const tally = (prefix: string) => [...seen].filter(([k]) => k.startsWith(prefix)).map(([k, n]) => `${k.slice(prefix.length)} ${n}`).join(' · ')
console.log(`새 암종 무작위 시험 — 환자 ${PEOPLE}명, 씨앗 ${process.env.SEED ?? 20261204}`)
console.log(`  암종: ${tally('암종:')}`)
console.log(`  시기: ${tally('시기:')}`)
console.log(`  새 규칙이 켜진 횟수: ${['thy-lid-seaweed', 'thy-lid-others', 'blood-hsct-raw', 'blood-hsct-produce', 'bil-pert-whipple', 'bil-fat-cause'].map((id) => `${id} ${seen.get('규칙:' + id) ?? 0}`).join(' · ')}`)
const picked = CANCER_CATALOG.filter((e) => seen.has('목록:' + e.id)).length
console.log(`  '그 밖의 암' 목록에서 고른 항목: ${picked}/${CANCER_CATALOG.length} · 며칠치 ${seen.get('며칠치') ?? 0}번 · 저요오드식 식단 음식 ${seen.get('저요오드식 식단 음식') ?? 0}개`)
console.log(`  잣대 음식: 해조류 ${seaFoods.length} · 날것 ${rawFoods.length} · 소금 ${saltFoods.length} · 생과일·채소 ${freshFoods.length} · 생선·유제품 ${fishDairy.length}`)
console.log(`  엔진이 해조류로 본 것 ${engineSea.length}종 중 잣대 이름에 없는 것 ${extra.length}종${extra.length ? ' — ' + extra.slice(0, 20).map((f) => f.name).join(', ') : ''}`)
const never = CANCER_CATALOG.filter((e) => !seen.has('목록:' + e.id)).map((e) => e.id)
if (never.length && PEOPLE >= 1000) console.log(`  한 번도 안 고른 목록 항목: ${never.join(', ')}`)
if (found.size) {
  console.log(`■ 걸린 것 ${found.size}종`)
  for (const [k, v] of found) console.log(`■ ${k} — ${v.n}건\n    ${v.first.join('\n    ')}`)
  process.exitCode = 1
} else console.log('문제 없음')
