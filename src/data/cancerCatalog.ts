/**
 * 암 이름 목록 — 건강보험 산정특례(중증)로 등록되는 암 전부(2026-12-04 전문의 요청).
 *
 * 범위: C00–C97, D00–D09, D32–D33, D37–D48 (국민건강보험공단 중증질환자 산정특례 안내, 특정기호 V193.
 * 「본인일부부담금 산정특례에 관한 기준」 보건복지부고시 제2026-243호, 2026-12-01 시행의 별표 3 을 요약한 것).
 *
 * 환자분이 자기 암을 고르실 때 그 암이 목록에 있어야 한다. 그래서 이름은 넉넉히 두되, 권고는 묶음(profile)으로 정한다.
 *  - 암종에 따라 먹는 것이 달라질 근거가 있는 묶음(유방암·위암 … 갑상선암·혈액암·담도·담낭암)에 드는 암은 그 묶음으로
 *    — 예: 설암 → 두경부암, 난소 경계성 종양 → 부인암, 골수형성이상증후군 → 혈액암
 *  - 근거가 없거나 약한 암은 'other'(그 밖의 암)로 — 공통·시기·증상·약 규칙만 적용한다
 *
 * codes 는 이 항목이 덮는 상병의 세 자리 코드(소수점 아래로 나뉠 때는 그 코드)다. scripts/checks/cancers.ts 가
 * 범위 안의 모든 세 자리 코드가 어느 항목엔가 들어 있는지 본다.
 */
import type { CancerId } from './types'

export interface CatalogEntry {
  id: string
  /** 화면에 보이는 이름 */
  name: string
  /** 찾기용 다른 이름 */
  aka?: string[]
  /** 덮는 상병 코드 — 'C64', 'C22.1' 처럼 */
  codes: string[]
  /** 목록을 나누는 갈래 */
  group: string
  /** 권고를 정하는 묶음 */
  profile: CancerId
  /** 고르셨을 때 함께 드릴 한 줄 — 식사를 실제로 바꾸는 상태를 증상 칸에서 고르시도록 */
  hint?: string
}

const OTHER_HINT = '이 암은 암종에 따라 먹는 것을 달리하라는 근거가 아직 없거나 약해, 모든 암 환자에게 공통인 권고로 안내합니다.'

export const CANCER_CATALOG: CatalogEntry[] = [
  /* ── 머리·목 ── */
  { id: 'tongue', name: '설암(혀암)', aka: ['혀', '설근'], codes: ['C01', 'C02'], group: '머리·목', profile: 'headneck' },
  { id: 'oral', name: '구강암(입술·잇몸·입천장·입바닥·볼)', aka: ['입술암', '잇몸암', '구순암', '구강'], codes: ['C00', 'C03', 'C04', 'C05', 'C06'], group: '머리·목', profile: 'headneck' },
  { id: 'salivary', name: '침샘암(이하선·악하선)', aka: ['타액선', '이하선', '귀밑샘'], codes: ['C07', 'C08'], group: '머리·목', profile: 'headneck' },
  { id: 'oropharynx', name: '편도암·구인두암', aka: ['편도', '인두', '중인두'], codes: ['C09', 'C10'], group: '머리·목', profile: 'headneck' },
  { id: 'nasopharynx', name: '비인두암', aka: ['코인두', '상인두'], codes: ['C11'], group: '머리·목', profile: 'headneck' },
  { id: 'hypopharynx', name: '하인두암', aka: ['인두', '이상와'], codes: ['C12', 'C13'], group: '머리·목', profile: 'headneck' },
  { id: 'pharynx-other', name: '인두암(부위가 정해지지 않은 것)', aka: ['인두'], codes: ['C14'], group: '머리·목', profile: 'headneck' },
  { id: 'sinonasal', name: '비강·부비동암', aka: ['코', '부비강', '상악동'], codes: ['C30', 'C31'], group: '머리·목', profile: 'headneck' },
  { id: 'larynx', name: '후두암', aka: ['성대', '후두'], codes: ['C32'], group: '머리·목', profile: 'headneck' },

  /* ── 소화기 ── */
  { id: 'esophagus', name: '식도암', codes: ['C15'], group: '소화기', profile: 'esophagus' },
  { id: 'stomach', name: '위암', aka: ['위선암'], codes: ['C16'], group: '소화기', profile: 'stomach' },
  { id: 'small-intestine', name: '소장암(십이지장·공장·회장)', aka: ['십이지장', '소장'], codes: ['C17'], group: '소화기', profile: 'other',
    hint: OTHER_HINT + ' 장을 절제하셨거나 장루가 있다면 증상에서 함께 고르세요.' },
  { id: 'colon', name: '대장암(결장암)', aka: ['결장', '대장'], codes: ['C18'], group: '소화기', profile: 'colorectal' },
  { id: 'rectum', name: '직장암', aka: ['직장', '에스결장'], codes: ['C19', 'C20'], group: '소화기', profile: 'colorectal' },
  { id: 'anus', name: '항문암', aka: ['항문'], codes: ['C21'], group: '소화기', profile: 'other',
    hint: OTHER_HINT + ' 골반 방사선치료 중 설사가 있으면 증상에서 "설사" 를 고르세요.' },
  { id: 'gi-other', name: '그 밖의 소화기관 암', codes: ['C26'], group: '소화기', profile: 'other', hint: OTHER_HINT },

  /* ── 간·담도·췌장 ── */
  { id: 'liver', name: '간암(간세포암)', aka: ['간세포', '간'], codes: ['C22'], group: '간·담도·췌장', profile: 'liver' },
  { id: 'ihcca', name: '간내 담관암', aka: ['담관', '담도', '간내담도'], codes: ['C22.1'], group: '간·담도·췌장', profile: 'biliary' },
  { id: 'gallbladder', name: '담낭암', aka: ['쓸개'], codes: ['C23'], group: '간·담도·췌장', profile: 'biliary' },
  { id: 'bile-duct', name: '담관암·팽대부암', aka: ['담도', '담관', '바터팽대부', '간외담관', '총담관'], codes: ['C24'], group: '간·담도·췌장', profile: 'biliary' },
  { id: 'pancreas', name: '췌장암', aka: ['이자'], codes: ['C25'], group: '간·담도·췌장', profile: 'pancreas' },

  /* ── 가슴·호흡기 ── */
  { id: 'lung', name: '폐암·기관암', aka: ['폐', '기관지', '소세포', '비소세포'], codes: ['C33', 'C34'], group: '가슴·호흡기', profile: 'lung' },
  { id: 'thymus', name: '흉선암·흉선종', aka: ['흉선'], codes: ['C37'], group: '가슴·호흡기', profile: 'other', hint: OTHER_HINT },
  { id: 'mediastinum', name: '종격동·흉막·심장의 암', aka: ['종격동', '흉막'], codes: ['C38'], group: '가슴·호흡기', profile: 'other', hint: OTHER_HINT },
  { id: 'resp-other', name: '그 밖의 호흡기 암', codes: ['C39'], group: '가슴·호흡기', profile: 'other', hint: OTHER_HINT },
  { id: 'mesothelioma', name: '중피종', aka: ['석면'], codes: ['C45'], group: '가슴·호흡기', profile: 'other', hint: OTHER_HINT },

  /* ── 유방 ── */
  { id: 'breast', name: '유방암', codes: ['C50'], group: '유방', profile: 'breast' },

  /* ── 여성 생식기 ── */
  { id: 'cervix', name: '자궁경부암', aka: ['자궁목'], codes: ['C53'], group: '여성 생식기', profile: 'gyn' },
  { id: 'endometrium', name: '자궁내막암(자궁체부암)', aka: ['자궁체부', '자궁육종', '자궁'], codes: ['C54', 'C55'], group: '여성 생식기', profile: 'gyn' },
  { id: 'ovary', name: '난소암', aka: ['난소'], codes: ['C56'], group: '여성 생식기', profile: 'gyn' },
  { id: 'fallopian', name: '난관암·그 밖의 여성 생식기 암', aka: ['나팔관', '난관', '복막'], codes: ['C57'], group: '여성 생식기', profile: 'gyn' },
  { id: 'vulva', name: '외음부암', aka: ['외음'], codes: ['C51'], group: '여성 생식기', profile: 'gyn' },
  { id: 'vagina', name: '질암', codes: ['C52'], group: '여성 생식기', profile: 'gyn' },
  { id: 'placenta', name: '융모막암(태반의 암)', aka: ['임신성 융모', '태반'], codes: ['C58'], group: '여성 생식기', profile: 'other', hint: OTHER_HINT },

  /* ── 남성 생식기 ── */
  { id: 'prostate', name: '전립선암', codes: ['C61'], group: '남성 생식기', profile: 'prostate' },
  { id: 'testis', name: '고환암', aka: ['고환', '정상피종', '생식세포종'], codes: ['C62'], group: '남성 생식기', profile: 'other', hint: OTHER_HINT },
  { id: 'penis', name: '음경암', codes: ['C60'], group: '남성 생식기', profile: 'other', hint: OTHER_HINT },
  { id: 'male-other', name: '그 밖의 남성 생식기 암', aka: ['부고환', '음낭'], codes: ['C63'], group: '남성 생식기', profile: 'other', hint: OTHER_HINT },

  /* ── 신장·비뇨기 ── */
  { id: 'kidney', name: '신장암(신세포암)', aka: ['콩팥', '신세포'], codes: ['C64'], group: '신장·비뇨기', profile: 'other',
    hint: OTHER_HINT + ' 신장을 떼어 내 신장 기능이 떨어졌다면 증상에서 "신기능 저하" 를 고르세요 — 단백질 상한이 달라집니다.' },
  { id: 'upper-tract', name: '신우암·요관암', aka: ['신우', '요관', '요로상피'], codes: ['C65', 'C66'], group: '신장·비뇨기', profile: 'other',
    hint: OTHER_HINT + ' 신장 기능이 떨어졌다면 증상에서 "신기능 저하" 를 고르세요.' },
  { id: 'bladder', name: '방광암', aka: ['방광', '요로상피'], codes: ['C67'], group: '신장·비뇨기', profile: 'other',
    hint: OTHER_HINT + ' 골반 방사선치료 중 설사가 있거나 신장 기능이 떨어졌다면 증상에서 함께 고르세요.' },
  { id: 'urinary-other', name: '요도암·그 밖의 비뇨기 암', aka: ['요도'], codes: ['C68'], group: '신장·비뇨기', profile: 'other', hint: OTHER_HINT },

  /* ── 뇌·신경·눈 ── */
  { id: 'brain', name: '뇌종양(악성)', aka: ['뇌암', '교모세포종', '신경교종', '교종', '뇌'], codes: ['C71'], group: '뇌·신경·눈', profile: 'other',
    hint: OTHER_HINT + ' 스테로이드를 쓰신다면 약 목록에서, 삼키기 어렵다면 증상에서 고르세요.' },
  { id: 'meninges', name: '수막의 악성 종양', aka: ['수막'], codes: ['C70'], group: '뇌·신경·눈', profile: 'other', hint: OTHER_HINT },
  { id: 'spinal', name: '척수·뇌신경의 암', aka: ['척수', '신경'], codes: ['C72'], group: '뇌·신경·눈', profile: 'other', hint: OTHER_HINT },
  { id: 'eye', name: '눈의 암(망막모세포종·안구 흑색종 등)', aka: ['안구', '망막', '눈'], codes: ['C69'], group: '뇌·신경·눈', profile: 'other', hint: OTHER_HINT },
  { id: 'meningioma', name: '수막종(양성)', aka: ['수막'], codes: ['D32'], group: '뇌·신경·눈', profile: 'other', hint: OTHER_HINT },
  { id: 'brain-benign', name: '뇌·중추신경의 양성 종양', aka: ['청신경초종', '신경초종', '뇌하수체'], codes: ['D33'], group: '뇌·신경·눈', profile: 'other', hint: OTHER_HINT },
  { id: 'brain-uncertain', name: '수막·뇌·중추신경의 경계성 종양', codes: ['D42', 'D43'], group: '뇌·신경·눈', profile: 'other', hint: OTHER_HINT },

  /* ── 내분비 ── */
  { id: 'thyroid', name: '갑상선암', aka: ['갑상샘', '유두암', '여포암', '수질암', '역형성'], codes: ['C73'], group: '내분비', profile: 'thyroid' },
  { id: 'adrenal', name: '부신암', aka: ['부신', '갈색세포종'], codes: ['C74'], group: '내분비', profile: 'other', hint: OTHER_HINT },
  { id: 'endocrine-other', name: '그 밖의 내분비샘 암(부갑상선·뇌하수체 등)', aka: ['부갑상선', '뇌하수체', '송과체'], codes: ['C75'], group: '내분비', profile: 'other', hint: OTHER_HINT },
  { id: 'net', name: '신경내분비종양(유암종)', aka: ['NET', '카르시노이드', '유암종', '신경내분비'], codes: [], group: '내분비', profile: 'other', hint: OTHER_HINT },
  { id: 'thyroid-uncertain', name: '갑상선의 경계성 종양', aka: ['갑상선'], codes: ['D44.0'], group: '내분비', profile: 'thyroid' },
  { id: 'endocrine-uncertain', name: '그 밖의 내분비샘 경계성 종양(부신·뇌하수체·부갑상선 등)', aka: ['뇌하수체', '부신'], codes: ['D44'], group: '내분비', profile: 'other', hint: OTHER_HINT },

  /* ── 뼈·연부조직·피부 ── */
  { id: 'bone', name: '뼈의 암(골육종·연골육종·유잉육종)', aka: ['골육종', '육종', '뼈', '연골'], codes: ['C40', 'C41'], group: '뼈·연부조직·피부', profile: 'other', hint: OTHER_HINT },
  { id: 'soft-tissue', name: '연부조직 육종', aka: ['육종', '지방육종', '평활근육종'], codes: ['C49'], group: '뼈·연부조직·피부', profile: 'other', hint: OTHER_HINT },
  { id: 'peritoneum', name: '복막·후복막의 암', aka: ['복막', '후복막'], codes: ['C48'], group: '뼈·연부조직·피부', profile: 'other', hint: OTHER_HINT },
  { id: 'nerve', name: '말초신경의 암', codes: ['C47'], group: '뼈·연부조직·피부', profile: 'other', hint: OTHER_HINT },
  { id: 'melanoma', name: '흑색종', aka: ['멜라노마', '피부'], codes: ['C43'], group: '뼈·연부조직·피부', profile: 'other', hint: OTHER_HINT },
  { id: 'skin', name: '피부암(기저세포암·편평세포암)', aka: ['피부', '기저세포', '편평세포'], codes: ['C44'], group: '뼈·연부조직·피부', profile: 'other', hint: OTHER_HINT },
  { id: 'kaposi', name: '카포시육종', codes: ['C46'], group: '뼈·연부조직·피부', profile: 'other', hint: OTHER_HINT },

  /* ── 혈액·림프 ── */
  { id: 'hodgkin', name: '호지킨 림프종', aka: ['림프종', '임파선'], codes: ['C81'], group: '혈액·림프', profile: 'blood' },
  { id: 'nhl', name: '비호지킨 림프종', aka: ['림프종', '임파선', '미만성 거대 B세포', '여포성', 'T세포'], codes: ['C82', 'C83', 'C84', 'C85', 'C86'], group: '혈액·림프', profile: 'blood' },
  { id: 'myeloma', name: '다발골수종', aka: ['골수종', '형질세포'], codes: ['C90'], group: '혈액·림프', profile: 'blood' },
  { id: 'lymphoid-leukemia', name: '림프구성 백혈병(급성·만성)', aka: ['백혈병', 'ALL', 'CLL'], codes: ['C91'], group: '혈액·림프', profile: 'blood' },
  { id: 'myeloid-leukemia', name: '골수성 백혈병(급성·만성)', aka: ['백혈병', 'AML', 'CML'], codes: ['C92', 'C93', 'C94', 'C95'], group: '혈액·림프', profile: 'blood' },
  { id: 'immunoproliferative', name: '발덴스트룀 거대글로불린혈증 등 면역증식 질환', aka: ['발덴스트룀', '거대글로불린'], codes: ['C88'], group: '혈액·림프', profile: 'blood' },
  { id: 'heme-other', name: '그 밖의 림프·조혈조직 암', aka: ['조직구', '비만세포'], codes: ['C96'], group: '혈액·림프', profile: 'blood' },
  { id: 'pv', name: '진성 적혈구증가증', aka: ['적혈구증가증'], codes: ['D45'], group: '혈액·림프', profile: 'blood' },
  { id: 'mds', name: '골수형성이상증후군', aka: ['MDS', '골수이형성'], codes: ['D46'], group: '혈액·림프', profile: 'blood' },
  { id: 'mpn', name: '골수증식종양 등(본태성 혈소판증가증·골수섬유증 등)', aka: ['혈소판증가증', '골수섬유증', '골수증식'], codes: ['D47'], group: '혈액·림프', profile: 'blood' },

  /* ── 제자리암(0기) ── */
  { id: 'cis-oral', name: '입안·인두의 제자리암', codes: ['D00.0'], group: '제자리암(0기)', profile: 'headneck' },
  { id: 'cis-esophagus', name: '식도의 제자리암', codes: ['D00.1'], group: '제자리암(0기)', profile: 'esophagus' },
  { id: 'cis-stomach', name: '위의 제자리암', codes: ['D00.2'], group: '제자리암(0기)', profile: 'stomach' },
  { id: 'cis-colorectal', name: '대장·직장의 제자리암', aka: ['대장 0기'], codes: ['D01.0', 'D01.1', 'D01.2'], group: '제자리암(0기)', profile: 'colorectal' },
  { id: 'cis-gi-other', name: '그 밖의 소화기 제자리암(항문·간·담도 등)', codes: ['D01'], group: '제자리암(0기)', profile: 'other', hint: OTHER_HINT },
  { id: 'cis-larynx', name: '후두의 제자리암', codes: ['D02.0'], group: '제자리암(0기)', profile: 'headneck' },
  { id: 'cis-lung', name: '폐·기관지의 제자리암', codes: ['D02.1', 'D02.2'], group: '제자리암(0기)', profile: 'lung' },
  { id: 'cis-resp-other', name: '그 밖의 호흡기 제자리암', codes: ['D02'], group: '제자리암(0기)', profile: 'other', hint: OTHER_HINT },
  { id: 'cis-melanoma', name: '흑색종의 제자리암', codes: ['D03'], group: '제자리암(0기)', profile: 'other', hint: OTHER_HINT },
  { id: 'cis-skin', name: '피부의 제자리암', codes: ['D04'], group: '제자리암(0기)', profile: 'other', hint: OTHER_HINT },
  { id: 'cis-breast', name: '유방의 제자리암(관상피내암·소엽상피내암)', aka: ['DCIS', '관상피내암', '유방 0기'], codes: ['D05'], group: '제자리암(0기)', profile: 'breast' },
  { id: 'cis-cervix', name: '자궁경부의 제자리암', aka: ['자궁경부 0기'], codes: ['D06'], group: '제자리암(0기)', profile: 'gyn' },
  { id: 'cis-female', name: '자궁내막·외음·질의 제자리암', codes: ['D07.0', 'D07.1', 'D07.2', 'D07.3'], group: '제자리암(0기)', profile: 'gyn' },
  { id: 'cis-prostate', name: '전립선의 제자리암', codes: ['D07.5'], group: '제자리암(0기)', profile: 'prostate' },
  { id: 'cis-male', name: '음경·그 밖의 남성 생식기 제자리암', codes: ['D07'], group: '제자리암(0기)', profile: 'other', hint: OTHER_HINT },
  { id: 'cis-thyroid', name: '갑상선·내분비샘의 제자리암', codes: ['D09.3'], group: '제자리암(0기)', profile: 'thyroid' },
  { id: 'cis-other', name: '방광·눈 등 그 밖의 제자리암', aka: ['방광 0기'], codes: ['D09'], group: '제자리암(0기)', profile: 'other', hint: OTHER_HINT },

  /* ── 경계성·행동 불명 종양 ── */
  { id: 'gist', name: '위장관기질종양(GIST)·소화기 경계성 종양', aka: ['GIST', '기스트', '위장관기질'], codes: ['D37'], group: '경계성 종양', profile: 'other', hint: OTHER_HINT },
  { id: 'uncertain-resp', name: '호흡기·흉곽의 경계성 종양', codes: ['D38'], group: '경계성 종양', profile: 'other', hint: OTHER_HINT },
  { id: 'uncertain-female', name: '난소 경계성 종양 등 여성 생식기 경계성 종양', aka: ['난소 경계성'], codes: ['D39'], group: '경계성 종양', profile: 'gyn' },
  { id: 'uncertain-male', name: '남성 생식기의 경계성 종양', codes: ['D40'], group: '경계성 종양', profile: 'other', hint: OTHER_HINT },
  { id: 'uncertain-urinary', name: '신장·방광의 경계성 종양', codes: ['D41'], group: '경계성 종양', profile: 'other', hint: OTHER_HINT },
  { id: 'uncertain-other', name: '뼈·연부조직·피부·후복막 등의 경계성 종양', aka: ['데스모이드', '엽상종'], codes: ['D48'], group: '경계성 종양', profile: 'other', hint: OTHER_HINT },

  /* ── 부위가 정해지지 않은 암 ── */
  { id: 'unknown-primary', name: '원발 부위를 모르는 암', aka: ['원발불명', '미상'], codes: ['C80'], group: '부위 불명·전이', profile: 'other', hint: OTHER_HINT },
  { id: 'ill-defined', name: '부위가 정해지지 않은 암', codes: ['C76'], group: '부위 불명·전이', profile: 'other', hint: OTHER_HINT },
  { id: 'secondary', name: '전이암(처음 생긴 곳을 모를 때)', aka: ['전이', '림프절 전이', '뼈 전이', '뇌 전이'], codes: ['C77', 'C78', 'C79'], group: '부위 불명·전이', profile: 'other',
    hint: '처음 생긴 암(원발암)을 아시면 그 암을 고르세요 — 권고는 원발암을 따릅니다. 모르시면 이대로 두셔도 됩니다.' },
  { id: 'multiple', name: '여러 곳에 따로 생긴 암', aka: ['중복암', '다발성'], codes: ['C97'], group: '부위 불명·전이', profile: 'other',
    hint: '지금 치료받고 계신 암을 고르시면 그 암의 권고를 드립니다. ' + OTHER_HINT }
]

export const CATALOG_BY_ID: Record<string, CatalogEntry> = Object.fromEntries(CANCER_CATALOG.map((e) => [e.id, e]))

/** 갈래 순서 — 목록에 보이는 차례 */
export const CATALOG_GROUPS: string[] = [...new Set(CANCER_CATALOG.map((e) => e.group))]

const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase()

/** 이름·다른 이름·상병 코드로 찾는다. 빈 말이면 전부 */
export function searchCatalog(q: string): CatalogEntry[] {
  const k = norm(q)
  if (!k) return CANCER_CATALOG
  return CANCER_CATALOG.filter((e) =>
    norm(e.name).includes(k) || (e.aka ?? []).some((a) => norm(a).includes(k) || k.includes(norm(a))) ||
    e.codes.some((c) => norm(c).startsWith(k))
  )
}

/**
 * 화면에 보여 드릴 암 이름.
 * 목록에서 고르신 이름이 있으면 그 이름을, 없으면 묶음 이름을 쓴다. 고르신 이름이 지금 묶음과 맞지 않으면(묶음을 따로 바꾸셨으면) 묶음 이름.
 */
export function cancerDisplayName(patient: { cancer: CancerId; cancerDetail?: string }, profileName: string): string {
  const e = patient.cancerDetail ? CATALOG_BY_ID[patient.cancerDetail] : undefined
  return e && e.profile === patient.cancer ? e.name : profileName
}
