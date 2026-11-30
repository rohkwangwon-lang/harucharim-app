/**
 * 가입 없이 보는 한 끼 예시(2026-11-30)가 앱과 같은 말을 하는가.
 *
 * 예시는 처음 오신 분이 계정을 만들기 전에 보는 유일한 '진짜 결과' 다. 그래서
 *  - 한 상의 꼴(밥 + 담으신 것 + 반찬)을 갖추는가
 *  - 입안이 헌 날에는 담으신 된장찌개가 빠지고, 남은 한 상에 신 것·매운 것·짠 것·거친 것이 없는가
 *  - 장보기가 비지 않는가
 *  - 화면이 '예시·가상의 환자' 를 밝히고, 진료를 대신하지 않는다고 적는가
 *  - 처음 설정에서 '알게 된 경로' 를 뺐고, 그 물음은 통계 동의 창에서 동의하실 때만 쓰이는가
 * 를 본다. 기대값은 엔진에서 빌리지 않는다 — 음식 태그를 직접 대조한다.
 */
import { readFileSync } from 'node:fs'
import { sampleMeal, sampleShop, samplePlanDays, SAMPLE_PICK, SAMPLE_PATIENT } from '../../src/lib/sample'
import { evaluateFood, verdictBecause } from '../../src/engine/rules'
import { FOODS, mealRole } from '../../src/data/foods'

const bads: string[] = []
const no = (cond: boolean, msg: string) => { if (cond) bads.push(msg) }
const byName = new Map(FOODS.map((f) => [f.name, f]))

/* 1. 평소 — 담으신 것 + 밥 + 반찬 둘 이상 */
const a = sampleMeal()
no(!a.rows.some((r) => r.chosen && r.name === SAMPLE_PICK.name), `평소 점심에 담으신 ${SAMPLE_PICK.name} 가 없다`)
no(!a.rows.some((r) => /밥|죽/.test(r.name) && !r.chosen), '평소 점심에 밥(바탕)이 없다 — 한 상이 아니다')
const sides = (rows: typeof a.rows) => rows.filter((r) => !r.chosen && byName.get(r.name) && ['side', 'main'].includes(mealRole(byName.get(r.name)!)))
no(sides(a.rows).length < 2, `평소 점심의 반찬이 ${sides(a.rows).length}가지뿐 — 과일·음료 말고 반찬 둘은 있어야 한 상 예시가 된다`)
no(a.rows.some((r) => !r.chosen && !r.why), '추천 항목에 이유 한 줄이 비었다')
no(a.removed.length > 0, `평소에 빠진 것이 있다: ${a.removed.map((r) => r.name).join(', ')}`)
no(a.dayKcal < a.target.kcal[0] * 0.9 || a.dayKcal > a.target.kcal[1] * 1.1, `하루 합계 ${a.dayKcal} kcal 가 목표 ${a.target.kcal.join('~')} 에서 멀다 — 화면 문구('목표에 맞춘 것')가 거짓이 된다`)
no(a.rows.some((r) => r.tag && /제철/.test(r.tag)), '제철 딱지가 남았다 — 고정한 날짜라 계절이 어긋난다')

/* 2. 입안이 헌 날 — 된장찌개가 빠지고, 남은 것에 걸리는 태그가 없다 */
const b = sampleMeal(['구강점막염'])
no(!b.removed.some((r) => r.name === SAMPLE_PICK.name), `구강점막염인데 ${SAMPLE_PICK.name} 가 빠지지 않았다`)
no(b.rows.some((r) => r.chosen), '구강점막염 점심에 담으신 것이 그대로 남았다')
no(b.rows.length < 2 || sides(b.rows).length < 1, `구강점막염 점심이 ${b.rows.map((r) => r.name).join('+')} — 반찬 하나는 있어야 한다`)
const SORE = ['매운맛', '산성강함', '거친질감', '고나트륨']
for (const r of b.rows) {
  const f = byName.get(r.name)
  no(!f, `예시 음식 "${r.name}" 를 자료에서 찾지 못했다`)
  const hit = f?.tags.filter((t) => SORE.includes(t))
  no(!!hit?.length, `입안이 헌 날 점심에 "${r.name}"(${hit?.join(',')}) 가 올랐다`)
}

/* 3. 며칠 치·장보기 */
const s = sampleShop(3)
no(s.itemCount < 10 || s.groups.length < 3, `장보기가 ${s.itemCount}가지 · ${s.groups.length}갈래뿐`)
const d = samplePlanDays(3)
no(d.length !== 3 || d.some((x) => x.meals.length < 3), '사흘 치 식단에 끼니가 모자란 날이 있다')

/* 4. 화면 문구 */
const view = readFileSync(new URL('../../src/components/SamplePreview.tsx', import.meta.url), 'utf8')
for (const must of ['예시', '가상의 환자', '진료를 대신하지 않습니다', '로그인하신 뒤']) no(!view.includes(must), `예시 화면에 '${must}' 가 없다`)
for (const bad of ['무료', '전문의가 만든', '면역력', '치료 효과', '재발을 막']) no(view.includes(bad), `예시 화면에 쓰지 않기로 한 말 '${bad}' 가 있다`)
const onb = readFileSync(new URL('../../src/components/Onboarding.tsx', import.meta.url), 'utf8')
no(!onb.includes('<SamplePreview'), '첫 화면에 예시가 연결되지 않았다')
no(!onb.includes('가입 없이 한 끼 예시 보기'), "첫 화면에 '가입 없이 한 끼 예시 보기' 단추가 없다")
no(/steps\s*=[^\n]*\n?[^\n]*알게 된 경로/.test(onb) || onb.includes('step === 5'), "처음 설정에 '알게 된 경로' 가 남았다 — 첫 식단 전에 묻지 않기로 했다")
const ask = readFileSync(new URL('../../src/components/StatsAsk.tsx', import.meta.url), 'utf8')
no(!/if \(yes && source\) setSource\(source\)/.test(ask), "통계 동의 창이 '알게 된 경로' 를 동의 없이도 남길 수 있다")
no(!ask.includes('SOURCES.map'), "통계 동의 창에 '알게 된 경로' 고르기가 없다 — 이 값을 받을 곳이 사라졌다")

/* 5. '피하세요' 가 무엇 때문인지 — 증상·약만으로 붙은 것만 '때문에' 라고 말한다 */
const pt = (extra: object) => ({ ...SAMPLE_PATIENT, ...extra }) as typeof SAMPLE_PATIENT
const mandarin = FOODS.find((f) => f.name === '귤')!
const grapefruit = FOODS.find((f) => f.name === '자몽')!
const m1 = verdictBecause(evaluateFood(mandarin, pt({ conditions: ['구강점막염'] })))
no(!(m1.only && m1.names.join() === '구강점막염'), `입안이 헌 분의 귤 판정 근거가 ${JSON.stringify(m1)} — '구강점막염 때문' 이어야 한다`)
const g1 = verdictBecause(evaluateFood(grapefruit, pt({ phase: 'during_chemo', medications: ['tamoxifen'] })))
no(!g1.names.includes('타목시펜'), `타목시펜 드시는 분의 자몽 판정에 약 이름이 없다: ${JSON.stringify(g1)} — 화면에 영문 id 가 나가면 안 된다`)
no(g1.only, '자몽은 치료 중 공통 규칙도 걸리는데 \'타목시펜 때문에\' 라고만 말한다 — 약을 끊어도 판정이 남는다')
no(verdictBecause(evaluateFood(mandarin, SAMPLE_PATIENT)).names.length > 0, '평소 귤에 조건 이름이 붙었다')

console.log(bads.length
  ? `예시 검사 — 문제 ${bads.length}종\n` + bads.map((x) => '■ ' + x).join('\n')
  : `예시 검사 완료 — 평소 점심 ${a.rows.map((r) => r.name).join('+')} / 입안이 헌 날 ${b.rows.map((r) => r.name).join('+')} / 장보기 ${s.itemCount}가지, 문제 없음`)
if (bads.length) process.exitCode = 1
