"""
환자 소식지(매주) 끼움 1쪽 — 하루차림 안내 (2026-12-17 선생님 요청).

한 쪽은 늘 같고, 아래 '이번 호의 질문' 칸만 호마다 바뀐다(11가지). 매주 받는 분이 같은 쪽을 되풀이해 보지 않게.
 - 질문 칸 문장·숫자는 앱 문장과 같다(docs/홍보/잘못-알려진-이야기.html 과 src/data 대조, 2026-12-17 grep 확인).
 - '같은 음식, 다른 답' 세 줄은 2026-12-17 엔진으로 다시 판정해 확인했다(광어회·새우젓·청국장).
 - 고르실 수 있는 암: 1.0.2(App Store 2026-12-05 출시)부터 13가지 + 그 밖의 암.

환자용 자료의 말 규칙(docs/홍보/게시물-문구.md 0절, build-launch.py 와 같음):
 - '무료'·'판매 없음'·'전문의가 만든' 쓰지 않음 · 효능('재발을 막는'·'면역력'·'치료 효과') 내세우지 않음
 - 별점·리뷰 부탁 안 함 · App Store 만 싣고 안드로이드는 '출시 예정' · 웹 주소 싣지 않음 · 바코드 말하지 않음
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
     '줄이실 것은 김·미역·다시마 같은 해조류입니다. 소금·간장·된장에서 오는 요오드는 하루 2.4 µg로 매우 적고, '
     '미국갑상선학회는 소금까지 끊으면 혈액 속 나트륨이 떨어질 수 있다고 경고합니다. 치료가 끝나면 해조류도 다시 드셔도 됩니다.'),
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

# 앱과 같은 쌀·잎·간장 빛깔. 흑백 복사에서도 읽히도록 판정은 글자와 기호(✓ ! ✕)로도 나눈다.
CSS = """
:root{--rice:#faf9f4;--ink:#24221d;--soft:#57534a;--line:#dcd8cb;--leaf:#2f4526;--leaf2:#5b7d42;--wash:#edf1e4;
--soy:#7e4a1f;--soywash:#f5e8d6;--paper:#fff;
--ok:#2f4526;--okbg:#e3ebd6;--cau:#6e4a10;--caubg:#f7e9c6;--no:#7b3428;--nobg:#f6dfd8}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#d6d2c6;color:var(--ink);font-family:'Noto Sans KR',system-ui,sans-serif;line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}
@page{size:A4;margin:0}
.sheet{width:210mm;height:297mm;margin:10mm auto;background:var(--rice);overflow:hidden;padding:11mm 14mm 8mm;display:flex;flex-direction:column}
@media print{body{background:none}.sheet{margin:0}}
@media screen and (max-width:800px){body{background:var(--rice)}.sheet{margin:0}}
.serif{font-family:'Gowun Batang',serif}

.mast{display:flex;align-items:center;gap:3.2mm;padding-bottom:3mm;border-bottom:.5mm solid var(--leaf)}
.mast img{width:11mm;height:11mm;border-radius:2.6mm}
.mast b{font-family:'Gowun Batang',serif;font-size:17pt;color:var(--leaf);line-height:1}
.mast span{font-size:9.5pt;color:var(--soft)}
.mast .r{margin-left:auto;font-size:9.5pt;color:var(--leaf);font-weight:700;letter-spacing:.04em}

.hero{display:grid;grid-template-columns:1fr 48mm;gap:7mm;margin-top:5.5mm;align-items:stretch}
.kick{margin:0 0 2.5mm;font-size:10.5pt;color:var(--soy);font-weight:700;letter-spacing:.03em}
.qs{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:1.2mm}
.qs li{font-family:'Gowun Batang',serif;color:var(--ink);line-height:1.25;font-size:15.5pt}
.qs li:nth-child(2){padding-left:8mm}.qs li:nth-child(3){padding-left:16mm}
h1{font-family:'Gowun Batang',serif;font-size:21pt;line-height:1.28;color:var(--leaf);margin:4.5mm 0 2.5mm;letter-spacing:-.01em;text-wrap:balance}
.lead{margin:0;font-size:11.5pt;line-height:1.6}
.lead b{font-weight:700;color:var(--leaf)}
.can{margin:3mm 0 0;padding:2.2mm 3.2mm;background:var(--wash);border-radius:2mm;font-size:9.8pt;line-height:1.55;color:var(--ink)}
.can b{color:var(--leaf)}
.phone{border-radius:6mm;overflow:hidden;border:1.8mm solid #2a2925;background:#fff;min-height:0;position:relative}
.phone img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.nw{white-space:nowrap}

.does{list-style:none;padding:0;margin:5.5mm 0 0;display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}
.does li{border-top:.6mm solid var(--leaf2);padding-top:2.4mm}
.does h3{margin:0 0 .8mm;font-size:11.5pt;line-height:1.35;color:var(--ink)}
.does p{margin:0;font-size:9.5pt;color:var(--soft);line-height:1.5}

.same{margin-top:5mm}
.same h2,.story h2{margin:0 0 1.6mm;font-family:'Gowun Batang',serif;font-size:14pt;color:var(--leaf);line-height:1.25}
.same h2 small{font-family:'Noto Sans KR',sans-serif;font-size:9.5pt;color:var(--soft);font-weight:400;margin-left:2mm}
.same table{width:100%;border-collapse:collapse;font-size:10.5pt}
.same td{padding:1.1mm 0;border-bottom:.25mm solid var(--line);vertical-align:middle}
.same tr:first-child td{border-top:.25mm solid var(--line)}
.same td.f{width:23mm;font-weight:700;font-size:11.5pt}
.same td.w{color:var(--soft);text-align:right;padding-right:2.5mm}
.same td.c{width:25mm}
.same td.sep{width:5mm}
.chip{display:inline-flex;align-items:center;gap:1.3mm;padding:.6mm 2.6mm .7mm 2mm;border-radius:10mm;font-weight:700;font-size:10pt;white-space:nowrap}
.chip i{font-style:normal;display:inline-grid;place-items:center;width:4.2mm;height:4.2mm;border-radius:50%;font-size:7.5pt;color:#fff}
.prefer{background:var(--okbg);color:var(--ok)}.prefer i{background:var(--ok)}
.caution{background:var(--caubg);color:var(--cau)}.caution i{background:var(--cau)}
.avoid{background:var(--nobg);color:var(--no)}.avoid i{background:var(--no)}
.same .note{margin:1.2mm 0 0;font-size:8.8pt;color:var(--soft)}

.bot{display:grid;grid-template-columns:1.15fr 1fr;gap:5mm;margin-top:auto;padding-top:4mm}
.story{background:var(--soywash);border-radius:3mm;padding:3.6mm 4.6mm 3.8mm;display:flex;flex-direction:column}
.story h2{color:var(--soy);display:flex;align-items:baseline;gap:2mm}
.story h2 span{font-family:'Noto Sans KR',sans-serif;font-size:8.8pt;font-weight:700;color:var(--soy);border:.3mm solid var(--soy);border-radius:10mm;padding:.2mm 2.2mm;margin-left:auto;white-space:nowrap}
.story .q{margin:0 0 1.2mm;font-family:'Gowun Batang',serif;font-size:12pt;line-height:1.4}
.story .a{margin:0 0 1.2mm;font-size:11.5pt;font-weight:700;color:var(--ink);line-height:1.45}
.story .y{margin:0;font-size:9.4pt;line-height:1.55;color:var(--soft)}

.get{background:var(--paper);border:.3mm solid var(--line);border-radius:3mm;padding:3.6mm 4.2mm;display:grid;grid-template-columns:28mm 1fr;gap:2.6mm 3.6mm;align-content:start}
.get .qr{display:block;width:28mm;height:28mm}
.get h2{grid-column:1/-1;margin:0;font-family:'Gowun Batang',serif;font-size:13.5pt;color:var(--leaf);line-height:1.25}
.get ol{margin:0;padding:0 0 0 4.2mm;font-size:9.2pt;line-height:1.45;display:flex;flex-direction:column;gap:.9mm}
.get ol li::marker{color:var(--leaf);font-weight:700}
.get .and{grid-column:1/-1;margin:0;font-size:8.6pt;color:var(--soft);line-height:1.5;border-top:.25mm solid var(--line);padding-top:2mm}
.get .and b{color:var(--ink)}
.legal{margin:3mm 0 0;font-size:7.8pt;color:var(--soft);text-align:center;line-height:1.5}
"""


def chip(level: str) -> str:
    sym, name = LV[level]
    return f'<span class="chip {level}"><i>{sym}</i>{name}</span>'


def page(idx: int, st) -> str:
    short, group, q, a, why = st
    ICON = icon()
    rows = ''.join(
        f'<tr><td class="f">{food}</td><td class="w">{wa}</td><td class="c">{chip(la)}</td><td class="sep"></td>'
        f'<td class="w">{wb}</td><td class="c">{chip(lb)}</td></tr>'
        for food, (wa, la), (wb, lb) in SAME)
    return f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>하루차림 소식지 {idx:02d} {short}</title>{FONT}<style>{CSS}</style></head><body><main class="sheet">

<header class="mast"><img src="{ICON}" alt=""><b>하루차림</b><span>암 치료 중 식사 안내 앱</span><span class="r">App Store</span></header>

<section class="hero"><div>
<p class="kick">치료 중에 이런 생각, 해 보셨지요</p>
<ul class="qs"><li>“입맛이 없는데, 뭘 먹어야 하나요?”</li><li>“입안이 헐었을 땐요?”</li><li>“오늘 저녁 반찬은 뭘로 하지?”</li></ul>
<h1>진료 시간에 다 여쭤보기 어려웠던 질문에, 근거를 붙여 답합니다</h1>
<p class="lead">암 종류와 치료 시기, 지금 불편한 증상, 드시는 약을 고르시면 음식마다 <b class="nw">권장 · 주의 · 피하세요</b>를 알려 드리고, 밥과 국, 반찬으로 <b>하루 세 끼 한 상</b>을 짜 드립니다.</p>
<p class="can"><b>고르실 수 있는 암</b> {CAN_HTML}. 여기에 없는 암은 ‘그 밖의 암’에서 이름으로 찾으실 수 있습니다(산정특례로 등록되는 암).</p>
</div><div class="phone"><img src="{shot('1-suggest')}" alt="하루차림 추천 식단 화면"></div></section>

<ul class="does">
<li><h3>내 상황에 맞춘 하루 세 끼</h3><p>입맛이 없을 때, 입안이 헐었을 때, 삼키기 힘들 때처럼 그날 몸 상태에 맞춰 상을 바꿉니다. 며칠치 식단과 장보기 목록도 만들 수 있습니다.</p></li>
<li><h3>왜 그런지, 어디서 나온 말인지</h3><p>음식마다 그 판정의 이유와 출처를 함께 적었습니다. 근거가 없는 것은 “아직 모릅니다”라고 적었습니다.</p></li>
<li><h3>기록은 휴대폰 안에</h3><p>적어 두신 체중과 식단은 휴대폰 안에만 저장됩니다. 글자 크기도 키워 보실 수 있습니다.</p></li>
</ul>

<section class="same"><h2>같은 음식, 다른 답<small>누가, 언제 드시느냐에 따라 달라집니다</small></h2>
<table>{rows}</table>
<p class="note">앱이 실제로 내놓는 판정입니다. 처음 고르신 정보에 따라 결과가 달라질 수 있습니다.</p></section>

<div class="bot">
<section class="story"><h2>이번 호의 질문<span>{group}</span></h2>
<p class="q">{q}</p><p class="a">{a}</p><p class="y">{why}</p></section>
<section class="get"><h2>휴대폰 카메라로 비춰 보세요</h2>{qr_svg(GET)}
<ol><li>App Store에서 ‘하루차림’을 받습니다.</li><li>가입 전에 ‘가입 없이 한 끼 예시’로 먼저 둘러보셔도 됩니다.</li><li>암 종류와 치료 시기를 고르시면 오늘의 상이 나옵니다.</li></ol>
<p class="and"><b>안드로이드 앱은 출시 예정입니다.</b> 휴대폰이 낯서시면 가족분께 이 쪽을 보여 주세요.</p></section>
</div>
<p class="legal">{LEGAL}</p>
</main></body></html>"""


for f in os.listdir(OUT):
    if f.startswith('하루차림-소식지-') and f.endswith('.html'):
        os.remove(os.path.join(OUT, f))
for i, st in enumerate(STORIES, 1):
    name = f'하루차림-소식지-{i:02d}-{st[0]}.html'
    with open(os.path.join(OUT, name), 'w', encoding='utf8') as fp:
        fp.write(page(i, st))
    print(name)
