// Generates the favicon and PWA icons from the house-K mark (ADR 0014).
// Usage: node scripts/generate-icons.mjs  (sharp ships with Next.js)
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ACCENT = "#1D3FA8";

// The mark lives in a 48x48 box. `scale` controls how much of the tile the house fills.
function tileSvg({ scale, radius }) {
  const tx = 24 - 24 * scale;
  const ty = 24 - 24.25 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">
  <rect width="48" height="48" rx="${radius}" fill="${ACCENT}"/>
  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale})">
    <path d="M24 4 44.5 19.5V41.5a3 3 0 0 1-3 3H6.5a3 3 0 0 1-3-3V19.5Z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
    <path d="M18.5 22v17M18.5 31 30.5 21M22.5 28.5 31 39" fill="none" stroke="${ACCENT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
`;
}

async function png(svg, size, outPath) {
  await mkdir(dirname(outPath), { recursive: true });
  await sharp(Buffer.from(svg), { density: 384 })
    .resize(size, size)
    .png()
    .toFile(outPath);
  console.log("wrote", outPath);
}

// Browser tab icon: rounded tile, house fills most of it so it stays legible at 16px.
const favicon = tileSvg({ scale: 0.82, radius: 10 });
await writeFile(resolve(root, "src/app/icon.svg"), favicon);
console.log("wrote src/app/icon.svg");

// "any" icons for the manifest: rounded tile.
const any = tileSvg({ scale: 0.8, radius: 10 });
await png(any, 192, resolve(root, "public/icons/icon-192.png"));
await png(any, 512, resolve(root, "public/icons/icon-512.png"));

// Maskable: full-bleed square, mark kept inside the 80% safe zone.
await png(
  tileSvg({ scale: 0.6, radius: 0 }),
  512,
  resolve(root, "public/icons/icon-maskable-512.png")
);

// iOS rounds the corners itself, so ship a full-bleed square.
await png(
  tileSvg({ scale: 0.72, radius: 0 }),
  180,
  resolve(root, "src/app/apple-icon.png")
);

// Legacy favicon.ico (16/32/48). Next.js prefers app/favicon.ico over icon.svg, so the old starter
// icon must be replaced, otherwise browsers keep showing it. Modern ICO files may embed PNG data.
const icoSizes = [16, 32, 48];
const icoImages = await Promise.all(
  icoSizes.map((size) =>
    sharp(Buffer.from(tileSvg({ scale: 0.82, radius: 10 })), { density: 384 })
      .resize(size, size)
      .png()
      .toBuffer()
  )
);
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(icoSizes.length, 4);
let offset = 6 + 16 * icoSizes.length;
const entries = icoSizes.map((size, i) => {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size, 0); // width
  entry.writeUInt8(size, 1); // height
  entry.writeUInt8(0, 2); // palette colours
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // colour planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(icoImages[i].length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += icoImages[i].length;
  return entry;
});
await writeFile(resolve(root, "src/app/favicon.ico"), Buffer.concat([header, ...entries, ...icoImages]));
console.log("wrote src/app/favicon.ico");
