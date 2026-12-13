import { copy } from './copy.js'

export default {
  base: './',
  build: { assetsDir: '' },
  plugins: [{
    name: 'static-copy',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replaceAll('{{repo}}', 'https://github.com/BohdanKrakoviatskyi/Resonance')
          .replaceAll('{{title}}', copy.en.title)
          .replaceAll('{{description}}', copy.en.description)
          .replace(/data-t="(\w+)"\s*>/g, (tag, key) => tag + copy.en[key])
          .replace(/data-label="(\w+)"/g, (tag, key) => `${tag} aria-label="${copy.en[key]}"`)
          .replace(/data-alt="(\w+)"/g, (tag, key) => `${tag} alt="${copy.en[key]}"`)
      },
    },
  }, {
    name: 'inline-page-styles',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        // One small stylesheet, one page. Avoid a blocking request on mobile.
        return html.replace(/<link rel="stylesheet"[^>]*href="[^"]*\/([^"/]+\.css)"[^>]*>/,
          (_, name) => `<style>${bundle[name].source}</style>`)
      },
    },
  }],
}
