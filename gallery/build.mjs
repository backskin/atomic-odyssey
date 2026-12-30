import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs'
const html = readFileSync('index.html', 'utf8')
const decks = JSON.parse(readFileSync('ready.json', 'utf8')).filter(
  (d) => Number.isInteger(d.m) && d.m !== 18,
)
const sources = [
  'hollywood.json',
  'mojave.json',
  'quest-links.json',
  'aids.json',
  'collection.js',
  '../radio/cards.js',
  ...decks.map((d) => 'set' + d.m + '.json'),
]
const typeDecks = {}
for (const m of [0, 2, ...decks.map((d) => d.m)]) {
  const file = m === 0 ? 'mojave' : m === 2 ? 'hollywood' : 'set' + m
  const { cards } = JSON.parse(readFileSync(file + '.json', 'utf8'))
  for (const cat of new Set(cards.map((c) => c.cat))) (typeDecks[cat] ??= []).push(m)
}
const versions = Object.fromEntries(
  sources.map((name) => {
    const data = readFileSync(name, 'utf8').replaceAll('\r\n','\n')
    if (name.endsWith('.json')) JSON.parse(data)
    else JSON.parse(data.slice(data.indexOf('['), data.lastIndexOf(']') + 1))
    return [name, createHash('sha256').update(data).digest('hex').slice(0, 12)]
  }),
)
const result = await build({
  entryPoints: { main: 'src/app.ts' },
  outdir: 'dist',
  write: false,
  bundle: true,
  format: 'esm',
  // A tab can outlive a deployment. Never import an obsolete split chunk on navigation.
  splitting: false,
  entryNames: '[name]',
  loader: { '.css': 'text' },
  charset: 'utf8',
  target: 'es2022',
  minify: true,
  metafile: true,
  define: { TYPE_DECKS: JSON.stringify(typeDecks), VERSIONS: JSON.stringify(versions) },
})
const files = Object.keys(result.metafile.outputs)
const entry = 'dist/main.js'
const entryTag = /src="dist\/main(?:-[\w-]+)?\.js(?:\?v=[0-9a-f]+)?"/
if (files.length !== 1 || files[0] !== entry || !entryTag.test(html)) throw Error('Missing gallery entry')
const fs = await import('node:fs')
fs.mkdirSync('dist', { recursive: true })
const program = result.outputFiles[0]
const version = createHash('sha256').update(program.contents).digest('hex').slice(0, 12)
writeFileSync(program.path, program.contents)
const url = entry + '?v=' + version
const updated = html
  .replace(/<link rel="modulepreload" href="dist\/[\w-]+\.js(?:\?v=[0-9a-f]+)?">/g, '')
  .replace('</title>', '</title><link rel="modulepreload" href="' + url + '">')
  .replace(entryTag, 'src="' + url + '"')
writeFileSync('index.html', updated)
for (const name of readdirSync('dist')) {
  if (/^[\w-]+-[A-Z0-9]{8}\.js$/.test(name) && !files.includes('dist/' + name)) unlinkSync('dist/' + name)
}
console.log(url, program.contents.length + ' bytes')
