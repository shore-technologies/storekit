import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const docs = new URL("../", import.meta.url);
const asset = (name) => new URL(`src/assets/${name}`, docs);
const assetPath = (name) => fileURLToPath(asset(name));
const output = (name) => fileURLToPath(new URL(`public/${name}`, docs));
const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

// The supplied artwork has a transparent background with a faint haze in it:
// pixels that are almost, but not fully, transparent. Without the haze the
// mark has a clean edge, trims to its own bounds and compresses better.
const HAZE = 16;
const { data, info } = await sharp(await readFile(asset("logo-source.png")))
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
for (let at = 0; at < data.length; at += 4) {
  if (data[at + 3] < HAZE) data.fill(0, at, at + 4);
}
const mark = await sharp(data, {
  raw: { width: info.width, height: info.height, channels: 4 },
})
  .trim({ background: transparent, threshold: 0 })
  .png()
  .toBuffer();

// A flat illustration needs few colours, so every file is a palette PNG.
const small = { palette: true, quality: 90, effort: 10, compressionLevel: 9 };

// The site shows the mark at the height of its header; 512 pixels is enough
// for a screen of any density.
await sharp(mark)
  .resize({ width: 512 })
  .png(small)
  .toFile(assetPath("logo.png"));

/** The mark in a square, on nothing: the page or the tab shows through. */
const icon = (size) =>
  sharp(mark)
    .resize(size, size, { fit: "contain", background: transparent })
    .png(small)
    .toBuffer();

// An ICO file can hold PNG images: a 6-byte header, a 16-byte entry for each
// image, then the images.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(icon));
const directory = Buffer.alloc(6 + 16 * images.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(images.length, 4);
let offset = directory.length;
images.forEach((image, index) => {
  const entry = 6 + 16 * index;
  directory.writeUInt8(sizes[index], entry);
  directory.writeUInt8(sizes[index], entry + 1);
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(image.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += image.length;
});
await writeFile(output("favicon.ico"), Buffer.concat([directory, ...images]));
await writeFile(output("favicon.png"), await icon(96));

// iOS draws no transparency: it puts black behind a touch icon that has
// none. So this one icon has the page colour of the light theme behind it.
const paper = "#f6f8fa";
await sharp(mark)
  .flatten({ background: paper })
  .resize(148, 148, { fit: "contain", background: paper })
  .extend({ top: 16, bottom: 16, left: 16, right: 16, background: paper })
  .png(small)
  .toFile(output("apple-touch-icon.png"));

const bannerMark = await sharp(mark)
  .resize(470, 350, { fit: "contain", background: transparent })
  .png()
  .toBuffer();
await sharp(await readFile(asset("banner.svg")))
  .resize(1600, 420)
  .composite([{ input: bannerMark, left: 1060, top: 35 }])
  .png({ compressionLevel: 9, effort: 10 })
  .toFile(assetPath("banner.png"));

const socialMark = await sharp(mark)
  .resize(470, 430, { fit: "contain", background: transparent })
  .png()
  .toBuffer();
await sharp(await readFile(asset("social-card.svg")))
  .resize(1200, 630)
  .composite([{ input: socialMark, left: 700, top: 100 }])
  .png({ compressionLevel: 9, effort: 10 })
  .toFile(output("social-card.png"));

console.log(
  "Rendered the logo, banner, favicon, touch icon and social card from logo-source.png.",
);
