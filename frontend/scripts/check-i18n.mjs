// Fails if en.json and bn.json do not contain exactly the same keys,
// or if any translation is empty. Run with: npm run i18n:check
import { readFileSync } from 'node:fs'

const load = (lang) =>
  JSON.parse(readFileSync(new URL(`../src/translations/${lang}.json`, import.meta.url), 'utf8'))

function flatten(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') flatten(value, path, out)
    else out[path] = value
  }
  return out
}

const en = flatten(load('en'))
const bn = flatten(load('bn'))
const problems = []

for (const key of Object.keys(en)) if (!(key in bn)) problems.push(`missing in bn.json: ${key}`)
for (const key of Object.keys(bn)) if (!(key in en)) problems.push(`missing in en.json: ${key}`)
for (const [lang, dict] of [['en', en], ['bn', bn]])
  for (const [key, value] of Object.entries(dict))
    if (typeof value !== 'string' || value.trim() === '') problems.push(`empty in ${lang}.json: ${key}`)

if (problems.length) {
  console.error(`i18n check failed (${problems.length} problem(s)):\n  ` + problems.join('\n  '))
  process.exit(1)
}
console.log(`i18n check passed: ${Object.keys(en).length} keys in both en.json and bn.json`)
