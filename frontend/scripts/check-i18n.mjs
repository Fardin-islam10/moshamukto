// Translation checks, run before every build (npm run i18n:check):
//  1. en.json and bn.json contain exactly the same keys;
//  2. no translation is empty;
//  3. every static key used in the code, t('some.key'), exists.
// Dynamic keys such as t(`status.${s}`) cannot be checked statically; they
// are covered by the browser tests.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const load = (lang) => JSON.parse(readFileSync(join(root, 'src', 'translations', `${lang}.json`), 'utf8'))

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

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.(jsx?|tsx?)$/.test(name) ? [path] : []
  })
}
// Any quoted string that starts with a top-level translation namespace
// (e.g. 'nav.home' in a navigation array, or t(cond ? 'a.b' : 'a.c')).
const namespaces = Object.keys(load('en')).join('|')
const keyPattern = new RegExp(String.raw`['"]((?:${namespaces})\.[\w.]+)['"]`, 'g')
for (const file of sourceFiles(join(root, 'src'))) {
  if (file.includes(join('src', 'translations'))) continue
  const code = readFileSync(file, 'utf8')
  for (const match of code.matchAll(keyPattern)) {
    if (match[1].endsWith('.')) continue // prefix of a dynamic key
    if (!(match[1] in en)) problems.push(`used in ${file.slice(root.length)} but missing: ${match[1]}`)
  }
}

if (problems.length) {
  console.error(`i18n check failed (${problems.length} problem(s)):\n  ` + problems.join('\n  '))
  process.exit(1)
}
console.log(`i18n check passed: ${Object.keys(en).length} keys in both en.json and bn.json; all static keys used in the code exist`)
