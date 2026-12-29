import { defineConfig, type HtmlTagDescriptor } from 'vite'
import react from '@vitejs/plugin-react'

function shareMetadata(): HtmlTagDescriptor[] {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const origin = domain ? new URL(`https://${domain}`).origin : ''
  const meta = (property: string, content: string): HtmlTagDescriptor => ({
    tag: 'meta',
    attrs: { property, content },
    injectTo: 'head-prepend',
  })

  const tags = [meta('og:image', `${origin}/share.jpg`)]
  if (origin) tags.push(meta('og:url', `${origin}/`))
  return tags
}

export default defineConfig({
  plugins: [react(), { name: 'share-metadata', transformIndexHtml: shareMetadata }],
  build: { target: 'es2022' },
})
