import sharp from "sharp";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function generateIcons() {
  const svg192 = path.join(__dirname, "../public/icons/icon-192.svg");
  const svg512 = path.join(__dirname, "../public/icons/icon-512.svg");
  const png192 = path.join(__dirname, "../public/icons/icon-192.png");
  const png512 = path.join(__dirname, "../public/icons/icon-512.png");

  await sharp(svg192).png().toFile(png192);
  console.log("Generated icon-192.png");

  await sharp(svg512).png().toFile(png512);
  console.log("Generated icon-512.png");
}

generateIcons().catch(console.error);
