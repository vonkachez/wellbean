import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const any = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="108" fill="#1B7A45"/>
  <g transform="translate(256 286) rotate(-16)">
    <ellipse cx="0" cy="0" rx="132" ry="92" fill="#F4FBF6"/>
    <path d="M-78 12 Q 0 -42 78 12" fill="none" stroke="#1B7A45" stroke-width="14" stroke-linecap="round"/>
  </g>
  <g transform="translate(338 148) rotate(28)">
    <ellipse cx="0" cy="0" rx="58" ry="28" fill="#D7F09A"/>
    <ellipse cx="40" cy="-16" rx="36" ry="20" fill="#E7F8C8"/>
  </g>
</svg>`

const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#1B7A45"/>
  <g transform="translate(256 286) rotate(-16)">
    <ellipse cx="0" cy="0" rx="100" ry="70" fill="#F4FBF6"/>
    <path d="M-58 10 Q 0 -32 58 10" fill="none" stroke="#1B7A45" stroke-width="12" stroke-linecap="round"/>
  </g>
  <g transform="translate(318 168) rotate(28)">
    <ellipse cx="0" cy="0" rx="44" ry="22" fill="#D7F09A"/>
    <ellipse cx="30" cy="-12" rx="28" ry="16" fill="#E7F8C8"/>
  </g>
</svg>`

await mkdir('public/icons', { recursive: true })
await sharp(Buffer.from(any)).resize(192, 192).png().toFile('public/icons/icon-192.png')
await sharp(Buffer.from(any)).resize(512, 512).png().toFile('public/icons/icon-512.png')
await sharp(Buffer.from(mask)).resize(192, 192).png().toFile('public/icons/icon-maskable-192.png')
await sharp(Buffer.from(mask)).resize(512, 512).png().toFile('public/icons/icon-maskable-512.png')
await sharp(Buffer.from(any)).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png')
await sharp(Buffer.from(any)).resize(64, 64).png().toFile('public/icons/favicon-64.png')
console.log('wellbean icons written')
