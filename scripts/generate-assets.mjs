// Builds every image the app ships from the sources in /assets.
//
//   assets/icon.png        -> app icons, favicon, splash goose
//   assets/geese/<mood>.png -> optimized webp illustrations
//
// Runs automatically before `npm run dev` and `npm run build`, so swapping an
// illustration is just: replace the PNG in assets/geese and push.
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = (...p) => join(root, 'assets', ...p)
const out = (...p) => join(root, 'public', ...p)

const SAGE = '#86a670'
export const MOODS = ['hot', 'sunny', 'mild', 'chilly', 'cold', 'rainy', 'snowy']

mkdirSync(out('icons'), { recursive: true })
mkdirSync(out('geese'), { recursive: true })
mkdirSync(src('geese'), { recursive: true })

const icon = src('icon.png')

// App icons. The artwork has a full-bleed sage background, so "maskable" just
// needs extra breathing room so Android's circle crop doesn't clip the beak.
const icons = [
  { file: 'pwa-192.png', size: 192 },
  { file: 'pwa-512.png', size: 512 },
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'favicon-64.png', size: 64 },
]
for (const { file, size } of icons) {
  await sharp(icon).resize(size, size).png({ compressionLevel: 9 }).toFile(out('icons', file))
}
await sharp(icon)
  .resize(410, 410)
  .extend({ top: 51, bottom: 51, left: 51, right: 51, background: SAGE })
  .png({ compressionLevel: 9 })
  .toFile(out('icons', 'maskable-512.png'))

// The walking goose, used on the welcome/loading screens.
await sharp(icon).resize(480, 480).webp({ quality: 82 }).toFile(out('geese', 'walking.webp'))

// Placeholder art for any mood illustration that hasn't been drawn yet.
// Never overwrites an existing file, so real artwork is safe.
const placeholder = (mood) => `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <ellipse cx="512" cy="540" rx="360" ry="380" fill="#fbf1db" opacity="0.55"/>
  <ellipse cx="512" cy="540" rx="360" ry="380" fill="none" stroke="#fbf1db" stroke-width="10" stroke-dasharray="28 22"/>
  <text x="512" y="520" text-anchor="middle" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-size="88" font-weight="700" fill="#472a18">${mood} goose</text>
  <text x="512" y="620" text-anchor="middle" font-family="Arial, sans-serif" font-size="52" fill="#472a18" opacity="0.6">coming soon</text>
</svg>`

for (const mood of MOODS) {
  const file = src('geese', `${mood}.png`)
  if (!existsSync(file)) {
    await sharp(Buffer.from(placeholder(mood))).png().toFile(file)
    console.log(`  made placeholder assets/geese/${mood}.png`)
  }
  await sharp(file)
    .resize(640, 640, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 85, alphaQuality: 90 })
    .toFile(out('geese', `${mood}.webp`))
}

console.log('assets ready')
