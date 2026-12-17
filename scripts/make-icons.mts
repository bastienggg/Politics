/**
 * Génère le favicon et les icônes de l'app à partir du logo (hémicycle blanc
 * et kraft sur fond tampon). Lancer : npx tsx scripts/make-icons.mts
 */
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const logo = readFileSync("public/ui/hemicycle-blanc.svg", "utf8");
const inner = logo.slice(logo.indexOf(">") + 1, logo.lastIndexOf("</svg>"));
const W = 47.3;
const H = 26.0825;

/** Icône carrée de 512 : fond violet, logo centré à l'échelle donnée. */
function icon({ scale, radius }: { scale: number; radius: number }) {
  const x = (512 - W * scale) / 2;
  const y = (512 - H * scale) / 2 + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${radius}" fill="#5b34c4"/>
<g transform="translate(${x} ${y}) scale(${scale})">${inner}</g>
</svg>`;
}

const rounded = icon({ scale: 8, radius: 112 });
// Icône « maskable » : fond plein, logo dans la zone sûre (80 %).
const maskable = icon({ scale: 6.4, radius: 0 });

writeFileSync("src/app/icon.svg", rounded);

const png = (svg: string, size: number) => sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();

await sharp(Buffer.from(icon({ scale: 8, radius: 0 }))).resize(180, 180).png().toFile("src/app/apple-icon.png");
writeFileSync("public/icon-192.png", await png(rounded, 192));
writeFileSync("public/icon-512.png", await png(rounded, 512));
writeFileSync("public/icon-maskable-512.png", await png(maskable, 512));

// favicon.ico : conteneur ICO avec des images PNG de 16, 32 et 48 px.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(rounded, s)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...images]));
console.log("✓ icônes générées");
