import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

// Run when changing the SVG. The generated PNGs are committed for offline builds.
const svg = await readFile('extension/icon.svg', 'utf8')
await mkdir('extension/icons', { recursive: true })
const browser = await chromium.launch({
  channel: 'chromium',
  executablePath: process.env.TEST_CHROME,
})
try {
  const page = await browser.newPage()
  const sizes = [16, 24, 32, 48, 64, 128]
  for (const size of sizes) {
    const data = await page.evaluate(
      async ({ svg, size }) => {
        const image = new Image()
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        // Reserve 16px of transparent margin on the store icon.
        const inset = size === 128 ? 16 : 0
        ctx.drawImage(image, inset, inset, size - 2 * inset, size - 2 * inset)
        return canvas.toDataURL('image/png').split(',')[1]
      },
      { svg, size },
    )
    await writeFile('extension/icons/' + size + '.png', Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
}
