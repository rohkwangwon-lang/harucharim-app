# -*- coding: utf-8 -*-
"""
찍어 온 화면에 스토어용 문구를 얹는다.
문구는 위쪽 25 % 안에 두라는 것이 두 스토어 공통 권고라, 캡션 칸을 600 px 로 고정한다.
"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os

W, H = 1290, 2796
CAP_H = 600                      # 600/2796 = 21.5 %
BG_TOP = (243, 245, 239)         # 연한 연둣빛 미색
BG_BOT = (255, 255, 255)
INK = (47, 71, 40)               # 브랜드 짙은 초록
SUB = (108, 112, 98)
RULE = (198, 210, 190)

F = '/System/Library/Fonts/AppleSDGothicNeo.ttc'
bold = lambda s: ImageFont.truetype(F, s, index=6)
med = lambda s: ImageFont.truetype(F, s, index=2)

# 2026-11-30 2판 — 검색 결과에 앞의 석 장만 작게 보이므로 '먹고 싶은 것부터 → 아픈 날 → 장보기' 를 앞에 둔다(외부 평가 수용).
# (찍은 이름, 내보낼 이름, 문구, 덧말). 1판(1-suggest…6-guide)은 git 기록에 있다.
SHOTS = [
    ('s1-pick', '1-pick', '오늘 드시고 싶은 음식부터', '나머지는 치료 시기와 몸 상태에 맞춰 채워 한 상으로'),
    ('s2-sore', '2-sore', '입안이 아픈 날, 식단도 달라집니다', '증상을 고르면 담으신 음식까지 다시 따져 봅니다'),
    ('s3-shop', '3-shop', '가족이 장 보러 갈 때도', '며칠 치 식단과 장보기 목록을 한 번에'),
    ('s4-search', '4-search', '이거 먹어도 되나요?', '음식마다 권장·주의·피하세요와 그 이유'),
    ('s5-why', '5-why', '왜 권하는지, 어디서 나온 말인지', '항목마다 근거 등급과 원문 출처가 붙습니다'),
    ('s6-guide', '6-guide', '참고 문헌 174종, 전부 원문 대조', '근거가 없는 것은 "아직 모릅니다"라고 적었습니다'),
    ('s7-diary', '7-diary', '일주일 치를 모아 보면 보입니다', '모자란 것과 넘치는 것을 짚어 드립니다'),
    ('s8-supp', '8-supp', '이건 근거가 있고, 이건 없습니다', '드시는 약과의 상호작용까지 함께 봅니다'),
]


def wrap(draw, text, font, maxw):
    """한글은 어절 단위로 접는다"""
    words, lines, cur = text.split(' '), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=font) <= maxw:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def rounded_shadow(img, radius, blur, offset, spread):
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius, fill=255)
    sh = Image.new('RGBA', (img.width + spread * 2, img.height + spread * 2), (0, 0, 0, 0))
    sm = Image.new('L', sh.size, 0)
    ImageDraw.Draw(sm).rounded_rectangle(
        [spread, spread, spread + img.width - 1, spread + img.height - 1], radius, fill=70)
    sh.putalpha(sm.filter(ImageFilter.GaussianBlur(blur)))
    return m, sh


os.makedirs('store', exist_ok=True)
for name, out, head, sub in SHOTS:
    canvas = Image.new('RGB', (W, H), BG_BOT)
    d = ImageDraw.Draw(canvas)
    for y in range(H):
        k = min(1.0, y / (CAP_H * 1.6))
        d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * k) for a, b in zip(BG_TOP, BG_BOT)))

    # 문구
    size = 88
    while size > 54:
        f = bold(size)
        lines = wrap(d, head, f, W - 200)
        if len(lines) <= 2:
            break
        size -= 4
    f = bold(size)
    lines = wrap(d, head, f, W - 200)
    lh = int(size * 1.32)
    y = 150 if len(lines) == 1 else 118
    for ln in lines:
        d.text((100, y), ln, font=f, fill=INK)
        y += lh
    y += 18
    d.line([(104, y), (104 + 92, y)], fill=RULE, width=6)
    y += 40
    fs = med(42)
    for ln in wrap(d, sub, fs, W - 200):
        d.text((100, y), ln, font=fs, fill=SUB)
        y += int(42 * 1.45)

    # 화면
    shot = Image.open(f'raw/{name}.png').convert('RGB')
    avail_h = H - CAP_H - 96
    sw = round(shot.width * avail_h / shot.height)
    shot = shot.resize((sw, avail_h), Image.LANCZOS)
    mask, shadow = rounded_shadow(shot, 46, 34, 0, 40)
    x = (W - sw) // 2
    canvas.paste(shadow, (x - 40, CAP_H - 40 + 14), shadow)
    canvas.paste(shot, (x, CAP_H), mask)
    canvas.save(f'store/{out}.png')
    print('store/%s.png' % out)
