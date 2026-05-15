#!/usr/bin/env node
/**
 * Generates the Open Graph card image (1200x630) into apps/frontend/public/og-image.png.
 *
 * Re-run this script if branding changes:
 *   node scripts/generate-og-image.mjs
 *
 * Uses @resvg/resvg-js to render an inline SVG to PNG.
 */
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const out = resolve(__dirname, '../public/og-image.png')

// Tailwind emerald-500: #10b981 / emerald-600: #059669
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#059669"/>
      <stop offset="100%" stop-color="#10b981"/>
    </linearGradient>
    <radialGradient id="glow" cx="80%" cy="20%" r="60%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.2)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- Globe icon -->
  <g transform="translate(100, 220) scale(8)" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <path d="M12 2a14.5 14.5 0 0 0 0 20"/>
    <path d="M12 2a14.5 14.5 0 0 1 0 20"/>
    <path d="M2 12h20"/>
  </g>

  <!-- Wordmark -->
  <text x="320" y="320" font-family="-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif" font-size="110" font-weight="800" fill="white" letter-spacing="-2">BorderLog</text>

  <!-- Tagline -->
  <text x="320" y="385" font-family="-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif" font-size="36" font-weight="500" fill="rgba(255,255,255,0.9)">Travel Day Tracker for Digital Nomads</text>

  <!-- Bottom strip -->
  <text x="320" y="450" font-family="-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif" font-size="26" font-weight="400" fill="rgba(255,255,255,0.75)">Stay on top of the 183-day tax residency rule</text>
</svg>
`.trim()

const resvg = new Resvg(svg, {
  font: { loadSystemFonts: true },
  fitTo: { mode: 'width', value: 1200 },
})
const pngData = resvg.render().asPng()
writeFileSync(out, pngData)
console.log(`Generated ${out}`)

// ----- Reusable square icon (used for apple-touch + favicon set) -----
// The 16x16 favicon needs thicker strokes than the larger sizes, so we
// take a `strokeWidth` parameter and tune it per render target.
function squareIconSvg({ size, radius, strokeWidth }) {
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#059669"/>
      <stop offset="100%" stop-color="#10b981"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#bg)"/>
  <g transform="translate(${size / 2}, ${size / 2}) scale(${size / 36}) translate(-12, -12)" fill="none" stroke="white" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <path d="M12 2a14.5 14.5 0 0 0 0 20"/>
    <path d="M12 2a14.5 14.5 0 0 1 0 20"/>
    <path d="M2 12h20"/>
  </g>
</svg>
`.trim()
}

// Apple touch icon (180x180)
const appleSvg = squareIconSvg({ size: 180, radius: 36, strokeWidth: 2 })
const appleOut = resolve(__dirname, '../public/apple-touch-icon.png')
writeFileSync(appleOut, new Resvg(appleSvg, { fitTo: { mode: 'width', value: 180 } }).render().asPng())
console.log(`Generated ${appleOut}`)

// SVG favicon (vector, served as-is to modern browsers)
const faviconSvg = squareIconSvg({ size: 64, radius: 12, strokeWidth: 2.2 })
const faviconSvgOut = resolve(__dirname, '../public/favicon.svg')
writeFileSync(faviconSvgOut, faviconSvg)
console.log(`Generated ${faviconSvgOut}`)

// 32x32 PNG favicon (Safari, older browsers)
const fav32Svg = squareIconSvg({ size: 64, radius: 12, strokeWidth: 2.2 })
const fav32Out = resolve(__dirname, '../public/favicon-32x32.png')
writeFileSync(fav32Out, new Resvg(fav32Svg, { fitTo: { mode: 'width', value: 32 } }).render().asPng())
console.log(`Generated ${fav32Out}`)

// 16x16 PNG favicon (browser tab thumbnails). Use thicker strokes so the
// glyph stays legible at this size.
const fav16Svg = squareIconSvg({ size: 64, radius: 10, strokeWidth: 3 })
const fav16Out = resolve(__dirname, '../public/favicon-16x16.png')
writeFileSync(fav16Out, new Resvg(fav16Svg, { fitTo: { mode: 'width', value: 16 } }).render().asPng())
console.log(`Generated ${fav16Out}`)
