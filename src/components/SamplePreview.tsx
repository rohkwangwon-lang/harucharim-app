import { useEffect, useMemo, useRef, useState } from 'react'
import { sampleMeal, samplePlanDays, sampleShop, SAMPLE_PICK, SAMPLE_WHO } from '../lib/sample'
import { CiteList, MealSourcesCard } from './Sources'

/**
 * 가입 없이 한 끼 예시 보기(2026-11-30).
 *
 * 처음 오신 분이 계정을 만들기 전에 "이 앱이 나한테 무엇을 해 주나" 를 30초 안에 보시게 한다.
 * 가상의 환자 한 분으로 실제 추천 엔진을 돌린 결과다(lib/sample.ts) — 그림으로 꾸민 것이 아니다.
 * 저장하지 않고, 서버로 아무것도 보내지 않는다. 로그인 없이 열린다.
 */
export function SamplePreview({ onClose }: { onClose: () => void }) {
  const [sore, setSore] = useState(false)
  const [allShop, setAllShop] = useState(false)
  const meal = useMemo(() => sampleMeal(sore ? ['구강점막염'] : []), [sore])
  const shop = useMemo(() => sampleShop(3), [])
  const days = useMemo(() => samplePlanDays(3), [])
  const closeRef = useRef<HTMLButtonElement>(null)

  /* 열리면 닫기 단추에 초점 — 화면 읽기 프로그램이 대화 상자 안에서 시작하게 */
  useEffect(() => { closeRef.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const SHOP_FIRST = 4
  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-stone-50" role="dialog" aria-modal="true" aria-labelledby="sample-title">
      <div className="shrink-0 border-b border-stone-200 bg-white px-5 pb-3 pt-[calc(0.9rem+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <h1 id="sample-title" className="text-base font-bold text-stone-900">가입 없이 둘러보기</h1>
          <button ref={closeRef} className="min-h-[44px] rounded-lg px-3 text-sm font-semibold text-stone-500 hover:bg-stone-100" onClick={onClose}>
            닫기
          </button>
        </div>
        <p className="mt-1 text-[13px] leading-relaxed text-stone-500">
          <span className="mr-1.5 rounded-full bg-stone-200 px-2 py-0.5 text-[11px] font-bold text-stone-700">예시</span>
          가상의 환자입니다 — {SAMPLE_WHO}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-6 pt-5">
        {/* 1. 내가 고른 음식에 나머지를 채운 한 끼 */}
        <section aria-labelledby="sample-1">
          <h2 id="sample-1" className="text-xl font-bold leading-snug text-stone-900 [text-wrap:balance]">
            {sore ? '입안이 헐었을 때의 점심' : `점심에 ${SAMPLE_PICK.name}를 드시고 싶다면`}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
            {sore
              ? '같은 분이 증상에서 \'구강점막염\' 을 고르시면, 담으신 음식도 다시 따져 보고 부드러운 것으로 한 상을 다시 짭니다.'
              : '드시고 싶은 것을 먼저 담으시면, 치료 시기와 몸 상태를 살펴 함께 드실 밥과 반찬을 채워 한 상으로 만듭니다.'}
          </p>

          {/* 증상 하나를 바꿔 보는 단추 — 같은 사람, 같은 날, 증상만 다르다 */}
          <div className="mt-3 flex gap-1.5" role="group" aria-label="몸 상태 바꿔 보기">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                aria-pressed={sore === v}
                onClick={() => setSore(v)}
                className={`min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                  sore === v ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-stone-300 bg-white text-stone-600'
                }`}
              >
                {v ? '입안이 헐었을 때' : '평소'}
              </button>
            ))}
          </div>

          {meal.removed.length > 0 && (
            <div className="mt-3 rounded-xl border border-danger-200 bg-danger-50 px-3.5 py-3">
              {meal.removed.map((r) => (
                <p key={r.name} className="text-sm leading-relaxed text-danger-700">
                  <strong>{r.name}</strong> — 입안이 헐어 있는 동안은 피하세요. {r.reason}
                </p>
              ))}
              {/* '피하세요' 가 평생 금지로 읽히지 않게 — 증상 하나 때문에 붙은 판정이라는 것을 밝힌다(외부 평가 지적) */}
              {meal.removed.map((r) => (
                <p key={r.name + '-scope'} className="mt-1 text-[12px] leading-relaxed text-stone-600">
                  '평소' 를 누르시면 같은 {r.name}가 그대로 담깁니다. 판정은 지금 넣어 두신 상태를 따라 바뀝니다.
                </p>
              ))}
              <CiteList ids={meal.removedRefIds} className="mt-1" />
            </div>
          )}

          <ul className="mt-3 space-y-2">
            {meal.rows.map((r) => (
              <li key={r.name} className={`rounded-xl bg-white px-3.5 py-3 ring-1 ${r.chosen ? 'ring-brand-400' : 'ring-stone-200'}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[15px] font-semibold text-stone-900">
                    {r.name} <span className="text-[13px] font-normal text-stone-500">{r.portion}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${r.chosen ? 'bg-brand-600 text-white' : 'bg-stone-100 text-stone-600'}`}>
                    {r.chosen ? '내가 담음' : '추천'}
                  </span>
                </div>
                {r.why && (
                  <p className="mt-1 text-[13px] leading-relaxed text-stone-600">
                    {r.tag && <span className="mr-1 font-semibold text-brand-700">{r.tag} ·</span>}
                    {r.why}
                  </p>
                )}
                {/* 이유의 출처 — 누르면 원문이 열린다(애플 1.4.1, 앱의 추천 화면과 같은 모양) */}
                <CiteList ids={r.refIds} className="mt-1" />
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-[13px] leading-relaxed text-stone-500">
            아침·간식·저녁도 같은 방식으로 채워, 하루 다섯 끼니를 합하면{' '}
            <strong className="tabular-nums text-stone-700">{meal.dayKcal.toLocaleString()} kcal · 단백질 {meal.dayProtein} g</strong>
            입니다. 이분의 하루 열량 목표 {meal.target.kcal[0].toLocaleString()}~{meal.target.kcal[1].toLocaleString()} kcal 에 맞춘 것입니다.
            앱에서는 음식마다 근거 등급과 출처를 눌러 보실 수 있습니다.
          </p>
          {/* 열량·단백질 목표와 영양성분 값의 출처 — 앱의 식단 화면과 같은 상자 */}
          <MealSourcesCard className="mt-3" />
        </section>

        {/* 2. 며칠 치 식단과 장보기 — 보호자를 위한 장면 */}
        <section aria-labelledby="sample-2" className="mt-8">
          <h2 id="sample-2" className="text-xl font-bold leading-snug text-stone-900 [text-wrap:balance]">
            가족이 장 보러 갈 때도
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
            며칠 치(최대 닷새) 식단을 한 번에 받고, 거기 드는 재료를 장보기 목록으로 모아 드립니다.
            식단표는 그림으로 저장해 냉장고에 붙여 두실 수 있습니다. 아래는 같은 분의 사흘 치입니다.
          </p>

          <div className="mt-3 space-y-2">
            {days.map((d) => (
              <div key={d.label} className="rounded-xl bg-white px-3.5 py-3 ring-1 ring-stone-200">
                <p className="text-[13px] font-bold text-brand-700">{d.label}</p>
                <dl className="mt-1 space-y-0.5 text-[13px] leading-relaxed">
                  {d.meals.map((m) => (
                    <div key={m.slot} className="flex gap-2">
                      <dt className="w-14 shrink-0 text-stone-400">{m.slot}</dt>
                      <dd className="text-stone-700">{m.names.join(' · ')}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-xl bg-white p-3.5 ring-1 ring-stone-200">
            <p className="text-sm font-bold text-stone-900">
              장보기 목록 <span className="font-normal text-stone-500">· 사흘 치 1인분, {shop.itemCount}가지</span>
            </p>
            <div className="mt-2 space-y-2.5">
              {(allShop ? shop.groups : shop.groups.slice(0, 3)).map((g) => (
                <div key={g.cat}>
                  <p className="text-[12px] font-semibold text-stone-500">{g.cat}</p>
                  <ul className="mt-0.5 text-[13px] leading-relaxed text-stone-700">
                    {(allShop ? g.items : g.items.slice(0, SHOP_FIRST)).map((it) => (
                      <li key={g.cat + it.name}>□ {it.name} <span className="tabular-nums text-stone-500">{it.qty}</span></li>
                    ))}
                    {!allShop && g.items.length > SHOP_FIRST && (
                      <li className="text-stone-400">외 {g.items.length - SHOP_FIRST}가지</li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
            <button
              className="mt-2.5 min-h-[44px] w-full rounded-lg border border-stone-300 text-sm font-semibold text-stone-600 hover:bg-stone-50"
              aria-expanded={allShop}
              onClick={() => setAllShop(!allShop)}
            >
              {allShop ? '접기' : '목록 전부 보기'}
            </button>
            <p className="mt-2 text-[12px] leading-relaxed text-stone-400">
              양은 집에서 1인분을 만들 때의 가늠입니다. 집에 있는 재료는 앱에서 빼실 수 있습니다.
            </p>
          </div>
        </section>

        <p className="mt-6 rounded-xl bg-stone-100 px-3.5 py-3 text-[13px] leading-relaxed text-stone-600">
          여기까지는 가입 없이 보실 수 있습니다. <strong className="text-stone-800">내 암종·치료 시기·증상·드시는 약에 맞춘 식단</strong>과
          식사 기록은 로그인하신 뒤에 쓰실 수 있습니다. 적어 두신 체중과 식단은 이 기기 안에만 저장됩니다.
          이 앱은 진료를 대신하지 않습니다.
        </p>
      </div>

      <div className="shrink-0 border-t border-stone-200 bg-white px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
        <button className="btn-primary min-h-[48px] w-full text-base" onClick={onClose}>
          내 상태에 맞춰 시작하기
        </button>
      </div>
    </div>
  )
}
