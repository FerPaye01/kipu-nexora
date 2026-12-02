import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
  const linear = rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
}
function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (values[0] + 0.05) / (values[1] + 0.05)
}
const pairs = [
  ['foreground', 'background'], ['foreground', 'surface'],
  ['muted', 'background'], ['muted', 'surface'],
  ['danger', 'surface'], // Aviso de datos incompletos en RecommendationCard.
  ['primary', 'background'], ['primary', 'surface'],
  ['primary-foreground', 'primary'], ['primary-foreground', 'primary-hover'],
  ['secondary-foreground', 'secondary'], ['secondary-foreground', 'secondary-hover'],
  ['brand-accent-foreground', 'brand-accent'],
  ...['success', 'warning', 'danger', 'info', 'danger-hover'].map(color => ['status-foreground', color]),
  // Texto del Hero sobre cada parada del degradado (el brillo radial translúcido no se evalúa aquí).
  ...['hero-lavender', 'hero-violet', 'hero-peach'].flatMap(bg => [['foreground', bg], ['primary', bg]]),
]
let checks = 0
for (const theme of ['light', 'dark']) {
  // Une todos los bloques del tema (tokens base y del Hero de la Landing).
  const block = [...css.matchAll(new RegExp(':root\\[data-theme="' + theme + '"\\]\\s*\\{([^}]+)', 'g'))].map(match => match[1]).join('\n')
  assert.ok(block, 'Theme block: ' + theme)
  const tokens = Object.fromEntries([...block.matchAll(/--nx-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map(match => [match[1], match[2]]))
  let minText = Infinity
  for (const [fg, bg] of pairs) {
    const ratio = contrast(tokens[fg], tokens[bg])
    assert.ok(ratio >= 4.5, theme + ' ' + fg + '/' + bg + ': ' + ratio.toFixed(2))
    minText = Math.min(minText, ratio)
    checks++
  }
  for (const bg of ['background', 'surface']) {
    for (const fg of ['primary', 'border-strong']) {
      assert.ok(contrast(tokens[fg], tokens[bg]) >= 3, theme + ' non-text contrast')
      checks++
    }
  }
  console.log(theme + ': minimum text contrast ' + minText.toFixed(2) + ':1; focus/control edges >= 3:1')
}
console.log(checks + ' WCAG AA contrast pairs passed (declared colors, not browser rendering).')
