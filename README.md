# Pörssisähkö nyt

Selkeä sivu, joka näyttää pörssisähkön hinnan Suomessa tänään ja huomenna (15 min tai 1 h tarkkuudella).

- `index.html` – sivu. Lukee hinnat viereisestä `data.json`-tiedostosta.
- `scripts/fetch.mjs` – hakee hinnat porssisahko.net-rajapinnasta (varalla spot-hinta.fi) ja kirjoittaa `data.json`:n.
- `.github/workflows/prices.yml` – ajaa haun tunnin välein ja 10 minuutin välein klo 11–14 UTC, jolloin huomisen hinnat julkaistaan.

Hintarajapinnat eivät salli kutsuja suoraan selaimesta (CORS), siksi haku tehdään GitHub Actionsissa.
Sivu julkaistaan GitHub Pagesilla `main`-haaran juuresta.
