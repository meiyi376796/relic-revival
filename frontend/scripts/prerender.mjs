// 构建后的预渲染：无头 Chromium 逐页访问，把渲染完成的 HTML 落回 dist/，
// 让不执行 JS 的爬虫直接读到正文。需要后端 API 在线（默认 :8000，RR_API_URL 覆盖）。
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { serveDist } from './serve.mjs'

// 浏览器装到数据目录而非系统缓存目录，防缓存清理工具回收；须在加载 playwright 前设置
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(homedir(), '.local', 'share', 'ms-playwright')
const { chromium } = await import('playwright')

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const API = process.env.RR_API_URL ?? 'http://127.0.0.1:8000'
const STATIC_ROUTES = ['/', '/heritage', '/artifact', '/about']

/** 静态内容页 + 从 API 拉全部非遗/文物详情页路由。 */
async function collectRoutes() {
  const routes = [...STATIC_ROUTES]
  for (const [endpoint, prefix] of [
    ['/api/heritages?page_size=100', '/heritage'],
    ['/api/artifacts?page_size=100', '/artifact'],
  ]) {
    const res = await fetch(API + endpoint)
    if (!res.ok) throw new Error(`拉取 ${endpoint} 失败：${res.status}`)
    const { items } = await res.json()
    routes.push(...items.map((item) => `${prefix}/${item.id}`))
  }
  return routes
}

const routes = await collectRoutes()
const server = serveDist(DIST, API)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const { port } = server.address()

const browser = await chromium.launch()
const page = await browser.newPage()
// 预渲染产生的访问不计入统计
await page.route('**/api/stats/track', (route) => route.abort())

for (const route of routes) {
  await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(300)
  const file = join(DIST, route, 'index.html')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, await page.content())
  console.log('prerendered', route)
}

await browser.close()
server.close()
console.log(`完成：${routes.length} 个页面`)
