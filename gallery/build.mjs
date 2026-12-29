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
  splitting: true,
  entryNames: '[name]-[hash]',
  chunkNames: '[name]-[hash]',
  loader: { '.css': 'text' },
  charset: 'utf8',
  target: 'es2022',
  minify: true,
  metafile: true,
  define: { TYPE_DECKS: JSON.stringify(typeDecks), VERSIONS: JSON.stringify(versions) },
})
const files = Object.keys(result.metafile.outputs)
const entry = files.find((f) => f.startsWith('dist/main-'))
if (!entry || !html.includes('src="dist/main-')) throw Error('Missing gallery entry')
const fs = await import('node:fs')
fs.mkdirSync('dist', { recursive: true })
for (const f of result.outputFiles) writeFileSync(f.path, f.contents)
// Start the shell's static imports in parallel. Dynamic views stay lazy.
const shell = new Set([entry])
for (const file of shell) {
  for (const dep of result.metafile.outputs[file].imports)
    if (dep.kind === 'import-statement' && !dep.external) shell.add(dep.path)
}
const preload = [...shell].map(file => '<link rel="modulepreload" href="' + file + '">').join('')
const updated = html
  .replace(/<link rel="modulepreload" href="dist\/[\w-]+\.js">/g, '')
  .replace('</title>', '</title>' + preload)
  .replace(/src="dist\/main-[\w-]+\.js"/, 'src="' + entry + '"')
writeFileSync('index.html', updated)
for (const name of readdirSync('dist')) {
  if (/^[\w-]+-[A-Z0-9]{8}\.js$/.test(name) && !files.includes('dist/' + name)) unlinkSync('dist/' + name)
}
console.log(
  entry,
  files.length + ' chunks',
  result.outputFiles.reduce((n, f) => n + f.contents.length, 0) + ' bytes',
)
