/**
 * 소식지 '같은 음식, 다른 답' 검사 (2026-12-22).
 * build-newsletter.py 의 SAME 줄을 읽어, 상황 이름을 환자 정보로 바꾼 뒤 판정 엔진으로 다시 판정한다.
 * 바탕은 '그 밖의 암'·치료를 마친 뒤 — 특정 암에만 붙는 판정이 '증상이 없을 때' 같은 말에 섞이지 않게.
 * 쓰는 법: node_modules/.bin/jiti scripts/promo/check-newsletter-foods.ts  (틀리면 종료 코드 1)
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { evaluateFood } from '../../src/engine/rules'
import { FOODS } from '../../src/data/foods'
import { restoreState } from '../../src/lib/store'

const SCENE: Record<string, object> = {
  '와파린을 드실 때': { medications: ['warfarin'] },
  '드시는 약이 없을 때': {}, '치료를 마친 뒤': {}, '불편한 증상이 없을 때': {},
  '항암 중 호중구가 낮을 때': { phase: 'neutropenia', conditions: ['호중구감소증'] },
  '삼키기 힘들 때': { conditions: ['연하곤란'] }, '입맛이 없을 때': { conditions: ['식욕부진'] },
  '입안이 헐었을 때': { conditions: ['구강점막염'] }, '설사할 때': { conditions: ['설사'] },
  '콩팥 기능이 떨어졌을 때': { conditions: ['신기능저하'] },
  '갑상선암 저요오드식 기간': { cancer: 'thyroid', subtypes: ['방사성요오드치료예정'] },
  '저요오드식이 끝난 뒤': { cancer: 'thyroid' },
  '혈액암, 조혈모세포 이식 뒤': { cancer: 'blood', subtypes: ['조혈모세포이식'] },
}
const P = (o: object) => restoreState({ patient: { cancer: 'other', phase: 'survivorship', weightKg: 60, heightCm: 165, age: 60, sex: 'F', subtypes: [], conditions: [], medications: [], onboarded: true, ...o } } as never, new Date().toISOString().slice(0, 10) as never).patient

const here = dirname(fileURLToPath(import.meta.url))
const src = readFileSync(join(here, 'build-newsletter.py'), 'utf8')
const rows = [...src.matchAll(/\('([^']+)', '([^']+)', \('([^']+)', '(\w+)'\), \('([^']+)', '(\w+)'\)\)/g)]
let bad = 0
for (const [, name, id, la, lva, lb, lvb] of rows) {
  const f = FOODS.find((x) => x.id === id)
  if (!f) { console.log(`✕ ${name}: 음식 id ${id} 없음`); bad++; continue }
  for (const [label, want] of [[la, lva], [lb, lvb]]) {
    const o = SCENE[label]
    if (!o) { console.log(`✕ ${name}: 상황 '${label}' 을 환자 정보로 못 바꿈 — SCENE 에 더할 것`); bad++; continue }
    const got = evaluateFood(f, P(o) as never).level
    if (got !== want) { console.log(`✕ ${name} / ${label}: 쪽에는 ${want}, 엔진은 ${got}`); bad++ }
  }
}
console.log(`■ 소식지 음식 예시 ${rows.length}쌍 — ${bad ? `틀림 ${bad}` : '모두 엔진과 같음'}`)
if (!rows.length || bad) process.exit(1)
