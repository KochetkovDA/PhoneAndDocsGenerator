import { createWriteStream } from 'node:fs'
import { mkdir, readdir } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { ZipArchive } from 'archiver'

const output = 'release/document-phone-generator.zip'
await mkdir('release', { recursive: true })
const archive = new ZipArchive({ zlib: { level: 9 } })
archive.on('warning', (error) => archive.destroy(error))

// Keep manifest.json at the root and omit Nuxt's fallback pages.
const entries = await readdir('dist')
const files = [
  'manifest.json',
  'index.html',
  ...entries.filter((name) => /^bootstrap-\d+\.js$/.test(name)),
]
const stream = pipeline(archive, createWriteStream(output))
for (const name of files) archive.file('dist/' + name, { name })
archive.directory('dist/assets', 'assets')
archive.directory('dist/icons', 'icons')
await Promise.all([archive.finalize(), stream])
console.log(output, archive.pointer(), 'bytes')
