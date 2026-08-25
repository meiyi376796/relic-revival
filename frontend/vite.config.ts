import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // 开发期把 /api 代理到后端，前后端同源，绕开 CORS
      '/api': 'http://127.0.0.1:8000',
      // 后台上传的图片由后端 /media 静态服务提供，开发期同样走代理
      '/media': 'http://127.0.0.1:8000',
    },
  },
})
