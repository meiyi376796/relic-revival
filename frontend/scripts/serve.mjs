// 静态托管 dist/，解析规则对齐生产 Nginx：$uri → $uri/index.html → 回退 /index.html；
// /api 与 /media 反代到后端。npm run preview 与 scripts/prerender.mjs 共用。
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const MIME = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

export function serveDist(dist, api) {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const path = decodeURIComponent(url.pathname)
    if (path.startsWith('/api/') || path.startsWith('/media/')) {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      // 逐头透传（对齐 Nginx 反代语义），仅剔除 fetch 自行管理的 hop-by-hop 头
      const headers = {}
      for (const [k, v] of Object.entries(req.headers)) {
        if (['host', 'connection', 'content-length', 'accept-encoding'].includes(k)) continue
        headers[k] = Array.isArray(v) ? v.join(', ') : v
      }
      let upstream
      try {
        upstream = await fetch(api + path + url.search, {
          method: req.method,
          headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        })
      } catch {
        res.writeHead(502)
        res.end('后端不可达')
        return
      }
      res.writeHead(upstream.status, { 'content-type': upstream.headers.get('content-type') ?? '' })
      res.end(Buffer.from(await upstream.arrayBuffer()))
      return
    }
    let file = join(dist, path)
    if (!extname(path)) file = join(file, 'index.html')
    if (!existsSync(file)) file = join(dist, 'index.html')
    if (!existsSync(file)) {
      res.writeHead(404)
      res.end()
      return
    }
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' })
    res.end(body)
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
  const api = process.env.RR_API_URL ?? 'http://127.0.0.1:8000'
  serveDist(dist, api).listen(4173, () => console.log('preview: http://localhost:4173'))
}
