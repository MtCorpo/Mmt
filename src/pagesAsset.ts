// Ścieżki grafik i dokumentów dla GitHub Pages.
//
// MMT działa w dwóch układach publikacji i grafiki muszą działać w obu:
// 1. Pages z gałęzi (jak Dcd/MtcWork): strona to committed dist/app.html,
//    a oryginalne grafiki leżą w repo w public/assets i src/assets,
//    więc względem dist/ trzeba cofnąć się o jeden poziom (../public, ../src).
// 2. Pages z artefaktu workflow / dev: strona jest w korzeniu, Vite kopiuje
//    public/ do korzenia dist, a plugin w vite.config.ts dokleja src/assets,
//    więc wystarczą ścieżki ./assets i ./src/assets.
//
// Pliki binarne nie są publikowane snapshot-pushem (tylko UTF-8), dlatego
// grafiki wskazujemy na pliki już obecne w repozytorium zamiast na kopie
// w dist/assets.
const inCommittedDist =
  typeof window !== 'undefined' && window.location.pathname.includes('/dist/');

/** Plik z public/, np. publicAsset('assets/venues/pharmacy_hub.jpg'). */
export function publicAsset(path: string): string {
  const clean = path.replace(/^\.?\//, '');
  return inCommittedDist ? `../public/${clean}` : `./${clean}`;
}

/** Plik z src/assets (grafiki produktów importowane wcześniej przez Vite). */
export function srcAsset(path: string): string {
  const clean = path.replace(/^\.?\//, '');
  return inCommittedDist ? `../src/${clean}` : `./src/${clean}`;
}
