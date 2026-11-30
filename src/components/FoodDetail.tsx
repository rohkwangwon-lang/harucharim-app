import { mayBeWholePack, WHOLE_PACK_NOTE } from '../lib/portion'
import { useState } from 'react'
import type { Food, MealSlot, PatientContext } from '../data/types'
import { MEAL_SLOTS } from '../data/types'
import { evaluateFood, howToLines, verdictBecause } from '../engine/rules'
import { foodContribution, missingMacros, NUTRIENT_META, fmt } from '../engine/nutrition'
import { REF_BY_ID } from '../data/references'
import { CiteList, RefLink } from './Sources'
import { EvidenceBadge, HowTo, LevelBadge } from './ui'

/** 식품 상세 — 하단 시트 형태 */
export function FoodDetail({
  food,
  patient,
  onClose,
  onAdd,
  defaultMeal
}: {
  food: Food
  patient: PatientContext
  onClose: () => void
  onAdd: (servings: number, meal: MealSlot) => void
  /** 검색 화면에서 미리 정해 둔 끼니가 있으면 그것을 기본값으로 */
  defaultMeal?: MealSlot
}) {
  const [meal, setMeal] = useState<MealSlot>(defaultMeal ?? '점심')
  const [servings, setServings] = useState(1)
  const verdict = evaluateFood(food, patient, 1)
  const per = foodContribution(food, servings)

  const shown = NUTRIENT_META.filter((m) => typeof per[m.key] === 'number' && per[m.key]! > 0)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-stone-900/40" onClick={onClose} />
      <div className="relative flex max-h-[85vh] max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white sm:rounded-3xl">
        {/* 헤더 */}
        <div className="shrink-0 border-b border-stone-100 px-5 pb-3 pt-4">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-200 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-stone-900">{food.name}</h3>
              <p className="mt-0.5 text-xs text-stone-500">
                {food.group} · {food.auto ? food.serving.label : `1회 제공량 ${food.serving.label} (${food.serving.g} g)`}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {food.cuisine && food.cuisine !== '무관' && (
                  <span className="chip bg-stone-100 text-stone-500">{food.cuisine}</span>
                )}
                {food.season && food.season.length > 0 && (
                  <span className="chip bg-accent-100 text-accent-700">제철 {food.season.join('·')}</span>
                )}
                {food.form === 'ingredient' && (
                  <span className="chip bg-warn-100 text-warn-700">식재료</span>
                )}
                {food.maker && <span className="chip bg-stone-100 text-stone-500">{food.maker}</span>}
              </div>
            </div>
            {verdict.level && <LevelBadge level={verdict.level} />}
          </div>
          {/* 판정이 무엇에 따른 것인지 — '피하세요' 가 평생 금지로 읽히지 않게(2026-11-30) */}
          {(verdict.level === 'avoid' || verdict.level === 'caution') && (
            <p className="mt-2 text-[12px] leading-relaxed text-stone-500">
              {(() => {
                const b = verdictBecause(verdict)
                return b.names.length > 0 && (
                  <strong className="text-stone-700">{b.names.join('·')} {b.only ? '때문에' : '등에 따라'} 붙은 판정입니다. </strong>
                )
              })()}
              지금 넣어 두신 암종·치료 시기·증상·약을 기준으로 따진 것이라, 이것이 바뀌면 판정도 다시 따집니다.
            </p>
          )}
          {/* 어떻게 드시면 되는가 — 판정 바로 아래, 이유 글을 펴 보지 않아도 보이는 자리 */}
          {howToLines(verdict).length > 0 && (
            <div className="mt-2.5 rounded-lg bg-brand-50 px-3 py-2">
              <p className="text-[11px] font-bold text-brand-800">드시는 방법</p>
              <HowTo lines={howToLines(verdict)} />
            </div>
          )}
          {mayBeWholePack(food) && (
            <p className="mt-2.5 rounded-lg bg-warn-50 px-3 py-2 text-xs leading-relaxed text-warn-800">
              {WHOLE_PACK_NOTE}
            </p>
          )}
          {food.auto && (
            <p className="mt-2.5 rounded-lg bg-stone-50 px-3 py-2 text-[11px] leading-relaxed text-stone-500">
              식품의약품안전처 공공데이터에서 자동으로 들여온 항목입니다.
              <strong className="text-stone-700"> 영양성분 값은 식약처 자료</strong>라 신뢰할 수 있지만,
              임상 판정은 성분으로 확인할 수 있는 것(나트륨·당·지방 등)과,
              이름으로 알 수 있는 것(회·초밥 같은 날것, 햄·소시지 같은 가공육, 자몽)까지만 붙어 있습니다.
              그 밖에 조리법이나 가공 방식에 따른 판단은 빠져 있을 수 있으니,
              걱정되시는 것은 담당 의료진께 여쭤보십시오.
            </p>
          )}
          {food.note && (
            <p className="mt-2.5 rounded-lg bg-stone-50 px-3 py-2 text-xs leading-relaxed text-stone-600">
              {food.note}
            </p>
          )}
        </div>

        {/* 담기 조작 — 스크롤과 상관없이 늘 보이도록 헤더 바로 아래 둔다 */}
        <div className="shrink-0 border-b border-stone-100 bg-stone-50/60 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-[11px] font-medium text-stone-500">양</span>
            <div className="flex items-center gap-1">
              <button
                className="h-8 w-8 rounded-lg bg-white text-stone-600 ring-1 ring-stone-200 disabled:opacity-30"
                disabled={servings <= 0.5}
                onClick={() => setServings((v) => Math.max(0.5, Math.round((v - 0.5) * 10) / 10))}
              >−</button>
              <span className="w-16 text-center text-sm font-semibold tabular-nums text-stone-900">
                {servings}인분
              </span>
              <button
                className="h-8 w-8 rounded-lg bg-white text-stone-600 ring-1 ring-stone-200"
                onClick={() => setServings((v) => Math.round((v + 0.5) * 10) / 10)}
              >＋</button>
            </div>
            <span className="ml-auto text-right text-[11px] leading-tight text-stone-500">
              {Math.round(food.serving.g * servings)} g<br />
              <span className="font-medium text-stone-700">{Math.round(per.kcal ?? 0)} kcal</span>
            </span>
          </div>

          <div className="mt-2 flex gap-1.5">
            {MEAL_SLOTS.map((m) => (
              <button
                key={m}
                onClick={() => setMeal(m)}
                className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                  meal === m
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-stone-300 bg-white text-stone-600'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {/* 이 암종에서의 판단 */}
          {(verdict.hits.length > 0 || verdict.interactions.length > 0) && (
            <div className="mb-5">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-400">
                이 환자에게 해당되는 내용
              </h4>
              <div className="space-y-2">
                {verdict.hits.map((h) => (
                  <div key={h.rule.id} className="rounded-xl border border-stone-200 p-3">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <LevelBadge level={h.rule.level} />
                      {h.source === '알레르기' ? <span className="chip bg-danger-100 text-danger-800">내가 고른 알레르기</span> : <EvidenceBadge level={h.rule.evidence} />}
                      <span className="chip bg-stone-100 text-stone-500">
                        {h.source === '증상' ? h.sourceLabel : h.source}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-stone-900">{h.rule.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">{h.rule.reason}</p>
                    <RefList ids={h.rule.refIds} />
                  </div>
                ))}
                {verdict.interactions.map((h) => (
                  <div key={h.interaction.id} className="rounded-xl border border-accent-200 bg-accent-50/50 p-3">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <LevelBadge level={h.interaction.level} />
                      <EvidenceBadge level={h.interaction.evidence} />
                      <span className="chip bg-accent-100 text-accent-700">약물 상호작용</span>
                    </div>
                    <p className="text-sm font-semibold text-stone-900">{h.interaction.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">{h.interaction.reason}</p>
                    <RefList ids={h.interaction.refIds} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 성분표 */}
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-400">
{servings}인분 ({Math.round(food.serving.g * servings)} g) 기준 영양성분
          </h4>
          <div className="overflow-hidden rounded-xl border border-stone-200">
            <table className="w-full text-sm">
              <tbody>
                {shown.map((m, i) => (
                  <tr key={m.key} className={i % 2 ? 'bg-stone-50/60' : ''}>
                    <td className="px-3 py-1.5 text-stone-600">{m.label}</td>
                    <td className="px-3 py-1.5 text-right font-medium tabular-nums text-stone-900">
                      {fmt(per[m.key]!, m.digits)}
                      <span className="ml-1 text-xs font-normal text-stone-400">{m.unit}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/*
            * 이 숫자가 어디서 왔는지 밝힌다.
            * 성분값 출처를 참고문헌 목록에 넣어 두고도 화면 어디에서도 쓰지 않아,
            * 환자분은 이 값이 어느 자료의 것인지 알 길이 없었다.
            */}
          <p className="mt-2 text-[11px] leading-relaxed text-stone-500">
            <span className="font-semibold text-stone-600">영양성분 출처 </span>
            {(food.auto ? ['kfda-db'] : ['rda-table', 'kfda-db']).map((id, i) => {
              const r = REF_BY_ID[id]
              return r ? <span key={id}>{i > 0 && ' · '}<RefLink r={r} /></span> : null
            })}
          </p>

          {missingMacros(food).length > 0 && (
            <p className="mt-2 rounded-lg bg-warn-50 px-3 py-2 text-[11px] leading-relaxed text-warn-700">
              이 제품은 원본 자료에 <strong>{missingMacros(food).join('·')}</strong> 값이 없어 표시하지 않았습니다.
              들어 있지 않다는 뜻이 아니라 신고되지 않은 것이므로, 하루 합계에도 잡히지 않습니다.
            </p>
          )}

          {food.gi && (
            <p className="mt-2 text-xs text-stone-500">혈당지수(GI) {food.gi} — 포도당 100 기준</p>
          )}

          {food.tags.length > 0 && (
            <div className="mt-4">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-400">특성</h4>
              <div className="flex flex-wrap gap-1.5">
                {food.tags.map((t) => (
                  <span key={t} className="chip bg-stone-100 text-stone-600">{t}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 하단 액션 */}
        <div className="shrink-0 border-t border-stone-100 bg-white px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={onClose}>닫기</button>
            <button className="btn-primary flex-[2]" onClick={() => onAdd(servings, meal)}>
              {meal}에 {servings}인분 담기
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function RefList({ ids }: { ids: string[] }) {
  return <CiteList ids={ids} />
}
