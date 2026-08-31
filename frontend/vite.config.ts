import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// /api 与 /media（后台上传的图片）代理到后端，前后端同源，绕开 CORS；dev 与 preview 共用
const backend = 'http://127.0.0.1:8000'
const proxy = {
  '/api': backend,
  '/media': backend,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
})
