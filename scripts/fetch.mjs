// Fetches Finnish spot prices (c/kWh incl. VAT, 15 min) and writes data.json for the page.
import { writeFile, readFile } from 'node:fs/promises';

const sources = [
  ['https://api.porssisahko.net/v2/latest-prices.json',
    j => j.prices.map(x => ({ t: x.startDate, p: +x.price }))],
  ['https://api.spot-hinta.fi/TodayAndDayForward?region=FI&priceResolution=15',
    j => j.map(x => ({ t: new Date(x.DateTime).toISOString(), p: +(x.PriceWithTax * 100).toFixed(3) }))],
];

let prices, source, lastErr;
for (const [url, parse] of sources) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'porssisahko-page' } });
    if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
    prices = parse(await r.json()).filter(x => x.t && Number.isFinite(x.p)).sort((a, b) => a.t.localeCompare(b.t));
    if (!prices.length) throw new Error(`${url}: empty`);
    source = url; break;
  } catch (e) { lastErr = e; console.error(String(e)); }
}
if (!prices) throw lastErr;

const body = JSON.stringify({ source, prices });
let old = '';
try { old = JSON.stringify((({ source, prices }) => ({ source, prices }))(JSON.parse(await readFile('data.json', 'utf8')))); } catch {}
if (old === body) { console.log('No change'); process.exit(0); }
await writeFile('data.json', JSON.stringify({ updated: new Date().toISOString(), source, prices }) + '\n');
console.log(`Wrote ${prices.length} prices from ${source}`);
