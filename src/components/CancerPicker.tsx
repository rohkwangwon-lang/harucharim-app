import { useState } from 'react'
import { CANCERS, CANCER_BY_ID } from '../data/cancers'
import { CATALOG_BY_ID, CATALOG_GROUPS, searchCatalog, type CatalogEntry } from '../data/cancerCatalog'
import type { CancerId, PatientContext } from '../data/types'

/**
 * 암종 고르기 — 처음 설정과 내 정보가 같이 쓴다(2026-12-04).
 *
 * 위에는 암종에 따라 권고가 달라지는 열세 묶음을 단추로 둔다. 그 아래 '그 밖의 암' 을 열면
 * 산정특례로 등록되는 암 전부를 이름·상병 코드로 찾아 고를 수 있다(data/cancerCatalog.ts).
 * 목록에서 고른 암이 묶음에 들면(설암 → 두경부암) 그 묶음의 권고를, 들지 않으면 공통 권고를 드린다.
 *
 * 암종을 바꾸면 이전 암종의 세부 사항은 뜻을 잃는다 — 같이 비운다.
 */
export function CancerPicker({
  patient, onChange, wide = false
}: {
  patient: PatientContext
  onChange: (patch: Partial<PatientContext>) => void
  /** 내 정보처럼 넓은 화면이면 세 줄로 */
  wide?: boolean
}) {
  const detail = patient.cancerDetail ? CATALOG_BY_ID[patient.cancerDetail] : undefined
  const fromList = !!detail && detail.profile === patient.cancer
  const [open, setOpen] = useState(patient.cancer === 'other' || fromList)
  const [q, setQ] = useState('')

  const pickProfile = (id: CancerId) => onChange({ cancer: id, cancerDetail: undefined, subtypes: [] })
  /* 목록의 '유방암' 처럼 묶음과 이름이 같은 것은 위의 단추를 누른 것과 같다 */
  const pickEntry = (e: CatalogEntry) => e.id === e.profile ? pickProfile(e.profile) : onChange({
    cancer: e.profile,
    cancerDetail: e.id,
    subtypes: e.profile === patient.cancer ? patient.subtypes : []
  })

  const found = searchCatalog(q)
  const main = CANCERS.filter((c) => c.id !== 'other')

  return (
    <div>
      <div className={`grid grid-cols-2 gap-2 ${wide ? 'sm:grid-cols-3' : ''}`}>
        {main.map((c) => {
          const on = patient.cancer === c.id && !fromList
          return (
            <button
              key={c.id}
              onClick={() => pickProfile(c.id)}
              aria-pressed={on}
              className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                on ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              {c.name}
            </button>
          )
        })}
      </div>

      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`mt-2 flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
          fromList || patient.cancer === 'other'
            ? 'border-brand-500 bg-brand-50 text-brand-800'
            : 'border-dashed border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
        }`}
      >
        <span>
          {fromList && detail ? <>선택: {detail.name}</> : '그 밖의 암 — 이름으로 찾기'}
          <span className="mt-0.5 block text-[11px] font-normal text-stone-500">
            건강보험 산정특례로 등록되는 암을 모두 찾으실 수 있습니다
          </span>
        </span>
        <span aria-hidden className="text-stone-400">{open ? '▲' : '▼'}</span>
      </button>

      {fromList && detail && (
        <p className="mt-2 rounded-lg bg-stone-50 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
          {detail.profile === 'other'
            ? (detail.hint ?? '')
            : `${detail.name}은(는) ${CANCER_BY_ID[detail.profile].name} 권고로 안내합니다.`}
        </p>
      )}

      {open && (
        <div className="mt-2 rounded-xl bg-white p-3 ring-1 ring-stone-200">
          <label className="block">
            <span className="sr-only">암 이름 찾기</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="암 이름이나 상병 코드(예: 신장암, C64)"
              aria-label="암 이름이나 상병 코드로 찾기"
              className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </label>
          <div className="mt-2 max-h-72 overflow-y-auto">
            {found.length === 0 && (
              <p className="px-1 py-3 text-xs text-stone-500">
                찾는 이름이 없습니다. 다른 이름으로 찾아보시거나, 비슷한 갈래에서 고르세요.
                정 없으면 "원발 부위를 모르는 암" 을 고르셔도 공통 권고는 모두 받으실 수 있습니다.
              </p>
            )}
            {CATALOG_GROUPS.map((g) => {
              const list = found.filter((e) => e.group === g)
              if (!list.length) return null
              return (
                <div key={g} className="mb-2">
                  <p className="sticky top-0 bg-white px-1 py-1 text-[11px] font-bold text-stone-500">{g}</p>
                  <div className="space-y-1">
                    {list.map((e) => {
                      const on = fromList && detail?.id === e.id
                      return (
                        <button
                          key={e.id}
                          onClick={() => pickEntry(e)}
                          aria-pressed={on}
                          className={`flex w-full items-baseline justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                            on ? 'border-brand-500 bg-brand-50' : 'border-stone-100 bg-white hover:bg-stone-50'
                          }`}
                        >
                          <span className={`text-sm ${on ? 'font-semibold text-brand-800' : 'text-stone-700'}`}>{e.name}</span>
                          <span className="shrink-0 text-[10px] text-stone-400">
                            {e.profile === 'other' ? '공통 권고' : CANCER_BY_ID[e.profile].name}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
