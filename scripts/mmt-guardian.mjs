import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const PUBLIC = path.join(ROOT, 'public');
const LIVE_URL = process.env.MMT_LIVE_URL || 'https://mtcorpo.github.io/Mmt/';
const errors = [];
function walk(dir) { if (!fs.existsSync(dir)) return []; return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => { const f=path.join(dir,e.name); return e.isDirectory()?walk(f):[f]; }); }
function fail(message) { errors.push(message); console.error('FAIL:', message); }
if (!fs.existsSync(path.join(DIST,'index.html'))) fail('Brak dist/index.html — build nie wygenerował strony.');
else { const html=fs.readFileSync(path.join(DIST,'index.html'),'utf8'); if (!html.includes('id="root"')) fail('Brak kontenera React #root.'); if (/src=["']\\/src\\//.test(html)) fail('Bezwzględna ścieżka /src/ niezgodna z GitHub Pages /Mmt/.'); const refs=[...html.matchAll(/(?:src|href)=["']([^"'#]+)["']/g)].map(m=>m[1]); for(const ref of refs){ if(/^(https?:|data:|mailto:|#)/i.test(ref)) continue; const target=path.resolve(DIST,ref.replace(/^\\.\\//,'')); if(target.startsWith(DIST+path.sep)&&!fs.existsSync(target)) fail('Brak zasobu w dist: '+ref); } console.log('OK: HTML i lokalne zasoby dist sprawdzone.'); }
const nojekyll=path.join(DIST,'.nojekyll'); if(fs.existsSync(DIST)&&!fs.existsSync(nojekyll)){ fs.writeFileSync(nojekyll,''); console.log('AUTO-REPAIR: odtworzono dist/.nojekyll.'); }
if(!fs.existsSync(path.join(PUBLIC,'.nojekyll'))) fail('Brak public/.nojekyll.');
const sourceFiles=walk(path.join(ROOT,'src')).filter(f=>/\\.(tsx?|jsx?)$/.test(f)); const refs=new Set();
for(const file of sourceFiles){ const s=fs.readFileSync(file,'utf8'); for(const m of s.matchAll(/(?:\\.\\/|\\/)?(assets\\/[A-Za-z0-9_./-]+\\.(?:png|jpe?g|webp|svg|gif))/gi)) refs.add(m[1]); }
for(const ref of refs){ const clean=ref.replace(/^assets\\//,''); if(!fs.existsSync(path.join(PUBLIC,'assets',clean))) fail('Brak grafiki: public/'+ref); }
console.log('Sprawdzono odwołania do grafik:',refs.size);
if(process.env.MMT_CHECK_LIVE==='1'){ try { const r=await fetch(LIVE_URL,{redirect:'follow',signal:AbortSignal.timeout(20000)}); if(!r.ok) fail('Strona produkcyjna HTTP '+r.status); else { const html=await r.text(); if(!html.includes('id="root"')) fail('Strona produkcyjna bez #root.'); const assets=[...html.matchAll(/(?:src|href)=["']([^"'#]+)["']/g)].map(m=>m[1]); for(const ref of assets){if(/^(https?:|data:|mailto:|#)/i.test(ref))continue; const u=new URL(ref,r.url); const a=await fetch(u,{method:'HEAD',redirect:'follow',signal:AbortSignal.timeout(15000)}); if(!a.ok) fail('Zasób HTTP '+a.status+': '+u.href);} console.log('OK: kontrola HTTP produkcji zakończona.'); } } catch(e){ fail('Kontrola produkcji nie powiodła się: '+e.message); } }
if(errors.length){ console.error('MMT GUARDIAN: błędy:',errors.length); process.exitCode=1; } else console.log('MMT GUARDIAN: bez wykrytych błędów.');