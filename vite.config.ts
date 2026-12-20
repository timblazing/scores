import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from '@cloudflare/vite-plugin'

// CF_SKIP_TYPES=1 skips type generation, which spawns workerd (crashes on 39-bit VA kernels like the Pi's).
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare({ types: { generate: !process.env.CF_SKIP_TYPES } })],
  resolve: { alias: { '@': '/src' } },
})
