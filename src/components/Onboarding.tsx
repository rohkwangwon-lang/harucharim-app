import { useEffect, useState } from 'react'
import { DELETED_FLAG } from './DeleteAccount'
import { ALLERGENS } from '../data/allergens'
import { track } from '../lib/stats'
import { Tour } from './Tour'
import { SamplePreview } from './SamplePreview'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  checkSignUp, displayName, EMAIL_OPENS, emailOpen, lastProvider, MIN_PASSWORD, PROVIDER_LABEL,
  sendPasswordReset, signIn, signInWithEmail, signUpWithEmail, useSession, socialProviders } from '../lib/auth'
import { isNative, pageUrl } from '../lib/native'
import { today } from '../lib/day'
import { confirmAdult, isAdultConfirmed } from '../lib/ageGate'
import type { CancerId, Cuisine, PatientCondition, PatientContext, Phase, TreatmentHistory } from '../data/types'
import { SUBTYPE_OPTIONS } from '../data/types'
import { Credentials, NumberField } from './ui'
import { BODY_LIMITS } from '../lib/bodyInput'
import { CANCERS, CANCER_BY_ID } from '../data/cancers'
import { nutritionRisk, personalTarget } from '../engine/nutrition'

/**
 * 첫 실행 안내.
 *
 * 암종과 치료 시기를 모르면 이 앱은 아무 말도 정확하게 할 수 없다.
 * 그래서 설정 화면에 숨겨 두지 않고, 처음 열었을 때 네 단계로 나눠 받는다.
 * 한 화면에 하나씩만 물어 부담을 줄이고, 마지막에 무엇이 달라지는지 보여 준다.
 */

const PHASES: { id: Phase; label: string; desc: string }[] = [
  { id: 'during_rt', label: '방사선치료 중', desc: '점막염·설사 같은 급성 부작용 시기' },
  { id: 'during_chemo', label: '항암치료 중', desc: '오심·미각변화·골수억제 시기' },
  { id: 'neutropenia', label: '호중구감소증', desc: '식품 안전 규칙이 강화됩니다' },
  { id: 'post_op', label: '수술 후 회복기', desc: '식이 단계를 올려가는 시기' },
  { id: 'survivorship', label: '치료를 마쳤습니다', desc: '체중 관리와 꾸준한 식생활 중심' }
]

const HISTORIES: TreatmentHistory[] = [
  '수술', '방사선치료', '항암화학요법', '항호르몬치료', '표적치료', '면역항암제', '조혈모세포이식'
]

const COMMON_CONDITIONS: PatientCondition[] = [
  '식욕부진', '체중감소', '체중증가', '오심·구토', '구강점막염', '설사', '변비',
  '연하곤란', '위절제후', '당뇨', '고혈압'
]

const CUISINES: Cuisine[] = ['한식', '양식', '중식', '일식', '동남아']

export function Onboarding({
  patient,
  onChange,
  onDone,
  loginOnly = false
}: {
  patient: PatientContext
  onChange: (patch: Partial<PatientContext>) => void
  onDone: (patch: Partial<PatientContext>) => void
  /**
   * 설정은 이미 마치셨고 로그인만 다시 하시는 경우.
   *
   * 로그아웃하신 뒤 돌아오실 때 암종부터 다시 고르시게 하면,
   * 이미 적어 두신 것을 처음부터 되묻는 셈이 된다.
   */
  loginOnly?: boolean
}) {
  const [step, setStep] = useState(0)
  /* 로그인 전에 앱이 무엇을 하는지 미리 보여 준다(2026-10-23) */
  const [tour, setTour] = useState(false)
  const { user } = useSession()
  /*
   * 계정을 막 지우고 오신 경우 — 지워졌다는 것을 먼저 알려 드린다(2026-11-19 애플 5.1.1(v)).
   * 표시는 다시 로그인하실 때 거둔다(StrictMode 의 두 번 그리기에 지워지지 않도록 effect 에서 바로 지우지 않는다).
   */
  const [justDeleted] = useState(() => { try { return sessionStorage.getItem(DELETED_FLAG) === '1' } catch { return false } })
  useEffect(() => {
    if (user) { try { sessionStorage.removeItem(DELETED_FLAG) } catch { /* 막힌 브라우저 */ } }
  }, [user])
  /* 지난번에 쓰신 로그인 방법 — 아이디·비밀번호는 이 앱이 받지 않는다 */
  const last = lastProvider()
  /*
   * 2026-11-30 — '알게 된 경로' 는 처음 설정에서 뺐다. 첫 식단을 보는 데 필요 없는 물음이고(외부 평가 지적),
   * 이용 통계에 동의하신 경우에만 쓰이는 값이라 다음 날 통계 동의를 여쭐 때 함께 여쭙는다(StatsAsk).
   */
  const steps = loginOnly
    ? ['로그인']
    : ['로그인', '암종', '치료 시기', '몸 상태', '식성']
  /* 가입 없이 보는 한 끼 예시(2026-11-30) — 계정을 만들기 전에 이 앱이 무엇을 해 주는지 보시게 */
  const [sample, setSample] = useState(false)
  /*
   * 첫 화면은 로그인을 거쳐야 넘어간다.
   * 다만 로그인 서버가 설정되지 않은 환경(로컬 개발·미리보기)에서까지 막으면
   * 앱을 아예 쓸 수 없게 되므로, 그때는 그대로 통과시킨다.
   */
  const needsLogin = isSupabaseConfigured && !user
  /*
   * 만 14세 확인.
   *
   * 로그인하는 순간 계정 식별자를 받게 되므로, 그 앞에 한 번 여쭙는다.
   * 나이를 받아 적지는 않는다 — 확인하자고 새 개인정보를 만들 일이 아니다.
   */
  const [adult, setAdult] = useState(isAdultConfirmed)
  /*
   * 2026-11-18 — 예전에는 체크 전에 입력칸을 잠가 두었다. 흐려진 칸을 눌러도 아무 일이 없어
   * "키보드가 안 뜬다", "앱이 멈췄다" 로 읽혔다(전문의 실기기 시험). 칸은 늘 열어 두고,
   * 체크 없이 로그인·가입을 누르면 그때 체크 칸을 붉게 짚어 드린다. 문은 그대로 '보내기 전'에 선다.
   */
  const [nudge, setNudge] = useState(false)
  const needAdult = () => {
    setNudge(true)
    document.getElementById('of-adult')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  const canNext = step === 0 ? !needsLogin : step === 1 ? !!patient.cancer : true

  /* 넣으신 숫자를 그 자리에서 되비춰 준다 */
  const risk = nutritionRisk(patient)
  const cancerTarget = CANCER_BY_ID[patient.cancer].target
  const preview = personalTarget(patient, cancerTarget.kcalPerKg, cancerTarget.proteinPerKg)

  const toggle = <T,>(list: T[], v: T): T[] =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v]

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-stone-50">
      {tour && <Tour onClose={() => setTour(false)} />}
      {sample && <SamplePreview onClose={() => setSample(false)} />}
      {/* 진행 표시 */}
      <div className="shrink-0 border-b border-stone-200 bg-white px-5 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold text-stone-900">하루차림 시작하기</h1>
          <span className="text-xs tabular-nums text-stone-400">{step + 1} / {steps.length}</span>
        </div>
        <div className="mt-3 flex gap-1.5">
          {steps.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-1 rounded-full ${i <= step ? 'bg-brand-500' : 'bg-stone-200'}`} />
              <div className={`mt-1 text-[10px] ${i === step ? 'font-semibold text-brand-700' : 'text-stone-400'}`}>{s}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {step === 0 && justDeleted && !user && (
          <div className="mb-4 rounded-2xl border border-brand-300 bg-brand-50 p-4" role="status" id="of-deleted">
            <p className="text-sm font-bold text-brand-800">계정이 삭제되었습니다</p>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              로그인 계정과 남기신 문의·이용 통계를 서버에서 지웠습니다. 되돌릴 수 없습니다.
              다시 쓰시려면 새로 가입해 주세요.
            </p>
          </div>
        )}
        {step === 0 && (
          <Step
            title={justDeleted && !user ? '다시 쓰시려면 새로 가입해 주세요' : loginOnly ? '다시 로그인해 주세요' : '하루차림을 시작합니다'}
            desc={justDeleted && !user
              ? (loginOnly
                ? '이 기기에 남겨 두신 식단·체중 기록은 새 계정으로 들어오셔도 그대로 이어집니다.'
                : '이 기기의 기록도 함께 지웠습니다. 새로 가입하시면 처음 설정부터 시작합니다.')
              : loginOnly
                ? '로그아웃하셨습니다. 다시 로그인하시면 적어 두신 기록이 그대로 있습니다.'
                : '내 상태에 맞춘 식단과 기록은 로그인하신 뒤 쓰실 수 있습니다. 가입 전에 아래 예시부터 보셔도 됩니다.'}
          >
            {/*
              * 가입 없이 한 끼 예시(2026-11-30).
              * 외래 QR 이나 가족이 보낸 링크로 처음 오신 분이 계정부터 만들지 않고, 이 앱이 해 주는 일을 먼저 보시게 한다.
              * 로그인 단추보다 위에 둔다 — 무엇을 하는 앱인지 알아야 가입할 이유가 생긴다.
              */}
            {!user && !loginOnly && !justDeleted && (
              <div className="mb-5 rounded-2xl bg-white p-4 ring-1 ring-brand-200" id="of-sample">
                <p className="text-[17px] font-bold leading-snug text-stone-900 [text-wrap:balance]">오늘은 어떤 반찬을 차리면 좋을까요?</p>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                  드시고 싶은 음식을 먼저 고르시면, 치료 시기와 증상을 살펴 함께 드실 한 끼를 제안합니다.
                  며칠 치 식단과 장보기 목록도 만들어 드립니다.
                </p>
                <button className="btn-primary mt-3 min-h-[48px] w-full text-[15px]" onClick={() => setSample(true)}>
                  가입 없이 한 끼 예시 보기
                </button>
                <button className="mt-1.5 min-h-[44px] w-full text-sm font-semibold text-brand-700" onClick={() => setTour(true)}>
                  ▶ 움직이는 사용법 보기
                </button>
              </div>
            )}
            {!user && !loginOnly && !justDeleted && isSupabaseConfigured && (
              <p className="mb-2.5 text-sm font-bold text-stone-800">내 상태에 맞춰 시작하기</p>
            )}
            {user ? (
              <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
                <p className="text-sm font-semibold text-brand-800">
                  {displayName(user)} 님, 반갑습니다
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  로그인되었습니다. 다음 단계에서 몇 가지만 알려주시면 준비가 끝납니다.
                </p>
              </div>
            ) : isSupabaseConfigured ? (
              <>
                {/*
                  * 지난번에 쓰신 쪽을 위로 올리고 표시해 둔다.
                  *
                  * 로그인은 기기에 남아 자동으로 이어지지만, 오래 열지 않아 만료되면
                  * 다시 고르셔야 한다. 그때 "내가 카카오였나 구글이었나" 를 떠올리는 일은
                  * 사용자 몫으로 둘 것이 아니다 — 다른 쪽으로 들어가면 아예 다른 계정이 되어
                  * 적어 두신 것과 문의 내역이 사라진 것처럼 보인다.
                  */}
                <label id="of-adult" className={`mb-3 flex items-start gap-2.5 rounded-xl border bg-white px-3.5 py-3 transition-colors ${nudge && !adult ? 'border-warn-500 ring-2 ring-warn-200' : 'border-stone-200'}`}>
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
                    checked={adult}
                    onChange={(e) => { setAdult(e.target.checked); confirmAdult(e.target.checked); setNudge(false) }}
                  />
                  <span className="text-[12px] leading-relaxed text-stone-600">
                    <strong className="text-stone-800">만 14세 이상입니다.</strong>{' '}
                    만 14세 미만은 보호자의 동의를 받을 방법이 없어 이 앱을 쓰실 수 없습니다.
                  </span>
                </label>

                {socialProviders().length > 0 && <div className="flex flex-col gap-2">
                  {([...socialProviders()]
                    .sort((a, b) => (a === last ? -1 : b === last ? 1 : 0))
                  ).map((p) => (
                    <button
                      key={p}
                      className={`btn relative py-3 text-sm ${
                        p === 'kakao'
                          ? 'bg-[#FEE500] text-[#191600] hover:bg-[#f5dc00]'
                          : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                      } ${p === last ? 'ring-2 ring-brand-500 ring-offset-2' : ''}`}
                      onClick={() => { if (!adult) { needAdult(); return } signIn(p).catch(() => undefined) }}
                    >
                      {PROVIDER_LABEL[p]}
                      {p === last && (
                        <span className="ml-2 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          지난번에 쓰신 방법
                        </span>
                      )}
                    </button>
                  ))}
                </div>}
                {last && socialProviders().length > 0 && (
                  <p className="mt-2 text-center text-[11px] leading-relaxed text-stone-500">
                    같은 방법으로 들어오셔야 적어 두신 기록과 문의 내역이 그대로 이어집니다.
                  </p>
                )}

                <EmailWay enabled={adult} onNeedAdult={needAdult} seenBefore={last !== null} />
                <p className="mt-4 text-center text-xs text-stone-400">
                  {socialProviders().length > 0
                    ? '처음이시면 카카오·구글 단추로 바로 가입됩니다. 두 가지가 없으시면 이메일로 하실 수 있습니다.'
                    : '처음이시면 이메일로 가입하신 뒤 들어오시면 됩니다.'}
                </p>
                {/* 처음 오신 분은 위의 예시 칸에 같은 단추가 있다 — 다시 로그인하시는 분께만 여기 둔다 */}
                {(loginOnly || justDeleted) && (
                  <p className="mt-2 text-center">
                    <button className="text-xs font-bold text-brand-700 underline underline-offset-2" onClick={() => setTour(true)}>▶ 움직이는 사용법 보기</button>
                  </p>
                )}
                <p className="mt-2 text-center text-[11px] text-stone-400">
                  {adult ? '로그인하시면 다음 단계로 넘어갑니다.' : '로그인 전에 맨 위 \'만 14세 이상입니다\'에 체크해 주세요.'}
                </p>
              </>
            ) : (
              <div className="rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
                로그인 기능을 준비하고 있습니다. 지금은 그대로 진행하셔도 됩니다.
              </div>
            )}

            {/* 누가 만든 앱인지 처음 화면에서 밝힌다 */}
            <div className="mt-5 rounded-xl bg-brand-50/60 px-4 py-3 ring-1 ring-brand-200">
              <Credentials compact />
            </div>

            <div className="mt-3 rounded-xl bg-stone-50 px-4 py-3">
              <p className="text-[11px] leading-relaxed text-stone-500">
                적어 두신 <strong className="text-stone-700">체중과 식단은 이 기기 안에만</strong> 저장되며
                서버로 나가지 않습니다. 로그인은 문의 답변을 확인하기 위한 것입니다.
                이용 통계에 따로 동의하시면 암종·치료 시기가 뭉갠 값으로 전송됩니다 &mdash;
                동의하지 않으셔도 모든 기능을 그대로 쓰실 수 있습니다.{' '}
                <a
                  href={pageUrl('privacy.html')}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-stone-300"
                >
                  개인정보처리방침
                </a>{' · '}<a
                  href={pageUrl('terms.html')}
                  target="_blank" rel="noreferrer"
                  className="underline underline-offset-2"
                >이용약관</a>
              </p>
            </div>
          </Step>
        )}

        {step === 1 && (
          <Step
            title="어떤 암으로 치료받고 계신가요?"
            desc="선택하신 암종에 따라 권고 내용이 완전히 달라집니다. 같은 음식이 어떤 암에서는 권장이고 다른 암에서는 주의 대상입니다."
          >
            <div className="grid grid-cols-2 gap-2">
              {CANCERS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onChange({ cancer: c.id as CancerId })}
                  className={`rounded-xl border px-3 py-3 text-left text-sm font-medium transition-colors ${
                    patient.cancer === c.id
                      ? 'border-brand-500 bg-brand-50 text-brand-800'
                      : 'border-stone-200 bg-white text-stone-700'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {/*
              * 세부 사항도 여기서 묻는다.
              *
              * 내 정보 화면에는 있었는데 처음 설정에는 없었다. 그래서 위암을 고르신 분이
              * 전절제인지 부분절제인지 묻지 않은 채로 넘어갔다 —
              * 그게 B12 를 평생 맞으셔야 하는지를 가르는 변수인데도.
              * 알아서 내 정보에 들어가 고치실 분은 많지 않다.
              */}
            {(SUBTYPE_OPTIONS[patient.cancer] ?? []).length > 0 && (
              <div className="mt-5 rounded-xl bg-white p-3.5 ring-1 ring-stone-200">
                <p className="text-sm font-bold text-stone-900">아시는 것이 있으면 알려 주세요</p>
                <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
                  고르지 않으셔도 됩니다. 알려 주시면 해당되지 않는 안내는 빼 드립니다.
                </p>
                <div className="mt-2.5 space-y-1.5">
                  {(SUBTYPE_OPTIONS[patient.cancer] ?? []).map((o) => {
                    const on = (patient.subtypes ?? []).includes(o.id)
                    return (
                      <button
                        key={o.id}
                        onClick={() => {
                          /* 위 전절제와 부분절제처럼 함께 고를 수 없는 것은 하나만 남긴다 */
                          const others = (SUBTYPE_OPTIONS[patient.cancer] ?? [])
                            .map((x) => x.id)
                            .filter((x) => x !== o.id)
                          const kept = (patient.subtypes ?? []).filter((x) => !others.includes(x))
                          onChange({ subtypes: on ? kept.filter((x) => x !== o.id) : [...kept, o.id] })
                        }}
                        className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                          on ? 'border-brand-500 bg-brand-50' : 'border-stone-200 bg-white'
                        }`}
                      >
                        <span className={`block text-sm font-medium ${on ? 'text-brand-800' : 'text-stone-700'}`}>
                          {o.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-relaxed text-stone-500">{o.hint}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </Step>
        )}

        {step === 2 && (
          <Step
            title="지금 어느 단계에 계신가요?"
            desc="시기에 따라 권고가 뒤집히기도 합니다. 예를 들어 대장암에서 식이섬유는 회복 후에는 권장이지만 수술 직후에는 제한해야 합니다."
          >
            <div className="space-y-2">
              {PHASES.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onChange({ phase: p.id })}
                  className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                    patient.phase === p.id ? 'border-brand-500 bg-brand-50' : 'border-stone-200 bg-white'
                  }`}
                >
                  <span className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                    patient.phase === p.id ? 'border-brand-600 bg-brand-600' : 'border-stone-300'
                  }`} />
                  <span>
                    <span className="block text-sm font-semibold text-stone-900">{p.label}</span>
                    <span className="block text-xs text-stone-500">{p.desc}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5">
              <p className="mb-2 text-sm font-semibold text-stone-800">지금까지 받으신 치료</p>
              <p className="mb-2.5 text-xs text-stone-500">복수 선택할 수 있습니다. 영양제와 운동 추천에 반영됩니다.</p>
              <div className="flex flex-wrap gap-1.5">
                {HISTORIES.map((h) => (
                  <button
                    key={h}
                    onClick={() => onChange({ history: toggle(patient.history ?? [], h) })}
                    className={`chip border ${
                      (patient.history ?? []).includes(h)
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-stone-300 bg-white text-stone-600'
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>
          </Step>
        )}

        {step === 3 && (
          <Step
            title="몸 상태를 알려주세요"
            desc="열량과 단백질 목표는 체중을 기준으로 계산합니다. 정확하지 않아도 대략 넣으시면 됩니다."
          >
            <div className="card grid grid-cols-2 gap-3 p-4">
              <NumberField label="체중 (kg)" value={patient.weightKg} limit={BODY_LIMITS.weightKg} unit="kg"
                onCommit={(v) => onChange({ weightKg: v })} />
              <NumberField label="신장 (cm)" value={patient.heightCm} limit={BODY_LIMITS.heightCm} unit="cm"
                onCommit={(v) => onChange({ heightCm: v })} />
              <NumberField label="나이" value={patient.age} limit={BODY_LIMITS.age} unit="세" integer
                onCommit={(v) => onChange({ age: v })} />
              <div>
                <label className="label">성별</label>
                <div className="flex gap-1.5">
                  {(['M', 'F'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => onChange({ sex: s })}
                      className={`flex-1 rounded-xl border px-2 py-2 text-sm font-medium ${
                        patient.sex === s ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-stone-300 bg-white text-stone-600'
                      }`}
                    >
                      {s === 'M' ? '남' : '여'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-2">
                <WeightBefore
                  nowKg={patient.weightKg}
                  pct={patient.weightLossPct ?? 0}
                  onPct={(v) => onChange({ weightLossPct: v })}
                />
              </div>
            </div>

            {/*
              * 넣으신 숫자가 무슨 뜻인지 그 자리에서 보여 준다.
              *
              * 예전에는 체중·신장·감소율을 받아 놓고 화면이 아무 반응도 하지 않았다.
              * 52 kg · 163 cm · 8 % 를 넣어도 BMI 도, 목표도, 위험 신호도 없이
              * '다음' 만 있었다. 마지막 화면에 가서야 요약이 나왔는데,
              * 그때는 이미 되돌아가 고치기 번거로운 자리다.
              * 무엇보다 잘못 넣은 숫자(163 을 16 으로)를 알아챌 방법이 없었다.
              */}
            <div className="mt-4 rounded-xl bg-white p-3.5 ring-1 ring-stone-200">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold text-stone-500">지금 값으로 보면</span>
                <span className="text-sm font-bold tabular-nums text-stone-900">
                  BMI {risk.bmi} · {risk.bmiLabel}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-stone-50 px-2.5 py-2">
                  <div className="text-stone-500">하루 열량</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                    {preview.kcal[0].toLocaleString()}~{preview.kcal[1].toLocaleString()} kcal
                  </div>
                </div>
                <div className="rounded-lg bg-stone-50 px-2.5 py-2">
                  <div className="text-stone-500">하루 단백질</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                    {preview.protein[0]}~{preview.protein[1]} g
                  </div>
                </div>
              </div>
              {(patient.weightLossPct ?? 0) >= 5 && (
                <p className="mt-2 rounded-lg bg-warn-50 px-2.5 py-2 text-[11px] leading-relaxed text-warn-800">
                  6개월간 5 % 이상 줄었습니다. 영양 개입 기준에 해당합니다. 영양 지침은 이 시점부터 챙기기를 권합니다.
                </p>
              )}
            </div>

            <div className="mt-5">
              <p className="mb-2 text-sm font-semibold text-stone-800">지금 겪고 계신 증상</p>
              <p className="mb-2.5 text-xs text-stone-500">해당하는 것만 고르세요. 나중에 언제든 바꿀 수 있습니다.</p>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_CONDITIONS.map((c) => (
                  <button
                    key={c}
                    onClick={() => onChange({ conditions: toggle(patient.conditions, c) })}
                    className={`chip border ${
                      patient.conditions.includes(c)
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-stone-300 bg-white text-stone-600'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </Step>
        )}

        {step === 4 && (
          <Step
            title="어떤 음식으로 식단을 짤까요?"
            desc="기본은 제철 한식입니다. 드시고 싶은 계통을 추가하면 식단에 함께 섞습니다."
          >
            <div className="flex flex-wrap gap-1.5">
              {CUISINES.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    const next = toggle<Cuisine>(patient.cuisines ?? ['한식'], c)
                    onChange({ cuisines: next.length ? next : (['한식'] as Cuisine[]) })
                  }}
                  className={`chip border ${
                    (patient.cuisines ?? ['한식']).includes(c)
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-stone-300 bg-white text-stone-600'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* 알레르기 — 식단을 짜기 전에 여쭙는다(2026-10-15). 고르지 않고 넘어가셔도 된다 */}
            <p className="mt-5 text-sm font-semibold text-stone-800">드시면 안 되는 알레르기가 있으세요?</p>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              고르시면 그 음식은 식단에서 빼고 '피하세요' 로 알려 드립니다. 없으시면 넘어가셔도 됩니다 — 내 정보에서 언제든 고치실 수 있습니다.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ALLERGENS.map((a) => {
                const on = (patient.allergies ?? []).includes(a)
                return (
                  <button
                    key={a}
                    aria-pressed={on}
                    onClick={() => onChange({ allergies: on ? (patient.allergies ?? []).filter((x) => x !== a) : [...(patient.allergies ?? []), a] })}
                    className={`chip border ${on ? 'border-danger-500 bg-danger-500 text-white' : 'border-stone-300 bg-white text-stone-600'}`}
                  >
                    {a}
                  </button>
                )
              })}
            </div>

            <Preview patient={patient} />
          </Step>
        )}

      </div>

      {/* 하단 버튼 */}
      <div className="shrink-0 border-t border-stone-200 bg-white px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
        <div className="flex gap-2">
          {step > 0 && (
            <button className="btn-ghost flex-1" onClick={() => setStep(step - 1)}>이전</button>
          )}
          {step < steps.length - 1 ? (
            <button className="btn-primary flex-[2]" disabled={!canNext} onClick={() => setStep(step + 1)}>
              {step === 0 && needsLogin ? '로그인이 필요합니다' : '다음'}
            </button>
          ) : loginOnly ? (
            <button className="btn-primary flex-[2]" disabled>
              {needsLogin ? '로그인이 필요합니다' : '들어가는 중…'}
            </button>
          ) : (
            <button className="btn-primary flex-[2]" onClick={() => { track('onboard_done'); onDone({}) }}>시작하기</button>
          )}
        </div>
        {step === 1 && (
          <button
            className="mt-2 w-full text-center text-xs text-stone-400 hover:text-stone-600"
            onClick={() => onDone({})}
          >
            나중에 설정하기
          </button>
        )}
      </div>
    </div>
  )
}

/*
 * 이메일로 들어오는 길.
 *
 * 카카오·구글이 둘 다 없는 분을 위한 자리다. 그 둘이 있으면 굳이 여기까지
 * 오실 일이 없으므로, 접어 두었다가 "이메일로 가입/로그인" 을 누르셨을 때만 편다.
 * 소셜 단추를 밀어내지 않으면서, 없는 분에게는 분명히 보이는 정도로 둔다.
 *
 * 가입과 로그인을 한 화면에서 오간다. 두 화면으로 나누면
 * "가입한 적이 있던가" 를 떠올려 고르셔야 하는데, 그건 사용자 몫이 아니다 —
 * 틀리게 고르셔도 오류 문구가 맞은편으로 안내한다.
 */
function EmailWay({ enabled, onNeedAdult, seenBefore }: { enabled: boolean; onNeedAdult: () => void; seenBefore: boolean }) {
  /* 아이폰 앱(1단계)은 이메일이 유일한 길이라 처음부터 펼쳐 둔다 */
  const [open, setOpen] = useState(isNative())
  /*
   * 처음이신지 아닌지를 기기가 알고 있다.
   *
   * 로그인을 기본으로 두었더니, 처음 오신 분이 그대로 이메일과 비밀번호를 적고
   * "맞지 않습니다" 를 만나게 되어 있었다. 가입한 적이 없으니 당연한데,
   * 그 순간에는 자기가 뭘 잘못 적었나부터 살피게 된다.
   * 이 기기에서 들어온 적이 없으면 가입 쪽을 펴 둔다.
   */
  const [mode, setMode] = useState<'in' | 'up'>(seenBefore ? 'in' : 'up')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  /*
   * 처리방침이 이메일 가입을 적은 판이 시행되는 날부터 연다(authMessages.ts 의 EMAIL_OPENS).
   * 그 전에는 비밀번호를 받지 않는다 — 문서가 아직 허락하지 않은 것을 받게 되기 때문이다.
   */
  const openNow = emailOpen(today())

  const say = (m: string) => { setMsg(m); setNote(null) }
  const good = (m: string) => { setNote(m); setMsg(null) }

  async function go() {
    /* 만 14세 확인 문 — 계정 식별자를 받기 전(보내기 전)에 선다 */
    if (!enabled) { say('맨 위의 \'만 14세 이상입니다\'에 먼저 체크해 주세요.'); onNeedAdult(); return }
    setBusy(true); setMsg(null); setNote(null)
    try {
      if (mode === 'up') {
        const bad = checkSignUp(email, pw)
        if (bad) { say(bad); return }
        const { needsConfirm } = await signUpWithEmail(email, pw)
        if (needsConfirm) {
          good('확인 편지를 보냈습니다. 메일함에서 주소를 눌러 주시면 가입이 끝납니다. 스팸함도 함께 보십시오.')
        }
      } else {
        await signInWithEmail(email, pw)
      }
    } catch (e) {
      say(e instanceof Error ? e.message : '잠시 뒤에 다시 해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  async function forgot() {
    if (!enabled) { say('맨 위의 \'만 14세 이상입니다\'에 먼저 체크해 주세요.'); onNeedAdult(); return }
    if (!email.trim()) { say('비밀번호를 다시 정하시려면 위에 이메일 주소를 먼저 적어 주세요.'); return }
    setBusy(true); setMsg(null); setNote(null)
    try {
      await sendPasswordReset(email)
      good('비밀번호를 다시 정하실 주소를 메일로 보냈습니다. 스팸함도 함께 보십시오.')
    } catch (e) {
      say(e instanceof Error ? e.message : '잠시 뒤에 다시 해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  if (!openNow) {
    const [, mm, dd] = EMAIL_OPENS.split('-').map(Number)
    return (
      <p className="mt-3 rounded-xl border border-dashed border-stone-300 px-3 py-2.5 text-center text-xs leading-relaxed text-stone-500 [text-wrap:balance]">
        카카오·구글 계정이 없으신가요?{' '}
        <strong className="text-stone-700">{mm}월 {dd}일부터</strong> 이메일로도 가입하실 수 있습니다.
      </p>
    )
  }

  if (!open) {
    return (
      <button
        className="mt-3 w-full rounded-xl border border-dashed border-stone-300 py-2.5 text-xs text-stone-500 hover:bg-stone-50"
        onClick={() => setOpen(true)}
      >
        카카오·구글 계정이 없으신가요? <strong className="text-stone-700">이메일로 하기</strong>
      </button>
    )
  }

  return (
    <div className="mt-3 rounded-xl border border-stone-200 bg-white p-3.5">
      <div className="mb-2.5 flex gap-1 rounded-lg bg-stone-100 p-1">
        {(['in', 'up'] as const).map((m) => (
          <button
            key={m}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold ${
              mode === m ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500'
            }`}
            onClick={() => { setMode(m); setMsg(null); setNote(null) }}
          >
            {m === 'in' ? '로그인' : '처음이에요 (가입)'}
          </button>
        ))}
      </div>
      {mode === 'up' && (
        <p className="-mt-1 mb-2.5 text-[11px] leading-relaxed text-stone-500">
          이미 가입하셨으면 위의 <button className="font-semibold text-brand-700 underline underline-offset-2" onClick={() => { setMode('in'); setMsg(null); setNote(null) }}>로그인</button>을 눌러 주세요.
        </p>
      )}

      <label className="block text-[11px] font-medium text-stone-500" htmlFor="of-email">이메일</label>
      <input
        id="of-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        className="mb-2 mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        placeholder="hong@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <label className="block text-[11px] font-medium text-stone-500" htmlFor="of-pw">비밀번호</label>
      <input
        id="of-pw"
        type="password"
        autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        placeholder={`${MIN_PASSWORD}자 이상`}
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !busy) void go() }}
      />

      {msg && <p className="mt-2 rounded-lg bg-warn-50 px-2.5 py-2 text-[11px] leading-relaxed text-warn-700">{msg}</p>}
      {note && <p className="mt-2 rounded-lg bg-brand-50 px-2.5 py-2 text-[11px] leading-relaxed text-brand-800">{note}</p>}

      <button className="btn-primary mt-2.5 w-full py-2.5 text-sm" disabled={busy} onClick={() => void go()}>
        {busy ? '잠시만요…' : mode === 'up' ? '가입하고 시작하기' : '로그인'}
      </button>

      <div className="mt-2 flex items-center justify-between">
        <button className="text-[11px] text-stone-400 hover:text-stone-600" onClick={() => setOpen(false)}>
          접기
        </button>
        {mode === 'in' && (
          <button className="text-[11px] text-stone-400 underline hover:text-stone-600" onClick={() => void forgot()}>
            비밀번호를 잊으셨나요?
          </button>
        )}
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-stone-400">
        비밀번호는 이 앱을 거치기만 하고 기기나 저희 쪽에 남지 않습니다.
        적어 두신 암종·체중·식단은 어느 길로 들어오셔도 이 기기 안에만 저장됩니다.
      </p>
    </div>
  )
}

function Step({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-xl font-bold leading-snug text-stone-900">{title}</h2>
      <p className="mb-5 mt-1.5 text-sm leading-relaxed text-stone-500">{desc}</p>
      {children}
    </div>
  )
}

/**
 * 6개월 전 몸무게.
 *
 * 예전에는 "최근 6개월 체중 감소율 (%)" 을 직접 넣게 했다.
 * 설명에 "60 kg 에서 57 kg 이 되었다면 5 %" 라고 적어 두긴 했지만,
 * 그건 환자분께 암산을 시키는 것이다. 사람이 아는 것은 비율이 아니라 **예전 몸무게**다.
 *
 * 그래서 kg 으로 여쭙고 비율은 앱이 센다. 저장하는 값은 그대로 비율이라
 * 규칙도 기존 기록도 손댈 것이 없다 — 되돌려 채울 때는 지금 몸무게에서 역산한다.
 */
function WeightBefore({
  nowKg, pct, onPct
}: {
  nowKg: number
  pct: number
  onPct: (v: number) => void
}) {
  /* 지금 몸무게와 비율로 예전 몸무게를 되돌린다 */
  const derived = pct > 0 && pct < 100 ? nowKg / (1 - pct / 100) : nowKg
  const [before, setBefore] = useState(() => Math.round(derived * 10) / 10)

  function apply(v: number) {
    setBefore(v)
    /* 늘었거나 그대로면 0. 음수 감소율은 뜻이 없다 */
    const next = v > 0 && v > nowKg ? Math.round(((v - nowKg) / v) * 1000) / 10 : 0
    onPct(next)
  }

  const lost = Math.round((before - nowKg) * 10) / 10

  return (
    <div>
      <NumberField id="weight-before" label="6개월 전 몸무게 (kg)" value={before}
        limit={BODY_LIMITS.weightKg} unit="kg" onCommit={apply} />
      <p className="mt-1 text-[11px] text-stone-400">
        {lost > 0
          ? <><strong className="text-stone-600">{lost} kg 줄어 {pct} %</strong> 입니다. 목표 열량을 여기에 맞춰 잡습니다.</>
          : '모르시면 지금 몸무게를 그대로 두셔도 됩니다.'}
      </p>
    </div>
  )
}


/** 마지막 단계에서 "그래서 뭐가 달라지는데?"에 답한다 */
function Preview({ patient }: { patient: PatientContext }) {
  const profile = CANCER_BY_ID[patient.cancer]
  const target = personalTarget(patient, profile.target.kcalPerKg, profile.target.proteinPerKg)
  const risk = nutritionRisk(patient)

  return (
    <div className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-brand-700">설정 결과</p>
      <p className="mt-1.5 text-sm font-semibold text-stone-900">{profile.name} · {patient.weightKg} kg 기준</p>
      <ul className="mt-3 space-y-1.5 text-sm text-stone-700">
        <li>· 하루 열량 목표 <strong>{target.kcal[0]}~{target.kcal[1]} kcal</strong></li>
        <li>· 하루 단백질 목표 <strong>{target.protein[0]}~{target.protein[1]} g</strong></li>
        {profile.target.naLimit && <li>· 나트륨 상한 <strong>{profile.target.naLimit.toLocaleString()} mg</strong></li>}
        <li>· 적용되는 {profile.name} 권고 <strong>{profile.rules.length}개</strong></li>
      </ul>
      <p className="mt-3 border-t border-brand-200 pt-3 text-xs leading-relaxed text-stone-600">{risk.message}</p>
    </div>
  )
}
