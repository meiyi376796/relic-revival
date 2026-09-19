// E2E 冒烟：9 公开页 ×（桌面 1440 + 移动 375/360）检查横向溢出与控制台/请求报错。
// 用法：node scripts/e2e-check.mjs [chromium|firefox|webkit]，默认 chromium。
import { join } from 'node:path'
import { homedir } from 'node:os'

// 浏览器装到数据目录而非系统缓存目录，防缓存清理工具回收；须在加载 playwright 前设置
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(homedir(), '.local', 'share', 'ms-playwright')
const { chromium, firefox, webkit } = await import('playwright')

const BASE = process.env.RR_PREVIEW_URL ?? 'http://localhost:4173'
const PAGES = [
  ['home', '/'],
  ['heritage', '/heritage'],
  ['heritage-detail', '/heritage/00000000-0000-4001-8000-000000000001'],
  ['artifacts', '/artifact'],
  ['artifact-detail', '/artifact/00000000-0000-4002-8000-000000000001'],
  ['search', '/search'],
  ['feedback', '/feedback'],
  ['about', '/about'],
  ['notfound', '/no-such-page'],
]
const MOBILE_WIDTHS = [375, 360]

async function checkPage(page, url, width, height) {
  const issues = []
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(`console.error: ${m.text().slice(0, 200)}`)
  })
  page.on('pageerror', (e) => issues.push(`pageerror: ${String(e).slice(0, 200)}`))
  const gen = ++checkPage.gen
  page.on('request', (r) => checkPage.reqGen.set(r, gen))
  page.on('requestfinished', (r) => checkPage.done.add(r.url()))
  page.on('requestfailed', (r) => {
    if (checkPage.reqGen.get(r) !== gen) return
    if (checkPage.done.has(r.url())) return
    const u = r.url()
    if (!u.includes('favicon')) issues.push(`requestfailed: ${u.slice(0, 120)} ${r.failure()?.errorText}`)
  })
  await page.setViewportSize({ width, height })
  const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })
  if (!resp || resp.status() >= 400) issues.push(`http status: ${resp && resp.status()}`)
  await page.waitForTimeout(600)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  if (overflow > 0) issues.push(`横向溢出 ${overflow}px @${width}`)
  page.removeAllListeners('console')
  page.removeAllListeners('pageerror')
  page.removeAllListeners('request')
  page.removeAllListeners('requestfinished')
  page.removeAllListeners('requestfailed')
  return issues
}
checkPage.gen = 0
checkPage.reqGen = new WeakMap()
checkPage.done = new Set()

async function run() {
  const engine = { chromium, firefox, webkit }[process.argv[2] ?? 'chromium']
  const browser = await engine.launch({ headless: true })
  const results = []
  const page = await browser.newPage()
  for (const [label, path] of PAGES) {
    try {
      let issues = await checkPage(page, BASE + path, 1440, 900)
      // 首页额外点开「展开舆图」（按钮仅移动端可见）
      if (label === 'home') {
        await page.setViewportSize({ width: 375, height: 740 })
        await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 30000 })
        const btn = page.getByText('展开舆图')
        if (await btn.first().isVisible()) {
          await btn.first().click()
          await page.waitForTimeout(800)
          const ov = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          )
          if (ov > 0) issues.push(`展开舆图后横向溢出 ${ov}px @375`)
        }
      }
      if (issues.length) results.push(`${label}@1440: ${issues.join(' | ')}`)
      for (const w of MOBILE_WIDTHS) {
        issues = await checkPage(page, BASE + path, w, 740)
        if (issues.length) results.push(`${label}@${w}: ${issues.join(' | ')}`)
      }
    } catch (e) {
      results.push(`${label}: 运行异常 ${String(e).split('\n')[0].slice(0, 150)}`)
    }
  }
  await browser.close()
  if (results.length === 0) {
    console.log(`PASS  9页×3视口 无溢出/无报错`)
  } else {
    console.log('FAIL')
    results.forEach((r) => console.log(`  - ${r}`))
    process.exit(1)
  }
}

await run()
