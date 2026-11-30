/*
 * 스토어 스크린샷을 찍는다.
 * headless 크롬의 --window-size 는 폭 500 px 아래로 내려가지 않는다(그래서 430 으로 주면
 * 화면은 500 으로 짜이고 사진만 잘려 오른쪽이 날아갔다). CDP 의 기기 메트릭 재정의로 잡는다.
 */
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9333
/*
 * fileURLToPath 로 푼다. URL 의 pathname 을 그대로 쓰면 한글 폴더 이름이 %ED%81%B4… 로 남아,
 * 사진이 홈 폴더 아래의 엉뚱한 '%E1%84%8F…' 폴더에 찍혔다(2026-10-13 에 발견).
 */
const OUT = fileURLToPath(new URL('./raw/', import.meta.url))
const W = 430, H = 932, DSF = 3

const SHOTS = [
  ['1-suggest', 'shot=추천'],
  ['2-why', 'shot=추천&why=1'],
  ['3-search', 'shot=찾기&q=' + encodeURIComponent('자몽') + '&pick=' + encodeURIComponent('자몽')],
  ['4-supp', 'shot=영양제&to=' + encodeURIComponent('피하시는 편이 좋습니다')],
  ['5-diary', 'shot=기록'],
  ['6-guide', 'shot=가이드&sub=암종 가이드'],
  /* 발표 자료용(2026-10-23) — 며칠치 식단 · 장보기 목록 · 움직이는 사용법. ONLY=7-plan,8-shop 처럼 골라 찍을 수 있다 */
  ['7-plan', 'shot=추천&days=3'],
  ['8-shop', 'shot=추천&days=3&to=' + encodeURIComponent('3일 · 1인분 기준')],
  ['9-tour', 'shot=가이드&sub=사용법&tour=1&beat=6'],
  /*
   * 2026-11-30 스토어 스크린샷 2판 — 검색 결과에 앞의 석 장이 작게 뜨므로 화면을 크게(좁은 폭 360 으로 찍어 확대) 보인다.
   * 1~3 은 가입 없이 보는 예시(실제 엔진 결과), 4~6 은 로그인한 화면이다. 세 번째 칸은 기기 크기 [폭, 높이].
   */
  ['s1-pick', 'sample=normal', [360, 669]],
  ['s2-sore', 'sample=sore', [360, 669]],
  /* 이유 화면은 며칠 치(3일)를 누르기 전에 찍는다 — 고른 날수가 기기에 남아 다음 사진까지 3일 화면이 된다 */
  ['s5-why', 'shot=추천&why=1', [360, 669]],
  ['s3-shop', 'shot=추천&days=3&to=' + encodeURIComponent('3일 · 1인분 기준'), [360, 669]],
  ['s3b-shop', 'sample=shop&to=' + encodeURIComponent('가족이 장 보러 갈 때도'), [360, 669]],
  ['s4-search', 'shot=찾기&q=' + encodeURIComponent('자몽') + '&pick=' + encodeURIComponent('자몽'), [360, 669]],
  ['s6-guide', 'shot=가이드&sub=암종 가이드', [360, 669]],
  ['s7-diary', 'shot=기록', [360, 669]],
  ['s8-supp', 'shot=영양제&to=' + encodeURIComponent('피하시는 편이 좋습니다'), [360, 669]]
]
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null

mkdirSync(OUT, { recursive: true })
/* 서비스 워커가 지난번 index.html 을 붙들고 있으면 고쳐도 그대로 나온다. 프로필째 지운다 */
rmSync('/tmp/harucharim-shot-profile', { recursive: true, force: true })

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=/tmp/harucharim-shot-profile`,
  '--window-size=900,1000', 'about:blank'
], { stdio: 'ignore' })

async function waitChrome() {
  for (let i = 0; i < 80; i++) {
    try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); return } catch { await sleep(300) }
  }
  throw new Error('크롬이 뜨지 않음')
}

class Cdp {
  constructor(ws) { this.ws = ws; this.id = 0; this.waiting = new Map()
    ws.onmessage = (e) => { const m = JSON.parse(e.data); const r = this.waiting.get(m.id); if (r) { this.waiting.delete(m.id); r(m) } } }
  send(method, params = {}) {
    const id = ++this.id
    return new Promise((res) => { this.waiting.set(id, res); this.ws.send(JSON.stringify({ id, method, params })) })
  }
}

async function open(url) {
  /* 최신 크롬은 /json/new 를 PUT 으로만 받는다 */
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json()
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  await new Promise((r) => { ws.onopen = r })
  return { cdp: new Cdp(ws), id: t.id }
}

await waitChrome()
const ok = []
for (const [name, query, size] of SHOTS) {
  if (ONLY && !ONLY.includes(name)) continue
  const { cdp, id } = await open('about:blank')
  await cdp.send('Page.enable')
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: size?.[0] ?? W, height: size?.[1] ?? H, deviceScaleFactor: DSF, mobile: true
  })
  await cdp.send('Page.navigate', { url: `http://localhost:8791/?${query}` })

  let ready = false
  for (let i = 0; i < 60; i++) {
    await sleep(300)
    const r = await cdp.send('Runtime.evaluate', {
      expression: `document.documentElement.getAttribute('data-shot-ready')`, returnByValue: true
    })
    if (r.result?.result?.value === '1') { ready = true; break }
  }
  await sleep(600)

  const iw = await cdp.send('Runtime.evaluate', { expression: 'innerWidth', returnByValue: true })
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  writeFileSync(`${OUT}${name}.png`, Buffer.from(shot.result.data, 'base64'))
  ok.push(`${name}  innerWidth=${iw.result?.result?.value}  ready=${ready}`)
  await fetch(`http://127.0.0.1:${PORT}/json/close/${id}`, { method: 'PUT' })
}

console.log(ok.join('\n'))
chrome.kill()
