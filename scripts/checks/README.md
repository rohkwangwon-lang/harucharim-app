# 무작위 대량 검사

가상의 환자 조건과 식단을 마구 만들어 돌리면서
"이건 절대 일어나면 안 된다"에 해당하는 것들을 잡아낸다.
난수는 고정 씨앗을 쓰므로 같은 결과가 다시 나온다.

```bash
node_modules/.bin/jiti scripts/checks/engine.ts   # 추천 엔진 — 빈 끼니·금기 추천·합계
node_modules/.bin/jiti scripts/checks/data.ts     # 식품/영양제 데이터·날짜 계산·성분 판정
node_modules/.bin/jiti scripts/checks/diary.ts    # 기록 정규화·주월 집계·체중 추이
node_modules/.bin/jiti scripts/checks/barcode.ts  # 바코드 표 무결성·스캐너 표기 흔들림·다른 회사 값이 되살아나는가
node_modules/.bin/jiti scripts/checks/imported.ts # 수입 영양제 — 공장 원료·원료명 줄이 섞이지 않았는가, 영문·수입사로 찾아지는가
node_modules/.bin/jiti scripts/checks/rawnum.ts   # 원자료의 쉼표 숫자가 빠지지 않는가 — 나트륨 외 칸·제공량, 믿을 수 없는 값은 칸만 비웠는가
node_modules/.bin/jiti scripts/checks/season.ts   # 계절이 실제로 추천을 바꾸는가
node_modules/.bin/jiti scripts/checks/targets.ts  # 열량·단백질 목표와 조정 사유
node_modules/.bin/jiti scripts/checks/rules.ts    # 임상 규칙·출처·상호작용 무결성
node_modules/.bin/jiti scripts/checks/journey.ts  # 120명이 45일을 실제로 지나가 본다
node_modules/.bin/jiti scripts/checks/weight.ts   # 체중이 오르내릴 때 목표·권고가 따라오는가
node_modules/.bin/jiti scripts/checks/micro.ts    # 칼륨·인·칼슘·철과 결핍 영양제 권고가 서로 부딪치지 않는가
node_modules/.bin/jiti scripts/checks/intent.ts   # 하기로 한 일이 실제로 일어나는가 (오류 찾기가 아니라 동작 확인표)
node_modules/.bin/jiti scripts/checks/notice.ts   # 약관이 약속한 고지 기간(7일·불리한 변경 30일)을 지켰는가
node_modules/.bin/jiti scripts/checks/autotag.ts  # 받아 온 식품에 날것·가공육·자몽 태그가 붙는가 (양쪽 방향)
node_modules/.bin/jiti scripts/checks/extfood.ts  # 찾기·바코드로 담은 시판 식품이 목록·합계에 나오고 다시 열어도 남는가, 번호가 밀려도 다른 제품으로 바뀌지 않는가
node_modules/.bin/jiti scripts/checks/login.ts    # 로그인 문 — 소셜이 없는 분의 길, 재설정 순서, 오류 문구, 날짜 문, 편지 서식
node_modules/.bin/jiti scripts/checks/expiry.ts   # 기한 목록이 키·바깥 주소·도메인을 다 덮는가, 휴면 점검 간격
node_modules/.bin/jiti scripts/checks/sense.ts    # 상식 — 권장의 이유가 그 음식에 맞는가, 날것·젓갈·술이 이름으로 봐도 걸리는가 (약 29만 종)
node_modules/.bin/jiti scripts/checks/restore.ts  # 저장된 자료가 낡았거나 깨졌어도 앱이 열리는가
node_modules/.bin/jiti scripts/checks/cancers.ts  # 산정특례 암(C00–C97·D00–D09·D32–D33·D37–D48)이 모두 고를 수 있게 있는가, 세부 사항 전용 안내(저요오드식·이식·휘플)가 고를 때만 켜지는가
PEOPLE=2500 SEED=11 node_modules/.bin/jiti scripts/checks/cancerfuzz.ts  # 새 암종(갑상선·혈액·담도·그 밖의 암) 무작위 환자 — 엔진과 따로 적은 해조류·날것 잣대로 판정·하루·며칠치 식단을 봄(약 1분, 평소 묶음 밖)
node_modules/.bin/jiti scripts/checks/docs.ts     # 문서(질의서·스토어 원고·발표 자료)에 적은 숫자가 앱과 같은가
node_modules/.bin/jiti scripts/checks/sample.ts   # 가입 없이 보는 한 끼 예시 — 한 상의 꼴, 입안이 헌 날 빠지는 것, 장보기, '피하세요' 가 무엇 때문인지
node_modules/.bin/jiti scripts/checks/variety.ts  # 같은 주재료 되풀이·반찬 없는 밥상·찌개 담은 점심·몸 상태별(입안 헐음·덤핑·설사·호중구) 어긋남
node_modules/.bin/jiti scripts/checks/sodium.ts   # 나트륨 값이 살아 있는가 — 쉼표·믿기 어려운 저값·행 번호·1회량, 헛경보 쪽까지
node_modules/.bin/jiti scripts/checks/safety.ts   # 2026-10-15 안전 검토 — 식단 균형·다시 구성·연하곤란 질감·날것·와파린 두 길·옥살리플라틴·스타후르츠·응급 안내
node_modules/.bin/jiti scripts/checks/swipe.ts    # 왼쪽 끝에서 밀어 뒤로(2026-11-18) — 가장자리·세로 스크롤 구분, 덮개 창 > 하위 화면 > 앞 탭 순서
node_modules/.bin/jiti scripts/checks/citations.ts # 출처(2026-11-19 애플 1.4.1 반려) — 모든 문헌 링크, 맨글자 출처 없음, 식단 화면 4곳 '이 식단의 출처', 아이폰에서 안 열리는 앱 안 문서 링크
node_modules/.bin/jiti scripts/checks/account.ts   # 계정 삭제(2026-11-19 애플 5.1.1(v) 반려) — 내 정보 맨 위 계정 카드, 확인 단계, 삭제 뒤 안내, 서버 함수
node_modules/.bin/jiti scripts/checks/plan.ts     # 며칠치 식단·장보기(2026-10-23) — 재료표 무결성, 5일 계획의 피하세요·되풀이·열량, 장보기 목록
PEOPLE=3000 node_modules/.bin/jiti scripts/checks/patient.ts  # 환자 입장 — 읽을 수 있는가, 이유가 오는가, 앱이 스스로 어긋나지 않는가

# 모든 입력을 한꺼번에 — 환자 칸 전부·기록·검색어·바코드·망가진 값. 안 밟힌 값·짝도 적는다(2026-11-05, 출시 전)
PEOPLE=3000 SEED=1 node_modules/.bin/jiti scripts/checks/fuzzall.ts
SWEEP=1 node_modules/.bin/jiti scripts/checks/fuzzall.ts   # 시판 식품 273,080행 전부도 훑는다

# 대규모 실행 — 위 규칙들을 한자리에 모아 훨씬 큰 표본으로 돌린다.
# 돌면서 무엇이 얼마나 자주 추천되는지 세어 docs/추천-식단-top100.md 에 적는다.
PEOPLE=2000 DAYS=90 node_modules/.bin/jiti scripts/checks/bigrun.ts
```

## 전문의가 정한 것은 검사에 못 박는다

임상 판단으로 정해진 것은 "살펴볼 것" 목록에 계속 띄우지 않고, 정해진 대로인지를 검사가 지킨다(2026-10-13).

| 정해진 것 | 지키는 자리 |
|---|---|
| 자몽은 항암제를 쓰는 동안에만 '피하세요' | `rules.ts` 자몽 표 |
| 훈제연어·반숙/수란·생햄·전복장은 호중구가 낮은 동안 '피하세요' | `autotag.ts` 이름 목록 · `rules.ts` · `sense.ts`(29만 종, 97 % 아래면 실패) |
| 낫토·청국장은 와파린에 '주의' (올리지 않되 사라지면 실패) | `sense.ts` 6-2 |
| 상황을 전제로 한 문구는 고르지 않아도 띄움 | `sense.ts` — 건수만 적음 |
| 화면에 '금기' 라는 말을 쓰지 않음 | `rules.ts` — 문자열과 JSX 글자를 TypeScript 로 읽음 |
| 권장의 문턱은 식약처 '급원' 기준, 한 자리에서만 정함 | `rules.ts` — `SOURCE_PER_SERVING` 이 아니면 실패 |
| 호중구감소는 시기로 고르든 증상으로 고르든 같은 답 | `rules.ts` · `sense.ts` |
| 항호르몬제와 자몽 — 타목시펜·레트로졸 '피하세요', 아나스트로졸·엑스메스탄·ADT '주의'. 등급은 C, 이유 글에 "함께 써 본 연구는 없다" | `rules.ts` |
| 생과일·생채소가 나오면 "씻어서" 를 그 음식 옆에 | `rules.ts`(식단 120일) · `sense.ts`(받아 온 생과일·생채소 456종) · 화면 시험 |
| 살라미·건조 소시지·훈제오리는 호중구가 낮은 동안 '주의' 와 "데워서" | `rules.ts` · `sense.ts`(804종) · `autotag.ts` |
| 몸 수치 칸은 범위 안의 값만 저장 — 읽는 문과 쓰는 문의 잣대가 같다 | `restore.ts` · 화면 무작위 입력 시험 |
| "범위 안에 있습니다" 라고 적은 숫자는 정말 범위 안 | `rules.ts`(무작위 합계 4,000가지) · `diary.ts` |
| 문서에 적은 숫자(규칙·문헌·약의 수)가 앱과 같다 | `docs.ts` — 숫자는 `scripts/doc-numbers.ts` 가 센다 |

## 다른 씨앗으로 돌리기

난수를 쓰는 검사는 `SEED=<정수>` 로 씨앗을 바꿀 수 있다. 고정 씨앗만 돌리면
"그 씨앗에서 안 걸리는 것" 은 영영 안 걸린다 — 2026-10-13 에 새 씨앗 여섯 개로 돌려서
고정 씨앗으로는 한 번도 안 걸리던 것 두 가지를 찾았다(목표를 낮추고 사유를 안 밝힌 경우,
하루에 읽을 것이 25가지인 날).

```bash
SEED=20261013 node_modules/.bin/jiti scripts/checks/compose.ts
```

- 정수가 아닌 값을 주면 검사가 멈춘다(`_seed.ts`). 예전에는 NaN 이 조용히 0 으로 바뀌어
  "다른 씨앗 여섯 개" 가 실은 같은 씨앗 하나였다.
- `bigrun.ts` 는 SEED 를 주면 `docs/추천-식단-top100.md` 를 덮어쓰지 않는다.

## 화면 자가시험

엔진 검사는 화면을 열어 보지 않는다. `scripts/selftest/ui-monkey.mjs` 는 무작위 상태
(보통 · 극단 · 낡거나 깨진 저장 자료)를 머리 없는 크롬에 넣고 일곱 탭을 다 눌러 보며
멈춤 · 깨진 글자(NaN·undefined) · 가로 넘침 · 콘솔 오류 · 글자 크기 미적용을 찾는다.

```bash
VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npx vite build --outDir /tmp/hc-nologin --emptyOutDir
node_modules/.bin/jiti scripts/selftest/dump-ids.ts > /tmp/harucharim-ids.json
node scripts/selftest/ui-monkey.mjs /tmp/hc-nologin /tmp/harucharim-ids.json /tmp/hc-monkey 200 <씨앗>
```

저장 형식(`AppState`)이나 화면 틀을 바꾼 뒤에 돌린다. 2분쯤 걸린다.

### 무작위 입력 — `ui-fuzz.mjs`

`ui-monkey.mjs` 가 "이런 상태에서 열리는가" 를 본다면 이것은 **사람 손이 하는 일** 을 한다.
보이는 칸과 단추를 아무렇게나 고르고, 숫자 칸에 엉뚱한 값(빈칸·음수·글자·아주 큰 수·전각 숫자)을 넣고,
칩을 켜고 끄고, 중간중간 새로 고쳐 저장된 것이 그대로 돌아오는지 본다. 걸리면 씨앗과 직전에 한 일 열두 가지를 적는다.

```bash
node scripts/selftest/ui-fuzz.mjs /tmp/hc-nologin /tmp/harucharim-ids.json /tmp/hc-fuzz 40 240 <씨앗>
ONLY=3,7 node scripts/selftest/ui-fuzz.mjs … (같은 판 수·횟수·씨앗)   # 걸린 판만 다시
```

처음 돌린 날(2026-10-13) 찾은 것 — 체중·키·나이 칸이 친 값을 그대로 저장해 키 0 에 BMI 가 Infinity 로 떴다.

`INSTALL=1` 을 주면 화면의 '상품 데이터 받기' 를 실제로 눌러 받고 시작한다 — 안 받으면 시판 식품·영양제 찾기와 바코드 길은 한 번도 밟히지 않는다. `WORKERS=` 로 일꾼 수를 정한다.

**두 시험 모두 크롬을 `--disable-background-timer-throttling` 으로 띄운다.** 안 그러면 뒤에 있는 탭의 타이머가
1초에 한 번으로 묶여, 0.1초 쉬려던 것이 1초가 되고 "응답 없음" 이 쏟아진다(앱이 느린 것이 아니었다).

검사가 헛돌지 않는지 보려면 engine.ts 가 찍는 커버리지 숫자를 본다.
제외 건수나 추천 건수가 0 이면 그 검사는 아무것도 확인하지 않은 것이다.

가짜 값에 주의한다. 한동안 모든 검사가 치료 시기를 'survivor'·'pre_op' 로 적고 있었는데
실제 값은 'survivorship'·'post_op' 였다. 타입이 any 로 새면서 조용히 통과했고,
그 바람에 생존기 규칙 8 건과 호중구감소증 규칙 2 건이 한 번도 검사되지 않았다.
검사를 새로 쓸 때는 데이터에서 실제로 쓰이는 값을 먼저 세어 보고 그것만 쓴다.

## 타입 검사

`npm run build` 의 `tsc -b` 가 이제 `scripts/` 까지 본다(tsconfig.scripts.json).
여태 `src` 만 보고 있어서, 앱을 지키는 검사 자체가 무방비였다.
실제로 patient.ts 가 존재하지 않는 치료 시기(`pre_op`)를 쓰고 있었고,
없는 속성(`DayNote.label`)을 읽어 검사 두 개가 한 번도 돈 적이 없었다.
검사를 새로 만들거든 `npx tsc -b` 를 먼저 돌릴 것.

## 잣대가 틀릴 수 있다

`DayNote.label` 을 고쳐 돌렸더니 714종이 걸렸는데, 틀린 것은 앱이 아니라 잣대였다.
앱이 "단백질이 많습니다" 라고 할 때 덧붙이는 말이
"암 환자에게는 **모자란** 것보다 나은 쪽" 이었고, 정규식이 그 '모자란' 을 물었다.
**산문을 정규식으로 읽지 말고 구조화된 값(tone·level)을 볼 것.**
