"""
환자 소식지(매주) 끼움 쪽 — 하루차림 안내 (2026-12-17 선생님 요청).

두 가지: ① 호마다 '이번 호의 질문'이 바뀌는 쪽 11판 ② 암종과 관계없는 공통 쪽(몸 상태) 1판.
2판(12/17 같은 날): "글자가 너무 작고 많음 — 눈에 확 들어오게" → 글은 1/3로, 글자는 본문 14pt 이상.
3판(12/17): 대상은 치료 중 + 치료를 마친 분 모두. 제목은 선생님이 고른 '진료실에서 물어보지 못했던'.
한 쪽에 큰 덩어리 셋만: 큰 제목 · 큰 질문과 답(또는 증상 여섯 칸) · 큰 QR.

 - 질문 칸 문장은 앱 문장(docs/홍보/잘못-알려진-이야기.html · src/data)을 줄인 것. 숫자를 지울 때 뜻이 바뀌지 않게 했다.
 - '같은 음식, 다른 답'은 호마다 다른 음식 11가지. check-newsletter-foods.ts 로 엔진 판정을 다시 확인한다(12/22 22개 모두 일치).
 - 증상 여섯 칸은 src/data/conditionRules.ts 규칙 제목을 줄인 것.

환자용 자료의 말 규칙(docs/홍보/게시물-문구.md 0절, build-launch.py 와 같음):
 - '무료'·'판매 없음' 쓰지 않음 · 효능('재발을 막는'·'면역력'·'치료 효과') 내세우지 않음
 - 만든 사람: 원내 소식지라 선생님 요청(12/17)으로 '포항 세명기독병원 방사선종양학과 노광원 부장이 직접 만들었습니다'를 싣는다
   (다른 환자용 홍보물의 '전문의가 만든' 금지는 그대로)
 - 안드로이드: 비공개 테스트 모집 칸. 구글 계정 주소는 1:1로만, '진료에 아무 영향 없음'을 빼지 않는다. 평점·후기는 부탁하지 않는다
 - 별점·리뷰 부탁 안 함 · QR 은 App Store(/get) 하나 · 웹 주소 싣지 않음 · 바코드 말하지 않음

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
LEGAL = '이 앱은 의료기기가 아니며 진료를 대신하지 않습니다. 치료에 관한 결정은 담당 의료진과 상의하세요.'

# 이번 호의 질문 — (파일 이름, 질문, 답, 한마디)
STORIES = [
    ('콩', '유방암이면<br>두부·된장을 끊어야 하나요?', '끊지 않으셔도 됩니다.',
     '유방암 환자 9,514명 연구에서 콩을 드신 분들의 재발이 더 낮았습니다. 농축 보충제는 따로 봅니다.'),
    ('생채소', '항암 중에는<br>생채소·생과일을 먹으면 안 되나요?', '잘 씻어 드시면 됩니다.',
     '새싹채소만은 익혀 드세요. 담당 의료진이 따로 정해 준 기준이 있으면 그것을 따르세요.'),
    ('고기', '암 환자는<br>고기를 줄여야 하나요?', '단백질은 넉넉히 드셔야 합니다.',
     '줄이실 것은 햄·소시지 같은 가공육입니다.'),
    ('홍삼', '유방암인데<br>홍삼, 괜찮을까요?', '피할 이유도, 일부러 챙길 이유도 없습니다.',
     '와파린 같은 약을 드신다면 따로 확인하세요.'),
    ('저요오드식', '방사성요오드 치료 전에는<br>소금도 끊어야 하나요?', '소금은 끊지 않으셔도 됩니다.',
     '줄이실 것은 김·미역·다시마 같은 해조류입니다. 치료가 끝나면 다시 드셔도 됩니다.'),
    ('항산화제', '항산화 영양제는<br>많이 먹을수록 좋은가요?', '치료 중 고용량은 권하지 않습니다.',
     '음식으로 드시는 채소·과일과는 다른 이야기입니다.'),
    ('자몽', '자몽은 약 먹는 시간만<br>피하면 되나요?', '시간을 띄워도 해결되지 않습니다.',
     '드시는 약에 따라 다르니, 앱에 약 이름을 넣어 확인해 보세요.'),
    ('비타민D', '비타민 D는<br>많이 먹을수록 좋은가요?', '모자랄 때 채우는 것입니다.',
     '하루 상한은 100 µg(4,000 IU)입니다.'),
    ('곶감', '위 수술 뒤에<br>곶감 정도는 괜찮겠지요?', '감·곶감은 조심하세요.',
     '감의 탄닌이 위에서 덩어리(위석)가 될 수 있습니다.'),
    ('B12', '위를 다 떼었는데<br>종합비타민이면 충분할까요?', '비타민 B12는 평생 따로 챙기셔야 합니다.',
     '방법과 용량은 담당 의료진과 정하세요.'),
    ('칡즙', '칡즙·로열젤리,<br>괜찮을까요?', '호르몬 양성 유방암이라면 ‘주의’입니다.',
     '해롭다는 근거가 있어서가 아니라, 근거가 없어서입니다.'),
]

# 같은 음식, 다른 답 — 호마다 다른 음식(12/22: 11호가 모두 광어회로 겹치던 것 고침).
# STORIES 와 같은 차례. 판정은 scripts/promo/check-newsletter-foods.ts 가 엔진으로 다시 확인한다
# ('그 밖의 암'·치료를 마친 뒤를 바탕으로, 특정 암에만 붙는 판정이 섞이지 않게). 음식 id 는 그 검사용.
SAME = [
    ('청국장', 'cheonggukjang', ('와파린을 드실 때', 'caution'), ('드시는 약이 없을 때', 'prefer')),
    ('광어회', 'flounder', ('항암 중 호중구가 낮을 때', 'avoid'), ('치료를 마친 뒤', 'prefer')),
    ('땅콩', 'peanut', ('삼키기 힘들 때', 'avoid'), ('입맛이 없을 때', 'prefer')),
    ('시금치나물', 'sigeumchi-namul', ('와파린을 드실 때', 'caution'), ('입안이 헐었을 때', 'prefer')),
    ('김', 'gim', ('갑상선암 저요오드식 기간', 'avoid'), ('저요오드식이 끝난 뒤', 'prefer')),
    ('토마토', 'tomato', ('입안이 헐었을 때', 'avoid'), ('불편한 증상이 없을 때', 'prefer')),
    ('데친 브로콜리', 'broccoli-steamed', ('설사할 때', 'avoid'), ('불편한 증상이 없을 때', 'prefer')),
    ('바나나', 'banana', ('콩팥 기능이 떨어졌을 때', 'caution'), ('설사할 때', 'prefer')),
    ('호두', 'walnut', ('입안이 헐었을 때', 'avoid'), ('입맛이 없을 때', 'prefer')),
    ('찐 감자', 'potato-steamed', ('콩팥 기능이 떨어졌을 때', 'caution'), ('입안이 헐었을 때', 'prefer')),
    ('초밥', 'sushi-set', ('혈액암, 조혈모세포 이식 뒤', 'avoid'), ('불편한 증상이 없을 때', 'caution')),
]
assert len(SAME) == len(STORIES)
LV = {'prefer': ('✓', '권장'), 'caution': ('!', '주의'), 'avoid': ('✕', '피하세요')}

# 증상 여섯 칸 — conditionRules.ts 제목을 줄인 것
SYMPTOMS = [
    ('입맛이 없을 때', '양보다, 한 입을 든든하게'),
    ('입안이 헐었을 때', '맵고 시고 짠 것 빼고, 부드럽게'),
    ('메스꺼울 때', '기름지고 냄새 강한 것은 줄이고'),
    ('설사할 때', '수분 채우고, 기름기·카페인 줄이고'),
    ('변비일 때', '섬유와 수분을 함께'),
    ('삼키기 힘들 때', '삼키기 쉬운 형태로'),
]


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


def icon(size=200) -> str:
    im = Image.open(os.path.join(ROOT, 'public/icon-512.png')).convert('RGBA').resize((size, size), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


FONT = ('<link rel="preconnect" href="https://fonts.googleapis.com">'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700'
        '&family=Noto+Sans+KR:wght@400;500;700;900&display=swap">')

# 앱과 같은 쌀·잎·간장 빛깔. 흑백 복사에서도 읽히도록 판정은 글자와 기호(✓ ✕)로도 나눈다.
CSS = """
:root{--rice:#faf9f4;--ink:#1f1d19;--soft:#4f4b42;--line:#d8d4c6;--leaf:#2f4526;--leaf2:#5b7d42;--wash:#e9efdf;
--soy:#7e4a1f;--soywash:#f6e7d3;--paper:#fff;--ok:#2f4526;--okbg:#dfe9d0;--no:#7b3428;--nobg:#f5dcd4;--cau:#6e4a10;--caubg:#f7e6bd}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#d6d2c6;color:var(--ink);font-family:'Noto Sans KR',system-ui,sans-serif;line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}
@page{size:A4;margin:0}
.sheet{width:210mm;height:297mm;margin:10mm auto;background:var(--rice);overflow:hidden;padding:11mm 14mm 8mm;display:flex;flex-direction:column}
@media print{body{background:none}.sheet{margin:0}}
@media screen and (max-width:800px){body{background:var(--rice)}.sheet{margin:0}}

.mast{display:flex;align-items:center;gap:3.6mm}
.mast img{width:14mm;height:14mm;border-radius:3.3mm}
.mast b{font-family:'Gowun Batang',serif;font-size:25pt;color:var(--leaf);line-height:1}
.mast span{font-size:13pt;color:var(--soft);margin-top:1.4mm}

h1{font-family:'Gowun Batang',serif;font-weight:700;font-size:30pt;line-height:1.22;color:var(--ink);margin:6mm 0 3mm;letter-spacing:-.015em}
h1 em{font-style:normal;color:var(--leaf)}
.sub{margin:0;font-size:15pt;line-height:1.5;color:var(--soft)}
.sub b{color:var(--leaf)}

/* 이번 호의 질문 — 쪽의 한가운데 */
.story{margin-top:5.6mm;background:var(--soywash);border-radius:4mm;padding:5.4mm 8mm 5.6mm}
.story .lab{display:inline-block;font-size:12.5pt;font-weight:700;color:#fff;background:var(--soy);border-radius:10mm;padding:.8mm 4mm;margin-bottom:3.4mm}
.story .q{margin:0 0 4mm;font-family:'Gowun Batang',serif;font-size:22.5pt;line-height:1.35;color:var(--ink)}
.story .a{margin:0 0 2.6mm;font-size:26pt;font-weight:900;line-height:1.3;color:var(--soy);display:flex;gap:3mm;align-items:baseline}
.story .a::before{content:'→';font-weight:700}
.story .y{margin:0;font-size:15pt;line-height:1.55;color:var(--ink)}

/* 같은 음식, 다른 답 — 한 줄만 크게 */
.same{margin-top:4.6mm}
.same h2{margin:0 0 2.6mm;font-size:15pt;font-weight:700;color:var(--soft)}
.same .row{display:grid;grid-template-columns:auto 1fr 1fr;gap:4mm;align-items:center}
.same .food{font-family:'Gowun Batang',serif;font-weight:700;font-size:23pt;color:var(--ink);padding-right:2mm}
.same .c{display:flex;flex-direction:column;gap:1.4mm;align-items:flex-start;border-left:.5mm solid var(--line);padding-left:4mm}
.same .c span{font-size:13pt;color:var(--soft)}
.chip{display:inline-flex;align-items:center;gap:2mm;padding:1mm 4.4mm 1.2mm 2.6mm;border-radius:10mm;font-weight:900;font-size:17pt;white-space:nowrap}
.chip i{font-style:normal;display:inline-grid;place-items:center;width:6.4mm;height:6.4mm;border-radius:50%;font-size:11pt;color:#fff}
.prefer{background:var(--okbg);color:var(--ok)}.prefer i{background:var(--ok)}
.avoid{background:var(--nobg);color:var(--no)}.avoid i{background:var(--no)}
.caution{background:var(--caubg);color:var(--cau)}.caution i{background:var(--cau)}

/* 받는 곳 — 큰 QR */
.get{margin-top:auto;display:grid;grid-template-columns:40mm 1fr;gap:7mm;align-items:center;background:var(--leaf);color:#fff;border-radius:4mm;padding:5mm 7mm}
.get .qrw{background:#fff;padding:2.4mm;border-radius:2mm}
.get .qr{display:block;width:100%;height:auto}
.get h2{margin:0 0 2mm;font-family:'Gowun Batang',serif;font-size:22pt;line-height:1.25}
.get p{margin:0;font-size:15pt;line-height:1.5}
.get p b{font-weight:900}
.get small{display:block;margin-top:2mm;font-size:12pt;opacity:.9}

.maker{margin:4.4mm 0 0;font-size:14pt;line-height:1.45;text-align:center}
.maker b{color:var(--leaf)}
.tester{margin-top:3.4mm;border:.5mm dashed var(--leaf2);border-radius:3mm;padding:3mm 5mm;display:grid;grid-template-columns:auto 1fr;gap:5mm;align-items:center}
.tester .h{font-size:14pt;font-weight:900;color:var(--leaf);line-height:1.3}
.tester p{margin:0;font-size:12pt;line-height:1.5}
.tester p b{color:var(--leaf)}
.legal{margin:3mm 0 0;font-size:9.5pt;color:var(--soft);text-align:center}

/* 공통 쪽 — 증상 여섯 칸 */
.sym{list-style:none;padding:0;margin:5.4mm 0 0;display:grid;grid-template-columns:1fr 1fr;gap:3.4mm}
.sym li{background:var(--paper);border:.4mm solid var(--line);border-radius:3.4mm;padding:3.2mm 5mm 3.6mm}
.sym h3{margin:0 0 1.4mm;font-family:'Gowun Batang',serif;font-size:20pt;line-height:1.2;color:var(--soy)}
.sym p{margin:0;font-size:15pt;line-height:1.4;font-weight:500}
.also{margin:4mm 0 0;background:var(--wash);border-radius:3.4mm;padding:4mm 5.4mm;font-size:15pt;line-height:1.5}
.also b{color:var(--leaf)}
"""

ICON = icon()


def chip(level: str) -> str:
    sym, name = LV[level]
    return f'<span class="chip {level}"><i>{sym}</i>{name}</span>'


def head(title: str) -> str:
    return (f'<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{title}</title>{FONT}<style>{CSS}</style></head><body><main class="sheet">\n'
            f'<header class="mast"><img src="{ICON}" alt=""><b>하루차림</b><span>암 환자 식사·영양 안내 앱</span></header>\n')


def foot() -> str:
    return (f'<section class="get"><div class="qrw">{qr_svg(GET)}</div><div>'
            '<h2>아이폰 카메라로 비춰 보세요</h2>'
            '<p><b>App Store</b>에서 <b>‘하루차림’</b>을 찾으셔도 됩니다.</p>'
            '<small>휴대폰이 낯서시면 가족분께 이 쪽을 보여 주세요.</small></div></section>\n'
            '<p class="maker">포항 세명기독병원 방사선종양학과 <b>노광원 부장</b>이 직접 만들었습니다.</p>\n'
            '<section class="tester"><div class="h">안드로이드<br>쓰시나요?</div>'
            '<p>정식 출시 전 <b>비공개 테스트</b>에 14일 동안 함께해 주실 분을 찾습니다. '
            '<b>노광원 부장에게 말씀</b>해 주세요. 참여하지 않으셔도 진료에는 아무 영향이 없습니다.</p></section>\n'
            f'<p class="legal">{LEGAL}</p>\n</main></body></html>')


def page(idx: int, st) -> str:
    short, q, a, why = st
    food, _, (wa, la), (wb, lb) = SAME[idx - 1]
    return head(f'하루차림 소식지 {idx:02d} {short}') + f"""
<h1>진료실에서 물어보지 못했던<br><em>“뭘 먹어야 하나요?”</em></h1>
<p class="sub"><b>치료 중에도, 치료를 마친 뒤에도.</b> 내 암과 몸 상태에 맞춘<br>하루 세 끼를 이유·근거와 함께 알려 드립니다.</p>
<section class="story"><span class="lab">이번 호의 질문</span>
<p class="q">“{q}”</p><p class="a">{a}</p><p class="y">{why}</p></section>
<section class="same"><h2>같은 음식도, 때에 따라 답이 다릅니다</h2>
<div class="row"><div class="food">{food}</div>
<div class="c"><span>{wa}</span>{chip(la)}</div><div class="c"><span>{wb}</span>{chip(lb)}</div></div></section>
""" + foot()


def page_general() -> str:
    sym = ''.join(f'<li><h3>{t}</h3><p>{d}</p></li>' for t, d in SYMPTOMS)
    return head('하루차림 소식지 — 몸 상태에 맞춘 한 상') + f"""
<h1>진료실에서 물어보지 못했던<br><em>“이럴 땐 뭘 먹어야 하나요?”</em></h1>
<p class="sub"><b>치료 중에도, 치료를 마친 뒤에도.</b> 어떤 암이든<br>오늘 불편한 증상에 맞춰 <b>밥·국·반찬 한 상</b>을 차려 드립니다.</p>
<ul class="sym">{sym}</ul>
<p class="also"><b>드시는 약·영양제도 함께 살핍니다.</b><br>와파린과 청국장, 약과 자몽처럼 부딪히는 음식을 알려 드립니다.</p>
""" + foot()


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
