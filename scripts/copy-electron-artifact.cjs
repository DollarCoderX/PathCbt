const fs = require("node:fs");
const path = require("node:path");

const distDir = path.resolve(__dirname, "../dist-electron");
const publicDir = path.resolve(__dirname, "../public/downloads");

fs.mkdirSync(publicDir, { recursive: true });

const candidates = fs.readdirSync(distDir).filter((name) => name.toLowerCase().endsWith(".exe"));

if (!candidates.length) {
  console.error("No Electron installer was generated in dist-electron.");
  process.exit(1);
}

const source = path.join(distDir, candidates[0]);
const target = path.join(publicDir, "PathCBT-Windows-Setup.exe");
fs.copyFileSync(source, target);
console.log(`Copied Windows installer to ${target}`);
