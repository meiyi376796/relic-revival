import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// dev 服务器把 /api 与 /media（后台上传的图片）代理到后端，前后端同源，绕开 CORS
// （构建产物预览走 scripts/serve.mjs，自带同样的反代）
const backend = 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': backend, '/media': backend } },
})
