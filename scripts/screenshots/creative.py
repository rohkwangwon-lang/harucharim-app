# -*- coding: utf-8 -*-
"""
앱스토어 '헤더 및 검색 결과' 자산(2026-11-30, 애플이 새로 연 칸).

검색 결과 자산(3840 × 2560)은 검색 결과에서 스크린샷 석 장 대신 보이는 가로 그림이고,
헤더 자산(3840 × 1646)은 제품 페이지 맨 위 그림이다. 기기마다 가장자리가 잘릴 수 있어
글과 화면은 가운데 안전 구역 안에 둔다.

화면은 shoot.mjs 가 찍은 raw/s1-pick.png(가입 없이 보는 예시)·raw/s3-shop.png(장보기)를 쓴다.
실행: (cd scripts/screenshots && python3 creative.py)
"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os

F = '/System/Library/Fonts/AppleSDGothicNeo.ttc'
bold = lambda s: ImageFont.truetype(F, s, index=6)
med = lambda s: ImageFont.truetype(F, s, index=2)

BG_A = (240, 244, 232)
BG_B = (250, 249, 244)
INK = (47, 71, 40)
SUB = (88, 92, 78)
DOT = (98, 133, 72)
OUT = '../../docs/출시/스크린샷/앱스토어-2판'
ICON = '../../public/icon-512.png'

HEAD = ['드시고 싶은 음식부터,', '한 상으로 채워 드립니다']
POINTS = ['입안이 아픈 날엔 식단도 바꿔서', '며칠 치 식단과 장보기 목록까지', '음식마다 이유와 출처를 함께']


def bg(w, h):
    im = Image.new('RGB', (w, h), BG_B)
    d = ImageDraw.Draw(im)
    for x in range(w):
        k = x / w
        d.line([(x, 0), (x, h)], fill=tuple(round(a + (b - a) * k) for a, b in zip(BG_A, BG_B)))
    return im


def phone(path, height):
    shot = Image.open(path).convert('RGB')
    w = round(shot.width * height / shot.height)
    shot = shot.resize((w, height), Image.LANCZOS)
    r = round(w * 0.06)
    mask = Image.new('L', shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, height - 1], r, fill=255)
    pad = round(w * 0.08)
    sh = Image.new('RGBA', (w + pad * 2, height + pad * 2), (0, 0, 0, 0))
    sm = Image.new('L', sh.size, 0)
    ImageDraw.Draw(sm).rounded_rectangle([pad, pad, pad + w - 1, pad + height - 1], r, fill=60)
    sh.putalpha(sm.filter(ImageFilter.GaussianBlur(pad // 2)))
    return shot, mask, sh, pad


def paste_phone(canvas, path, x, y, height):
    shot, mask, sh, pad = phone(path, height)
    canvas.paste(sh, (x - pad, y - pad + pad // 3), sh)
    canvas.paste(shot, (x, y), mask)
    return shot.width


def text_block(canvas, x, y, scale):
    d = ImageDraw.Draw(canvas)
    icon = Image.open(ICON).convert('RGBA').resize((round(150 * scale), round(150 * scale)), Image.LANCZOS)
    canvas.paste(icon, (x, y), icon)
    d.text((x + round(190 * scale), y + round(22 * scale)), '하루차림', font=bold(round(104 * scale)), fill=INK)
    y += round(260 * scale)
    for ln in HEAD:
        d.text((x, y), ln, font=bold(round(150 * scale)), fill=INK)
        y += round(196 * scale)
    y += round(60 * scale)
    for p in POINTS:
        r = round(16 * scale)
        cy = y + round(52 * scale)
        d.ellipse([x + 4, cy - r, x + 4 + 2 * r, cy + r], fill=DOT)
        d.text((x + round(60 * scale), y), p, font=med(round(84 * scale)), fill=SUB)
        y += round(130 * scale)
    return y


def search_asset():
    W, H = 3840, 2560
    c = bg(W, H)
    text_block(c, 300, 560, 1.0)
    ph = 1700
    w1 = paste_phone(c, 'raw/s1-pick.png', 1820, (H - ph) // 2 - 30, ph)
    paste_phone(c, 'raw/s3-shop.png', 1820 + w1 + 80, (H - ph) // 2 + 30, ph)
    c.save(f'{OUT}/search-3840x2560.png', optimize=True)
    print('search-3840x2560.png')


def header_asset():
    W, H = 3840, 1646
    c = bg(W, H)
    text_block(c, 560, 230, 0.78)
    ph = 1400
    w1 = paste_phone(c, 'raw/s1-pick.png', 2140, (H - ph) // 2, ph)
    paste_phone(c, 'raw/s3-shop.png', 2140 + w1 + 70, (H - ph) // 2 + 40, ph)
    c.save(f'{OUT}/header-3840x1646.png', optimize=True)
    print('header-3840x1646.png')


os.makedirs(OUT, exist_ok=True)
search_asset()
header_asset()
