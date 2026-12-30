import { defineConfig, type HtmlTagDescriptor, type IndexHtmlTransformContext } from 'vite'
import react from '@vitejs/plugin-react'

function shareMetadata(_: string, ctx: IndexHtmlTransformContext): HtmlTagDescriptor[] {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const origin = domain ? new URL(`https://${domain}`).origin : ''
  const radio = ctx.path.endsWith('/radio.html')
  const meta = (property: string, content: string): HtmlTagDescriptor => ({
    tag: 'meta',
    attrs: { property, content },
    injectTo: 'head-prepend',
  })
  const tags = [meta('og:image', origin + (radio ? '/radio-share.jpg' : '/share.jpg'))]
  if (origin) tags.push(meta('og:url', origin + (radio ? '/radio.html' : '/')))
  return tags
}

export default defineConfig({
  plugins: [react(), { name: 'share-metadata', transformIndexHtml: shareMetadata }],
  build: { target: 'es2022', rolldownOptions: { input: ['index.html', 'radio.html'] } },
})
