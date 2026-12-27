import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const PUBLIC = path.join(ROOT, 'public');
const LIVE_URL = process.env.MMT_LIVE_URL || 'https://mtcorpo.github.io/Mmt/';
const errors = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}
function fail(message) {
  errors.push(message);
  console.error('FAIL:', message);
}

const distIndex = path.join(DIST, 'index.html');
if (!fs.existsSync(distIndex)) {
  fail('Brak dist/index.html — build nie wygenerował strony.');
} else {
  const html = fs.readFileSync(distIndex, 'utf8');
  if (!html.includes('id="root"')) fail('Brak kontenera React #root.');
  if (/src=["']\/src\//.test(html)) fail('Bezwzględna ścieżka /src/ niezgodna z GitHub Pages /Mmt/.');
  const refs = [...html.matchAll(/(?:src|href)=["']([^"'#]+)["']/g)].map((match) => match[1]);
  for (const ref of refs) {
    if (/^(https?:|data:|mailto:|#)/i.test(ref)) continue;
    const target = path.resolve(DIST, ref.replace(/^\.\//, ''));
    if (target.startsWith(DIST + path.sep) && !fs.existsSync(target)) fail('Brak zasobu w dist: ' + ref);
  }
  console.log('OK: HTML i lokalne zasoby dist sprawdzone.');
}

const nojekyll = path.join(DIST, '.nojekyll');
if (fs.existsSync(DIST) && !fs.existsSync(nojekyll)) {
  fs.writeFileSync(nojekyll, '');
  console.log('AUTO-REPAIR: odtworzono dist/.nojekyll.');
}
if (!fs.existsSync(path.join(PUBLIC, '.nojekyll'))) fail('Brak public/.nojekyll.');

const sourceFiles = walk(path.join(ROOT, 'src')).filter((file) => /\.(tsx?|jsx?)$/.test(file));
const assetRefs = new Set();
for (const file of sourceFiles) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/(?:\.\/|\/)?(assets\/[A-Za-z0-9_./-]+\.(?:png|jpe?g|webp|svg|gif))/gi)) {
    assetRefs.add(match[1]);
  }
}
for (const ref of assetRefs) {
  const clean = ref.replace(/^assets\//, '');
  // Grafiki mogą żyć w public/assets (serwowane 1:1) albo w src/assets
  // (importowane przez Vite i bundlowane do dist). Oba miejsca są poprawne.
  const inPublic = fs.existsSync(path.join(PUBLIC, 'assets', clean));
  const inSrc = fs.existsSync(path.join(ROOT, 'src', 'assets', clean));
  if (!inPublic && !inSrc) fail('Brak grafiki: public/' + ref + ' ani src/' + ref);
}
console.log('Sprawdzono odwołania do grafik:', assetRefs.size);

if (process.env.MMT_CHECK_LIVE === '1') {
  try {
    const response = await fetch(LIVE_URL, { redirect: 'follow', signal: AbortSignal.timeout(20000) });
    if (!response.ok) fail('Strona produkcyjna HTTP ' + response.status);
    else {
      const html = await response.text();
      if (!html.includes('id="root"')) fail('Strona produkcyjna bez #root.');
      const refs = [...html.matchAll(/(?:src|href)=["']([^"'#]+)["']/g)].map((match) => match[1]);
      for (const ref of refs) {
        if (/^(https?:|data:|mailto:|#)/i.test(ref)) continue;
        const url = new URL(ref, response.url);
        const asset = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000) });
        if (!asset.ok) fail('Zasób HTTP ' + asset.status + ': ' + url.href);
      }
      console.log('OK: kontrola HTTP produkcji zakończona.');
    }
  } catch (error) {
    fail('Kontrola produkcji nie powiodła się: ' + error.message);
  }
}

if (errors.length) {
  console.error('MMT GUARDIAN: błędy:', errors.length);
  process.exitCode = 1;
} else {
  console.log('MMT GUARDIAN: bez wykrytych błędów.');
}
