import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { siteConfig } from './src/siteConfig'

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'site-metadata',
    transformIndexHtml: () => [
      { tag: 'title', children: siteConfig.pageTitle, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'description', content: siteConfig.description }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'theme-color', content: siteConfig.themeColor }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'icon', type: 'image/png', href: siteConfig.favicon }, injectTo: 'head' },
    ],
  }],
  build: { outDir: 'dist', emptyOutDir: true },
})
