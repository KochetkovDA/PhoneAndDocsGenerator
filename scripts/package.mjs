import { cp, readFile, writeFile } from 'node:fs/promises'
const src = 'dist'
const manifest = JSON.parse(await readFile('extension/manifest.json', 'utf8'))
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
if (manifest.version !== version)
  throw new Error('Версии manifest.json и package.json должны совпадать')
if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== 'v' + version) {
  throw new Error('Тег релиза должен совпадать с версией v' + version)
}
await cp('extension/icons', 'dist/icons', { recursive: true })
await writeFile('dist/manifest.json', JSON.stringify(manifest, null, 2))
let html = await readFile(src + '/index.html', 'utf8')
// MV3 forbids inline executable scripts. Preserve inert JSON payloads.
const scripts = []
html = html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, body) => {
  if (/src=|application\/json/.test(attrs)) return tag
  const name = 'bootstrap-' + scripts.length + '.js'
  scripts.push(writeFile('dist/' + name, body))
  return '<script' + attrs + ' src="/' + name + '"></script>'
})
await Promise.all(scripts)
await writeFile('dist/index.html', html)
