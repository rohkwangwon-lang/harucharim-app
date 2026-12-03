/**
 * 암종 목록 검사(2026-12-04).
 *
 * 환자분이 자기 암을 고르실 때 그 암이 목록에 있어야 한다 — 산정특례로 등록되는 암 전부.
 * 그리고 고른 암에 따라 엉뚱한 권고가 붙지 않아야 한다.
 *
 *   1. 산정특례 범위(C00–C97, D00–D09, D32–D33, D37–D48)의 세 자리 코드가 모두 어느 항목엔가 들어 있다
 *      (ICD-10 에 없는 코드 — C27~C29, C35~C36, C42, C59, C87, C89, D08 — 는 뺀다)
 *   2. 모든 항목이 있는 묶음(profile)을 가리키고, id 가 겹치지 않는다
 *   3. 이름·다른 이름·코드로 찾아진다
 *   4. 치료 날짜가 있는 안내(저요오드식·이식 뒤 날것·휘플 수술 뒤 효소)는 세부 사항을 고르셨을 때만 켜진다
 *   5. '그 밖의 암' 에는 암종 규칙이 하나도 없다 — 근거 없이 지어내지 않는다
 */
import { CANCER_CATALOG, CATALOG_BY_ID, searchCatalog, cancerDisplayName } from '../../src/data/cancerCatalog'
import { CANCERS, CANCER_BY_ID } from '../../src/data/cancers'
import { FOODS } from '../../src/data/foods'
import { evaluateFood, activeRules } from '../../src/engine/rules'
import { DEFAULT_PATIENT } from '../../src/lib/store'
import type { PatientContext } from '../../src/data/types'

const bads: string[] = []
const no = (cond: boolean, msg: string) => { if (cond) bads.push(msg) }

/* ── 1. 범위 ─────────────────────────────────────────── */
const NOT_IN_ICD = new Set(['C27', 'C28', 'C29', 'C35', 'C36', 'C42', 'C59', 'C87', 'C89', 'D08'])
const want: string[] = []
const push = (L: string, a: number, b: number) => { for (let i = a; i <= b; i++) { const c = L + String(i).padStart(2, '0'); if (!NOT_IN_ICD.has(c)) want.push(c) } }
push('C', 0, 97); push('D', 0, 9); push('D', 32, 33); push('D', 37, 48)
const covered = new Set(CANCER_CATALOG.flatMap((e) => e.codes.map((c) => c.slice(0, 3))))
const missing = want.filter((c) => !covered.has(c))
no(missing.length > 0, `산정특례 범위인데 목록에 없는 코드 ${missing.length}개: ${missing.join(', ')}`)
/* 범위 밖 코드가 끼면 '중증 등록 암' 이라는 말이 틀린다 */
const wantSet = new Set(want)
const outside = [...covered].filter((c) => !wantSet.has(c))
no(outside.length > 0, `산정특례 범위 밖 코드가 목록에 있음: ${outside.join(', ')}`)

/* ── 2. 묶음 ─────────────────────────────────────────── */
no(new Set(CANCER_CATALOG.map((e) => e.id)).size !== CANCER_CATALOG.length, '목록 id 가 겹침')
for (const e of CANCER_CATALOG) {
  no(!CANCER_BY_ID[e.profile], `${e.id} — 없는 묶음 '${e.profile}' 을 가리킴`)
  no(!e.name.trim(), `${e.id} — 이름이 비었음`)
  no(e.profile === 'other' && !e.hint, `${e.id} — 공통 권고로 가는 암인데 안내 한 줄(hint)이 없음`)
}
/* 묶음마다 목록에 대표 항목이 있어야 '그 밖의 암' 에서 찾아도 길을 잃지 않는다 */
for (const c of CANCERS) no(!CANCER_CATALOG.some((e) => e.profile === c.id), `묶음 '${c.name}' 으로 가는 항목이 목록에 없음`)

/* ── 3. 찾기 ─────────────────────────────────────────── */
const FIND: [string, string][] = [
  ['신장암', 'kidney'], ['콩팥', 'kidney'], ['C64', 'kidney'], ['c64', 'kidney'], ['설암', 'tongue'],
  ['갑상선', 'thyroid'], ['림프종', 'blood'], ['담낭', 'biliary']
]
for (const [q, id] of FIND) {
  const got = searchCatalog(q).map((e) => e.id)
  no(!got.some((g) => g === id || g.startsWith(id) || CATALOG_BY_ID[g]?.profile === id), `'${q}' 로 찾으면 ${id} 이(가) 나와야 함 — 나온 것: ${got.slice(0, 5).join(', ') || '없음'}`)
}
no(searchCatalog('').length !== CANCER_CATALOG.length, '빈 찾기는 목록 전체를 보여야 함')
no(cancerDisplayName({ cancer: 'other', cancerDetail: 'kidney' }, '그 밖의 암') !== CATALOG_BY_ID.kidney.name, '그 밖의 암에서 고른 이름이 화면 이름이 되지 않음')
no(cancerDisplayName({ cancer: 'lung' }, '폐암') !== '폐암', '세부 암이 없으면 묶음 이름이 화면 이름이어야 함')

/* ── 4. 세부 사항을 골랐을 때만 켜지는 안내 ───────────── */
const base: PatientContext = { ...DEFAULT_PATIENT, onboarded: true, phase: 'post_op', conditions: [], medications: [] }
const food = (pred: (n: string) => boolean) => FOODS.find((f) => pred(f.name))
const has = (p: PatientContext, ruleId: string, f: ReturnType<typeof food>) => !!f && evaluateFood(f, p).hits.some((h) => h.rule.id === ruleId)
const STRICT: [PatientContext['cancer'], NonNullable<PatientContext['subtypes']>[number], string, ReturnType<typeof food>][] = [
  ['thyroid', '방사성요오드치료예정', 'thy-lid-seaweed', food((n) => /미역국/.test(n))],
  ['blood', '조혈모세포이식', 'blood-hsct-raw', food((n) => /^(초밥 모듬|육회|광어회)$/.test(n))],
  ['biliary', '췌십이지장절제', 'bil-pert-whipple', food((n) => /삼겹살|튀김/.test(n))]
]
for (const [cancer, sub, ruleId, f] of STRICT) {
  no(!f, `${ruleId} — 시험할 음식을 찾지 못함`)
  no(has({ ...base, cancer, subtypes: [] }, ruleId, f), `${ruleId} — 세부 사항을 고르지 않았는데 켜짐(${f?.name})`)
  no(!has({ ...base, cancer, subtypes: [sub] }, ruleId, f), `${ruleId} — '${sub}' 를 골랐는데 ${f?.name} 에 붙지 않음`)
}
/* 저요오드식에서 소금까지 막으면 안 된다(미국갑상선학회 권고 57 — 요오드 없는 소금은 제한하지 않음) */
{
  const salt = food((n) => n === '소금' || n === '천일염')
  if (salt) no(evaluateFood(salt, { ...base, cancer: 'thyroid', subtypes: ['방사성요오드치료예정'] }).hits.some((h) => h.rule.id.startsWith('thy-lid')), '저요오드식 안내가 소금에 붙음')
}

/* ── 5. 그 밖의 암 ───────────────────────────────────── */
no(CANCER_BY_ID.other.rules.length > 0, '그 밖의 암에 암종 규칙이 생김 — 근거가 있으면 따로 묶음을 세울 것')
no(activeRules({ ...base, cancer: 'other', cancerDetail: 'kidney' }).some((h) => h.source === '암종'), '그 밖의 암인데 암종 규칙이 켜짐')

const groups = new Set(CANCER_CATALOG.map((e) => e.group)).size
console.log(bads.length
  ? `암종 목록 검사 — 문제 ${bads.length}종\n` + bads.map((b) => '■ ' + b).join('\n')
  : `암종 목록 검사 완료 — 목록 ${CANCER_CATALOG.length}항목·${groups}갈래, 산정특례 세 자리 코드 ${want.length}개 모두 덮음, 묶음 ${CANCERS.length}개, 문제 없음`)
if (bads.length) process.exitCode = 1
