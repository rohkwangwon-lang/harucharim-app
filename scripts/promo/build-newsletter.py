"""
환자 소식지(매주) 끼움 쪽 — 하루차림 안내 (2026-12-17 선생님 요청).

두 가지: ① 호마다 '이번 호의 질문'이 바뀌는 쪽 11판 ② 암종과 관계없는 공통 쪽(몸 상태·약·영양제·기록) 1판.

한 쪽은 늘 같고, 아래 '이번 호의 질문' 칸만 호마다 바뀐다(11가지). 매주 받는 분이 같은 쪽을 되풀이해 보지 않게.
 - 질문 칸 문장·숫자는 앱 문장과 같다(docs/홍보/잘못-알려진-이야기.html 과 src/data 대조, 2026-12-17 grep 확인).
 - '같은 음식, 다른 답' 세 줄은 2026-12-17 엔진으로 다시 판정해 확인했다(광어회·새우젓·청국장).
 - 고르실 수 있는 암: 1.0.2(App Store 2026-12-05 출시)부터 13가지 + 그 밖의 암.

환자용 자료의 말 규칙(docs/홍보/게시물-문구.md 0절, build-launch.py 와 같음):
 - '무료'·'판매 없음' 쓰지 않음 · 효능('재발을 막는'·'면역력'·'치료 효과') 내세우지 않음
 - 만든 사람: 원내 소식지라 선생님 요청(12/17)으로 '포항 세명기독병원 방사선종양학과 노광원 부장이 직접 만들었습니다'를 싣는다
   (다른 환자용 홍보물의 '전문의가 만든' 금지는 그대로)
 - 안드로이드: 비공개 테스트 모집 칸. 구글 계정 주소는 1:1로만, '진료에 아무 영향 없음'·'평점·후기 부탁 안 함'을 빼지 않는다
 - 별점·리뷰 부탁 안 함 · QR 은 App Store(/get) 하나 · 웹 주소 싣지 않음 · 바코드 말하지 않음
 - '진료실에서 알려주지 않는' 대신 '진료 시간에 다 여쭤보기 어려웠던'

쓰는 법:  python3 scripts/promo/build-newsletter.py   → docs/홍보/소식지/*.html
그다음:   zsh scripts/promo/print-newsletter.sh        → PDF·PNG
"""
import base64, io, os
import qrcode
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'docs/홍보/소식지')
os.makedirs(OUT, exist_ok=True)

GET = 'https://harucharim.com/get/'
CANCERS = '유방 · 위 · 대장 · 폐 · 간 · 갑상선 · 전립선 · 췌장 · 담도·담낭 · 식도 · 두경부 · 부인암 · 혈액암'
LEGAL = ('이 앱은 의료기기가 아니며 진료를 대신하지 않습니다. 치료에 관한 결정은 담당 의료진과 상의하세요. '
         '만 14세 이상 이용할 수 있습니다.')
CAN_HTML = ' · '.join(f'<span class="nw">{c}</span>' for c in CANCERS.split(' · '))

# 이번 호의 질문 — (짧은 이름, 묶음, 질문, 답, 까닭)
STORIES = [
    ('콩', '끊지 않으셔도 됩니다', '“유방암이면 두부·된장·두유를 끊어야 한대요.”', '끊지 않으셔도 됩니다.',
     '유방암 환자 9,514명 연구에서 콩 이소플라본을 하루 10 mg 이상 드신 분들의 재발이 25 % 낮았습니다. 농축 보충제는 따로 봅니다.'),
    ('생채소', '끊지 않으셔도 됩니다', '“항암 중에는 생과일·생채소를 먹으면 안 된대요.”', '잘 씻어 드시면 됩니다. 새싹채소만은 익혀 드세요.',
     '가려 먹는 식단이 감염을 줄인다는 근거는 6편·1,114명 분석에서 확인되지 않았습니다. 담당 의료진이 따로 정해 주신 기준이 있으면 그것을 먼저 따르세요.'),
    ('고기', '끊지 않으셔도 됩니다', '“암 환자는 고기를 줄여야 한대요.”', '단백질은 오히려 넉넉히 드셔야 합니다.',
     '체중 1 kg당 1~1.5 g, 60 kg이면 하루 60~90 g입니다. 줄이실 것은 햄·소시지 같은 가공육입니다.'),
    ('홍삼', '끊지 않으셔도 됩니다', '“홍삼은 유방암에 나쁘대요.” / “꼭 챙겨 먹어야 한대요.”', '피하실 이유도, 일부러 챙기실 이유도 없습니다.',
     '유방암 생존자 4,149명 연구에서 삶의 질은 다르지 않았습니다. 와파린 같은 약을 드신다면 따로 확인하세요.'),
    ('저요오드식', '끊지 않으셔도 됩니다', '“방사성요오드 치료 전에는 소금도 끊어야 한대요.”', '정제염으로 간을 하시면 됩니다.',
     '줄이실 것은 김·미역·다시마 같은 해조류입니다. 소금·간장·된장의 요오드는 하루 2.4 µg로 매우 적고, '
     '소금까지 끊으면 혈액 속 나트륨이 떨어질 수 있습니다. 치료가 끝나면 해조류도 다시 드셔도 됩니다.'),
    ('항산화제', '조심하실 것', '“항산화 영양제는 많이 먹을수록 좋대요.”', '치료 중 고용량 항산화 보충제는 권하지 않습니다.',
     '두경부암 환자 540명 시험에서 비타민 E를 보충한 기간에 이차암이 2.9배 많았습니다. 음식으로 드시는 채소·과일은 다른 이야기입니다.'),
    ('자몽', '조심하실 것', '“자몽은 약 먹는 시간만 피하면 된대요.”', '시간을 띄워도 해결되지 않습니다.',
     '먹고 24시간이 지나도 효과의 4분의 1이 남습니다. 드시는 약에 따라 다르니 앱에 약 이름을 넣어 확인해 보세요.'),
    ('비타민D', '조심하실 것', '“비타민 D는 많이 먹을수록 좋대요.”', '결핍이 있으면 채우는 것입니다.',
     '일반인 25,871명 연구(VITAL)에서 암 발생이 줄지 않았습니다. 하루 상한은 100 µg(4,000 IU)입니다.'),
    ('곶감', '몰라서 놓치기 쉬운 것', '“위 수술 뒤에 곶감 정도는 괜찮겠지요?”', '감·곶감은 조심하세요.',
     '감의 탄닌이 위에서 덩어리(위석)가 될 수 있고, 위절제 뒤에는 더 잘 생깁니다.'),
    ('B12', '몰라서 놓치기 쉬운 것', '“위를 다 떼어 냈는데 종합비타민이면 충분하겠지요?”', '비타민 B12는 평생, 따로 챙기셔야 합니다.',
     '주사가 흔히 쓰이고, 하루 500~1,500 µg을 먹는 방법도 연구되어 있습니다. 방법과 용량은 담당 의료진과 정하세요.'),
    ('칡즙', '아직 모르는 것', '“칡즙이 갱년기에 좋대요.” / “로열젤리가 기운 나게 해 준대요.”', '호르몬 양성 유방암이라면 ‘주의’로 둡니다.',
     '해롭다는 근거가 있어서가 아니라 근거가 없어서입니다. 벌·꽃가루 알레르기나 천식이 있으시면 로열젤리는 드시지 마세요.'),
]

# 같은 음식, 다른 답 — 2026-12-17 엔진 판정(유방암·수술 뒤 회복기 60 kg 여성 기준)
SAME = [
    ('광어회', ('항암 중 호중구가 낮을 때', 'avoid'), ('치료를 마친 뒤', 'prefer')),
    ('새우젓', ('위암', 'avoid'), ('유방암', 'caution')),
    ('청국장', ('와파린을 드실 때', 'caution'), ('드시는 약이 없을 때', 'prefer')),
]
LV = {'prefer': ('✓', '권장'), 'caution': ('!', '주의'), 'avoid': ('✕', '피하세요')}


def qr_svg(url: str, color='#2f4526') -> str:
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
    q.add_data(url)
    q.make(fit=True)
    m = q.get_matrix()
    n = len(m)
    rects = ''.join(f'<rect x="{x}" y="{y}" width="1.02" height="1.02"/>'
                    for y, row in enumerate(m) for x, v in enumerate(row) if v)
    return (f'<svg class="qr" viewBox="0 0 {n} {n}" xmlns="http://www.w3.org/2000/svg" role="img" '
            f'aria-label="QR 코드 — {url}" shape-rendering="crispEdges"><rect width="{n}" height="{n}" fill="#fff"/>'
            f'<g fill="{color}">{rects}</g></svg>')


def shot(name: str, width=600) -> str:
    im = Image.open(os.path.join(ROOT, f'docs/출시/스크린샷/{name}.png')).convert('RGB')
    im = im.crop((178, 618, 1112, 2560))
    h = round(im.height * width / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'JPEG', quality=84, optimize=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()


def icon(size=160) -> str:
    im = Image.open(os.path.join(ROOT, 'public/icon-512.png')).convert('RGBA').resize((size, size), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


FONT = ('<link rel="preconnect" href="https://fonts.googleapis.com">'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700'
        '&family=Noto+Sans+KR:wght@400;500;700&display=swap">')

MAKER = ('포항 세명기독병원 방사선종양학과 <b>노광원 부장</b>이 직접 만들었습니다.')
MAKER_MORE = ('20년 넘게 암 환자를 치료하며 가장 자주 받은 질문에 답하려고 만들었습니다. '
              '음식마다 이유와 출처를 적었고, 근거가 없는 것은 “아직 모릅니다”라고 적었습니다. '
              '적어 두신 체중과 식단은 휴대폰 안에만 저장됩니다.')

# 증상별 — 앱 규칙(src/data/conditionRules.ts) 제목을 풀어 쓴 것. 암종과 관계없이 그 증상을 고르면 붙는다.
SYMPTOMS = [
    ('입맛이 없을 때', '양보다 한 입의 밀도를 올리고, 국물로 배부터 채우지 않게 짭니다.'),
    ('입안이 헐었을 때', '맵고 시고 짜고 거친 것은 빼고, 미지근하고 부드러운 음식으로 바꿉니다.'),
    ('메스꺼울 때', '기름지고 냄새가 강한 음식은 줄이고, 아침 빈속에는 마른 음식을 조금 드시게 합니다.'),
    ('설사할 때', '잔사가 적은 음식과 수분을 채우고, 유당·기름진 음식·카페인은 줄입니다.'),
    ('변비일 때', '섬유와 수분을 함께 늘립니다. 마약성 진통제 때문이면 섬유만으로는 부족합니다.'),
    ('삼키기 힘들 때', '삼키기 쉬운 형태로 바꾸는 것이 먼저입니다. 거칠거나 잘 뭉치는 음식은 피합니다.'),
]
MORE = [
    ('드시는 약과 부딪히는 음식', '약 25가지를 고르실 수 있습니다. 와파린이면 청국장은 끊지 말고 ‘일정하게’, 자몽은 약에 따라 피하시도록 알려 드립니다.'),
    ('영양제·건강기능식품', '시판 제품을 이름으로 찾아, 치료 중 고용량 항산화 보충제처럼 조심하실 성분을 짚어 드립니다.'),
    ('체중과 한 주 영양', '드신 것과 체중을 적어 두시면 한 주 동안 열량·단백질이 얼마나 모자랐는지 보여 드립니다.'),
    ('며칠치 식단과 장보기', '최대 5일치 식단을 한 번에 짜고, 장보기 목록도 만들어 드립니다.'),
]
PHASES = '방사선치료 중 · 항암치료 중 · 호중구가 낮을 때 · 수술 뒤 회복기 · 치료를 마친 뒤'

# 앱과 같은 쌀·잎·간장 빛깔. 흑백 복사에서도 읽히도록 판정은 글자와 기호(✓ ! ✕)로도 나눈다.
CSS = """
:root{--rice:#faf9f4;--ink:#24221d;--soft:#57534a;--line:#dcd8cb;--leaf:#2f4526;--leaf2:#5b7d42;--wash:#edf1e4;
--soy:#7e4a1f;--soywash:#f5e8d6;--paper:#fff;
--ok:#2f4526;--okbg:#e3ebd6;--cau:#6e4a10;--caubg:#f7e9c6;--no:#7b3428;--nobg:#f6dfd8}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#d6d2c6;color:var(--ink);font-family:'Noto Sans KR',system-ui,sans-serif;line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}
@page{size:A4;margin:0}
.sheet{width:210mm;height:297mm;margin:10mm auto;background:var(--rice);overflow:hidden;padding:10mm 14mm 7mm;display:flex;flex-direction:column}
@media print{body{background:none}.sheet{margin:0}}
@media screen and (max-width:800px){body{background:var(--rice)}.sheet{margin:0}}
.nw{white-space:nowrap}

.mast{display:flex;align-items:center;gap:3.2mm;padding-bottom:2.6mm;border-bottom:.5mm solid var(--leaf)}
.mast img{width:10.5mm;height:10.5mm;border-radius:2.5mm}
.mast b{font-family:'Gowun Batang',serif;font-size:17pt;color:var(--leaf);line-height:1}
.mast span{font-size:9.5pt;color:var(--soft)}
.mast .r{margin-left:auto;font-size:9.5pt;color:var(--leaf);font-weight:700;letter-spacing:.04em}

.hero{display:grid;grid-template-columns:1fr 46mm;gap:7mm;margin-top:4.4mm;align-items:stretch}
.kick{margin:0 0 2.2mm;font-size:10.5pt;color:var(--soy);font-weight:700;letter-spacing:.03em}
.qs{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:1mm}
.qs li{font-family:'Gowun Batang',serif;color:var(--ink);line-height:1.25;font-size:14pt}
.qs li:nth-child(2){padding-left:8mm}.qs li:nth-child(3){padding-left:16mm}
h1{font-family:'Gowun Batang',serif;font-size:19.5pt;line-height:1.28;color:var(--leaf);margin:3.6mm 0 2mm;letter-spacing:-.01em;text-wrap:balance}
.lead{margin:0;font-size:11.3pt;line-height:1.58}
.lead b{font-weight:700;color:var(--leaf)}
.can{margin:2.6mm 0 0;padding:2mm 3.2mm;background:var(--wash);border-radius:2mm;font-size:9.6pt;line-height:1.5;color:var(--ink)}
.can b{color:var(--leaf)}
.phone{border-radius:6mm;overflow:hidden;border:1.8mm solid #2a2925;background:#fff;min-height:0;position:relative}
.phone img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:top}

/* 만든 사람 — 서명처럼 */
.maker{display:grid;grid-template-columns:auto 1fr;gap:5mm;align-items:center;margin-top:4.2mm;padding:2.4mm 0;border-top:.6mm solid var(--leaf2);border-bottom:.25mm solid var(--line)}
.maker .who{font-family:'Gowun Batang',serif;color:var(--leaf);font-size:9pt;line-height:1.3;text-align:center;padding-right:5mm;border-right:.25mm solid var(--line)}
.maker .who b{display:block;font-size:15pt;letter-spacing:.06em}
.maker p{margin:0;font-size:9.3pt;line-height:1.5;color:var(--soft)}
.maker p:first-child{font-size:11pt;color:var(--ink);margin-bottom:.6mm}
.maker p b{color:var(--leaf)}

h2.t{margin:0 0 1.6mm;font-family:'Gowun Batang',serif;font-size:14pt;color:var(--leaf);line-height:1.25}
h2.t small{font-family:'Noto Sans KR',sans-serif;font-size:9.3pt;color:var(--soft);font-weight:400;margin-left:2mm}
.same{margin-top:4.6mm}
.same table{width:100%;border-collapse:collapse;font-size:10.3pt}
.same td{padding:.7mm 0;border-bottom:.25mm solid var(--line);vertical-align:middle}
.same tr:first-child td{border-top:.25mm solid var(--line)}
.same td.f{width:22mm;font-weight:700;font-size:11pt}
.same td.w{color:var(--soft);text-align:right;padding-right:2.5mm}
.same td.c{width:25mm}
.same td.sep{width:5mm}
.chip{display:inline-flex;align-items:center;gap:1.3mm;padding:.5mm 2.6mm .6mm 2mm;border-radius:10mm;font-weight:700;font-size:9.8pt;white-space:nowrap}
.chip i{font-style:normal;display:inline-grid;place-items:center;width:4.1mm;height:4.1mm;border-radius:50%;font-size:7.4pt;color:#fff}
.prefer{background:var(--okbg);color:var(--ok)}.prefer i{background:var(--ok)}
.caution{background:var(--caubg);color:var(--cau)}.caution i{background:var(--cau)}
.avoid{background:var(--nobg);color:var(--no)}.avoid i{background:var(--no)}
.same .note{margin:1mm 0 0;font-size:8.6pt;color:var(--soft)}

.bot{display:grid;grid-template-columns:1.15fr 1fr;gap:5mm;margin-top:auto;padding-top:3.6mm}
.story{background:var(--soywash);border-radius:3mm;padding:3.4mm 4.6mm 3.6mm;display:flex;flex-direction:column}
.story h2{margin:0 0 1.4mm;font-family:'Gowun Batang',serif;font-size:14pt;color:var(--soy);line-height:1.25;display:flex;align-items:baseline;gap:2mm}
.story h2 span{font-family:'Noto Sans KR',sans-serif;font-size:8.6pt;font-weight:700;color:var(--soy);border:.3mm solid var(--soy);border-radius:10mm;padding:.2mm 2.2mm;margin-left:auto;white-space:nowrap}
.story .q{margin:0 0 1mm;font-family:'Gowun Batang',serif;font-size:11.8pt;line-height:1.4}
.story .a{margin:0 0 1mm;font-size:11.2pt;font-weight:700;color:var(--ink);line-height:1.45}
.story .y{margin:0;font-size:9.2pt;line-height:1.55;color:var(--soft)}

.get{background:var(--paper);border:.3mm solid var(--line);border-radius:3mm;padding:3.4mm 4.2mm;display:grid;grid-template-columns:26mm 1fr;gap:2.2mm 3.6mm;align-content:start;align-items:start}
.get .qr{display:block;width:26mm;height:26mm}
.get h2{grid-column:1/-1;margin:0;font-family:'Gowun Batang',serif;font-size:13.5pt;color:var(--leaf);line-height:1.25}
.get ol{margin:0;padding:0 0 0 4.2mm;font-size:9.1pt;line-height:1.45;display:flex;flex-direction:column;gap:.8mm}
.get ol li::marker{color:var(--leaf);font-weight:700}
.get .and{margin:1.6mm 0 0;font-size:8.4pt;color:var(--soft);line-height:1.45;border-top:.25mm solid var(--line);padding-top:1.4mm}

/* 안드로이드 비공개 테스트 — 점선 테두리로 '모집 공고' 처럼 */
.tester{margin-top:3.4mm;border:.4mm dashed var(--leaf2);border-radius:3mm;padding:2.8mm 4.4mm;display:grid;grid-template-columns:34mm 1fr;gap:4mm;align-items:start;background:var(--paper)}
.tester .h{font-family:'Gowun Batang',serif;color:var(--leaf);font-size:12pt;line-height:1.3;font-weight:700}
.tester .h small{display:block;font-family:'Noto Sans KR',sans-serif;font-size:8.6pt;font-weight:700;color:var(--soy);letter-spacing:.04em;margin-bottom:.8mm}
.tester p{margin:0 0 .7mm;font-size:9pt;line-height:1.48}
.tester p:last-child{margin:0;color:var(--soft);font-size:8.6pt}
.tester b{color:var(--leaf)}
.legal{margin:2.6mm 0 0;font-size:7.7pt;color:var(--soft);text-align:center;line-height:1.5}

/* 2쪽 — 암종과 관계없는 안내 */
.h2hero{margin-top:5mm}
.h2hero h1{font-size:22pt;margin:0 0 2mm;line-height:1.25}
.h2hero .lead{max-width:none}
.sym{list-style:none;padding:0;margin:4.4mm 0 0;display:grid;grid-template-columns:repeat(3,1fr);gap:3mm 4mm}
.sym li{background:var(--paper);border:.25mm solid var(--line);border-radius:2.4mm;padding:2.4mm 3.2mm 2.6mm}
.sym h3{margin:0 0 .6mm;font-family:'Gowun Batang',serif;font-size:12.5pt;color:var(--soy);line-height:1.25}
.sym p{margin:0;font-size:9.2pt;line-height:1.48;color:var(--ink)}
.phases{margin:2.6mm 0 0;font-size:9.4pt;color:var(--soft)}
.phases b{color:var(--leaf)}
.more{display:grid;grid-template-columns:1fr 40mm;gap:6mm;margin-top:4.4mm}
.more ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:3mm 5mm;align-content:start}
.more li{border-top:.6mm solid var(--leaf2);padding-top:2mm}
.more h3{margin:0 0 .4mm;font-size:10.8pt;line-height:1.35}
.more p{margin:0;font-size:9pt;line-height:1.48;color:var(--soft)}
.more .phone{height:auto}
.anyc{margin:4mm 0 0;padding:2.2mm 3.4mm;background:var(--wash);border-radius:2mm;font-size:9.6pt;line-height:1.5}
.anyc b{color:var(--leaf)}
.bot2{display:grid;grid-template-columns:1fr 1.25fr;gap:5mm;margin-top:auto;padding-top:3.6mm}
.bot2 .tester{margin:0;grid-template-columns:1fr;gap:2.4mm;align-content:start}
"""


def chip(level: str) -> str:
    sym, name = LV[level]
    return f'<span class="chip {level}"><i>{sym}</i>{name}</span>'


def head(title: str) -> str:
    return (f'<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{title}</title>{FONT}<style>{CSS}</style></head><body><main class="sheet">\n'
            f'<header class="mast"><img src="{ICON}" alt=""><b>하루차림</b><span>암 치료 중 식사 안내 앱</span><span class="r">App Store</span></header>\n')


def maker() -> str:
    return (f'<section class="maker"><div class="who">만든 사람<b>노광원</b></div>'
            f'<div><p>{MAKER}</p><p>{MAKER_MORE}</p></div></section>')


def get_box() -> str:
    return (f'<section class="get"><h2>아이폰 카메라로 비춰 보세요</h2>{qr_svg(GET)}'
            '<div><ol><li>App Store에서 ‘하루차림’ 받기</li><li>‘가입 없이 한 끼 예시’로 먼저 둘러보기</li>'
            '<li>암 종류·치료 시기를 고르면 오늘의 상</li></ol>'
            '<p class="and">휴대폰이 낯서시면 가족분께 이 쪽을 보여 주세요.</p></div></section>')


def tester() -> str:
    return ('<section class="tester"><div class="h"><small>안드로이드 비공개 테스트</small>함께 써 주실 분을 찾습니다</div><div>'
            '<p>안드로이드 앱은 구글 플레이 출시를 앞두고 <b>비공개 테스트</b> 중입니다. '
            '<b>14일 동안</b> 설치해 두고 이틀에 한 번쯤 열어 봐 주세요. 환자가 아니셔도, 가족·친구분도 괜찮습니다.</p>'
            '<p>참여하실 분은 <b>방사선종양학과 노광원 부장</b>에게 말씀해 주세요. 구글 계정 주소(gmail)를 1:1로 받아 설치 링크를 보내 드립니다.</p>'
            '<p>참여하지 않으셔도, 중간에 그만두셔도 진료에는 아무 영향이 없습니다. 평점·후기는 부탁드리지 않습니다.</p>'
            '</div></section>')


ICON = icon()
SHOT1 = shot('1-suggest')
SHOT3 = shot('3-search')


def page(idx: int, st) -> str:
    short, group, q, a, why = st
    rows = ''.join(
        f'<tr><td class="f">{food}</td><td class="w">{wa}</td><td class="c">{chip(la)}</td><td class="sep"></td>'
        f'<td class="w">{wb}</td><td class="c">{chip(lb)}</td></tr>'
        for food, (wa, la), (wb, lb) in SAME)
    return head(f'하루차림 소식지 {idx:02d} {short}') + f"""
<section class="hero"><div>
<p class="kick">치료 중에 이런 생각, 해 보셨지요</p>
<ul class="qs"><li>“입맛이 없는데, 뭘 먹어야 하나요?”</li><li>“입안이 헐었을 땐요?”</li><li>“오늘 저녁 반찬은 뭘로 하지?”</li></ul>
<h1>진료 시간에 다 여쭤보기 어려웠던 질문에, 근거를 붙여 답합니다</h1>
<p class="lead">암 종류와 치료 시기, 지금 불편한 증상, 드시는 약을 고르시면 음식마다 <b class="nw">권장 · 주의 · 피하세요</b>를 알려 드리고, 밥과 국, 반찬으로 <b>하루 세 끼 한 상</b>을 짜 드립니다.</p>
<p class="can"><b>고르실 수 있는 암</b> {CAN_HTML}. 그 밖의 암은 이름으로 찾아 고르실 수 있습니다.</p>
</div><div class="phone"><img src="{SHOT1}" alt="하루차림 추천 식단 화면"></div></section>
{maker()}
<section class="same"><h2 class="t">같은 음식, 다른 답<small>누가, 언제 드시느냐에 따라 달라집니다</small></h2>
<table>{rows}</table>
<p class="note">앱이 실제로 내놓는 판정입니다. 처음 고르신 정보에 따라 결과가 달라질 수 있습니다.</p></section>
<div class="bot">
<section class="story"><h2>이번 호의 질문<span>{group}</span></h2>
<p class="q">{q}</p><p class="a">{a}</p><p class="y">{why}</p></section>
{get_box()}
</div>
{tester()}
<p class="legal">{LEGAL}</p>
</main></body></html>"""


def page_general() -> str:
    sym = ''.join(f'<li><h3>{t}</h3><p>{d}</p></li>' for t, d in SYMPTOMS)
    more = ''.join(f'<li><h3>{t}</h3><p>{d}</p></li>' for t, d in MORE)
    return head('하루차림 소식지 — 몸 상태에 맞춘 한 상') + f"""
<section class="h2hero">
<p class="kick">어떤 암이든, 치료 중이든 마치신 뒤든</p>
<h1>오늘 몸 상태에 따라, 오늘의 상이 바뀝니다</h1>
<p class="lead">그날 불편한 증상을 고르시면 <b>피하실 것과 채우실 것</b>을 함께 짚어 드리고, 밥과 국, 반찬 한 상도 거기에 맞춰 다시 짭니다. 증상 안내는 <b>암의 종류와 관계없이</b> 붙고, 13가지 암은 그 암에 맞춘 판단이 더해집니다. 그 밖의 암은 이름으로 찾아 고르시면 됩니다.</p>
</section>
<ul class="sym">{sym}</ul>
<p class="phases"><b>치료 시기도 고르실 수 있습니다</b> · {PHASES}</p>
<section class="more"><div><h2 class="t">약과 영양제, 기록까지</h2><ul>{more}</ul></div>
<div class="phone"><img src="{SHOT3}" alt="하루차림 음식 판정 화면 — 자몽"></div></section>
{maker()}
<div class="bot2">
{get_box()}
{tester()}
</div>
<p class="legal">{LEGAL}</p>
</main></body></html>"""


for f in os.listdir(OUT):
    if f.startswith('하루차림-소식지-') and (f.endswith('.html') or f.endswith('.pdf')):
        os.remove(os.path.join(OUT, f))
for i, st in enumerate(STORIES, 1):
    name = f'하루차림-소식지-{i:02d}-{st[0]}.html'
    with open(os.path.join(OUT, name), 'w', encoding='utf8') as fp:
        fp.write(page(i, st))
    print(name)
name = '하루차림-소식지-공통-몸상태.html'
with open(os.path.join(OUT, name), 'w', encoding='utf8') as fp:
    fp.write(page_general())
print(name)
