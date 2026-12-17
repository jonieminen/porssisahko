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

// The API returns a rolling 48 h window, so merge with earlier data to keep today's early hours, and drop anything older than 2 days.
let prev = [];
try { prev = JSON.parse(await readFile('data.json', 'utf8')).prices || []; } catch {}
const keepFrom = new Date(Date.now() - 2 * 864e5).toISOString();
const merged = new Map([...prev, ...prices].filter(x => x.t >= keepFrom).map(x => [new Date(x.t).toISOString(), x.p]));
prices = [...merged].sort((a, b) => a[0].localeCompare(b[0])).map(([t, p]) => ({ t, p }));

if (JSON.stringify(prev) === JSON.stringify(prices)) { console.log('No change'); process.exit(0); }
await writeFile('data.json', JSON.stringify({ updated: new Date().toISOString(), source, prices }) + '\n');
console.log(`Wrote ${prices.length} prices from ${source}`);
