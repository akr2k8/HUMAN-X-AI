// Live weather. The answer is written from the numbers by this code, not by the AI, so nothing can be invented.
// Data: MET Norway Locationforecast (CC BY 4.0, commercial use allowed with credit). Places: OpenStreetMap Nominatim.
// Nominatim rules: at most 1 request a second for the whole app, identify the app, credit OpenStreetMap, cache,
// no auto-complete, and be able to switch it off without a code change (set WEATHER=off in Cloudflare).
import type { Source } from './search';

const AGENT = 'AKRGenesis-ORIS/1.0 (https://human-x-ai.akr-genesis0.workers.dev; akr.genesis0@gmail.com)';

// ---------- is this a weather question, and for which place? ----------
const NOT_PLACE = /^(my (place|city|town|area|location|village)|here|outside|the|a|an|this|that|it|today|tomorrow|now|tonight|what|how|which|celsius|fahrenheit|kelvin|(the )?(sun|moon|space|universe|core|earth|mars|venus|jupiter|saturn|mercury|neptune|uranus|pluto))$/;
const TRAILING = /(\s+(today|tonight|tomorrow|now|right now|currently|please|pls|this week|this morning|this evening|like|outside|forecast|report|update))+$/;
const OTHER_LANGUAGE = /(मौसम|കാലാവസ്ഥ|வானிலை|\bmausam\b|\bka+lava+stha\b|\bva+nilai\b)/i;

function tidy(p: string): string {
  const t = p.replace(/[?!.,;:]+$/g, '').trim().replace(TRAILING, '').replace(/^(the city of|city of|the)\s+/, '').trim();
  return !t || NOT_PLACE.test(t) || t.length > 60 || t.split(' ').length > 6 || !/^[\p{L}\p{M} .,'-]+$/u.test(t) ? '' : t;
}

/** null = not a weather question. '' = a weather question without a usable place. */
function placeIn(text: string): string | null {
  if (text.length > 160) return null;
  const t = text.toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ').trim().replace(/[?!.]+$/g, '');
  if (/\b(forecasting|what is (a )?weather$|explain|history|meaning|define|essay|poem|story|code|function|api|app\b|website)\b/.test(t)) return null;
  let m = t.match(/\b(?:weather|wether|wheather|weathr|forecast)\b(?:\s+(?:like|report|update|forecast|today|now|tomorrow|right now|currently))*\s+(?:in|at|for|of|near)\s+(.+)$/)
    || t.match(/\b(?:temperature|temp)\b(?:\s+(?:today|now|tomorrow|right now|currently))*\s+(?:in|at|near)\s+(.+)$/)
    || t.match(/\b(?:will it rain|is it raining|going to rain|chance of rain|how (?:hot|cold) is it)\b.*?\b(?:in|at|near)\s+(.+)$/);
  if (m) return /^(celsius|fahrenheit|kelvin|the sun|space)\b/.test(m[1]) ? null : tidy(m[1]);
  m = t.match(/^(?:(?:please |pls )?(?:check|tell me|show me|what's|whats|what is|how's|hows|how is)(?: the)? )?(.*?)\s*\b(?:weather|wether|wheather)\b(?:\s+(?:like|today|now|tomorrow|tonight|report|forecast|update|right now|outside|please))*$/);
  if (m) return tidy(m[1].replace(/(^|\s)(the|current|today'?s|tomorrow'?s|live)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim());
  if (/\b(will it rain|is it raining)\b/.test(t)) return '';
  return OTHER_LANGUAGE.test(t) ? '' : null;
}

/** Looks at the newest message, and lets a short reply ("Ooty", "and tomorrow?") continue a weather question. */
export function weatherPlace(userMessages: string[]): string | null {
  const last = (userMessages[userMessages.length - 1] || '').trim();
  const direct = placeIn(last);
  if (direct !== null) return direct;
  const before = userMessages.length > 1 ? placeIn(userMessages[userMessages.length - 2]) : null;
  if (before === null) return null;
  const short = last.toLowerCase().replace(/[?!.]+$/g, '');
  if (before && /^(and |what about |how about )?(today|tomorrow|tonight|next days?|this week)$/.test(short)) return before;
  // a short reply after a weather question is the place ("ooty"), so the server answers it, not the AI
  if (short.split(/\s+/).length <= 3 && /^[a-z][a-z .'-]*$/.test(short) && !/^(ok|okay|thanks?|thank you|no|yes|hi|hello|what|who|why|how|when|where|which|tell|show|give|make|can|could|do|does|did|is|are|am|i|my|you|your|please|help|write|solve|explain|never|and|or|but|also|cool|nice|great|good|bad|lol|haha)\b/.test(short)) return tidy(short.replace(/^(in|at) /, '')) || before || null;
  return null;
}

// ---------- the numbers ----------
function sky(code: string | undefined): string {
  if (!code) return '';
  const base = code.replace(/_(day|night|polartwilight)$/, '');
  const known: Record<string, string> = { clearsky: 'clear sky', fair: 'mostly clear', partlycloudy: 'partly cloudy', cloudy: 'cloudy', fog: 'fog' };
  return known[base] ?? base.replace(/^lightss(?=leet|now)/, 'light s').replace(/^light/, 'light ').replace(/^heavy/, 'heavy ').replace('showers', ' showers').replace('andthunder', ' with thunder').replace(/\s+/g, ' ');
}

interface Point {
  time: string;
  data: {
    instant: { details: { air_temperature?: number; relative_humidity?: number; wind_speed?: number } };
    next_1_hours?: { summary?: { symbol_code?: string }; details?: { precipitation_amount?: number } };
    next_6_hours?: { summary?: { symbol_code?: string }; details?: { precipitation_amount?: number } };
  };
}

export function formatWeather(place: string, series: Point[], updatedAt: string, tz: string, now = Date.now()): string | null {
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...o });
  const day = (ms: number) => fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);
  const clock = (ms: number) => fmt({ hour: 'numeric', minute: '2-digit', hour12: true }).format(ms);
  const label = (ms: number) => fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(ms);
  const pts = series.filter((p) => Date.parse(p.time) >= now - 3_600_000 && typeof p.data?.instant?.details?.air_temperature === 'number');
  if (!pts.length) return null;   // only old values: say nothing rather than present them as current
  const cur = [...pts].reverse().find((p) => Date.parse(p.time) <= now) ?? pts[0];
  const d = cur.data.instant.details;
  const nowSky = sky(cur.data.next_1_hours?.summary?.symbol_code ?? cur.data.next_6_hours?.summary?.symbol_code);
  const rain1 = cur.data.next_1_hours?.details?.precipitation_amount;
  const out = [`**Weather in ${place}**`, '', `**Now** (forecast for ${clock(Date.parse(cur.time))}): **${Math.round(d.air_temperature!)} °C**${nowSky ? ', ' + nowSky : ''}`];
  const extra = [d.relative_humidity !== undefined ? `Humidity ${Math.round(d.relative_humidity)}%` : '', d.wind_speed !== undefined ? `Wind ${Math.round(d.wind_speed * 3.6)} km/h` : '', rain1 !== undefined ? `Rain next hour ${rain1} mm` : ''].filter(Boolean);
  if (extra.length) out.push(extra.join(' · '));

  const days: { key: string; at: number; temps: number[]; rain: number; sky: string; noonGap: number }[] = [];
  let covered = 0;
  for (const p of pts) {
    const at = Date.parse(p.time), key = day(at);
    let g = days.find((x) => x.key === key);
    if (!g) { if (days.length === 4) break; g = { key, at, temps: [], rain: 0, sky: '', noonGap: 99 }; days.push(g); }
    g.temps.push(p.data.instant.details.air_temperature!);
    const block = p.data.next_1_hours ? { h: 1, b: p.data.next_1_hours } : p.data.next_6_hours ? { h: 6, b: p.data.next_6_hours } : null;
    if (block && at >= covered) { g.rain += block.b.details?.precipitation_amount ?? 0; covered = at + block.h * 3_600_000; }
    const hour = Number(fmt({ hour: 'numeric', hourCycle: 'h23' }).format(at));
    const code = p.data.next_6_hours?.summary?.symbol_code ?? p.data.next_1_hours?.summary?.symbol_code;
    if (code && Math.abs(hour - 12) < g.noonGap) { g.noonGap = Math.abs(hour - 12); g.sky = sky(code); }
  }
  out.push('', '**Forecast**');
  days.forEach((g, i) => {
    const name = g.key === day(now) ? 'Rest of today' : i <= 1 && g.key === day(now + 86_400_000) ? `Tomorrow (${label(g.at)})` : label(g.at);
    out.push(`- ${name}: ${Math.round(Math.min(...g.temps))} to ${Math.round(Math.max(...g.temps))} °C${g.sky ? ', ' + g.sky : ''}, rain ${Math.round(g.rain * 10) / 10} mm`);
  });
  const up = Date.parse(updatedAt);
  const age = Number.isFinite(up) ? Math.round((now - up) / 3_600_000) : null;
  out.push('', `Source: MET Norway forecast${Number.isFinite(up) ? `, updated ${label(up)} at ${clock(up)}` : ''}. Times are in ${tz}. This is a computer forecast, not a reading from a weather station there.`);
  if (age !== null && age >= 12) out.push(`**Note:** this forecast is about ${age} hours old.`);
  return out.join('\n');
}

export const WEATHER_SOURCES: Source[] = [
  { title: 'MET Norway weather data (CC BY 4.0)', url: 'https://api.met.no/', domain: 'met.no' },
  { title: 'Place search © OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright', domain: 'openstreetmap.org' },
];

export const ASK_PLACE = 'Which city or town? Please write it like this: **weather in Ooty**. I cannot see your location.';

interface Spot { lat: number; lon: number; name: string; state?: string; country?: string; cc?: string }
type Get = (url: string, cacheTtl: number) => Promise<unknown>;
const seen = new Map<string, Spot>();   // places already looked up by this server copy (keeps us gentle on the free services)

async function findPlace(place: string, get: Get): Promise<Spot | null> {
  const q = encodeURIComponent(place);
  const hit = seen.get(place);
  if (hit) return hit;
  let spot: Spot | null = null;
  try {
    const f = (await get(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&q=${q}`, 86400)) as
      { lat: string; lon: string; name?: string; address?: { state?: string; country?: string; country_code?: string } }[];
    if (f[0]) spot = { lat: Number(f[0].lat), lon: Number(f[0].lon), name: f[0].name || place, state: f[0].address?.state, country: f[0].address?.country, cc: f[0].address?.country_code };
  } catch (e) {
    // only when the first service fails: Photon (also OpenStreetMap data), which allows occasional searches
    console.warn('place search failed, trying the second one:', String((e as Error)?.message || e));
    const f = (await get(`https://photon.komoot.io/api/?limit=1&lang=en&q=${q}`, 86400)) as
      { features?: { geometry?: { coordinates?: number[] }; properties?: { name?: string; state?: string; country?: string; countrycode?: string } }[] };
    const x = f.features?.[0], c = x?.geometry?.coordinates;
    if (c) spot = { lat: Number(c[1]), lon: Number(c[0]), name: x.properties?.name || place, state: x.properties?.state, country: x.properties?.country, cc: x.properties?.countrycode?.toLowerCase() };
  }
  if (spot) { if (seen.size >= 500) seen.clear(); seen.set(place, spot); }
  return spot;
}

export async function liveWeather(place: string, userTz: string, fetcher: typeof fetch = fetch): Promise<{ text: string; sources: Source[] }> {
  if (!place) return { text: ASK_PLACE, sources: [] };
  const get = async (url: string, cacheTtl: number) => {
    const r = await fetcher(url, { headers: { 'user-agent': AGENT, 'accept-language': 'en' }, signal: AbortSignal.timeout(8000), cf: { cacheTtl, cacheEverything: true } } as RequestInit);
    if (!r.ok) throw new Error(`${new URL(url).hostname} ${r.status}`);
    return r.json();
  };
  const failed = { text: `I could not get live weather for “${place}” just now, so I will not guess. Please try again in a minute, or check a weather app.`, sources: [] as Source[] };
  try {
    const hit = await findPlace(place, get);
    if (!hit) return { text: `I could not find a place called “${place}”. Please check the spelling, or add the state or country.`, sources: [] };
    const { lat, lon } = hit;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return failed;
    const j = (await get(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`, 600)) as
      { properties?: { meta?: { updated_at?: string }; timeseries?: Point[] } };
    let tz = hit.cc === 'in' ? 'Asia/Kolkata' : userTz || 'Asia/Kolkata';
    try { new Intl.DateTimeFormat('en-GB', { timeZone: tz }); } catch { tz = 'Asia/Kolkata'; }
    const where = [hit.name, hit.state, hit.country].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
    const text = formatWeather(where.replace(/[*_`[\]<>]/g, ''), j.properties?.timeseries ?? [], j.properties?.meta?.updated_at ?? '', tz);
    return text ? { text, sources: WEATHER_SOURCES } : failed;
  } catch (e) {
    console.error('weather failed:', String((e as Error)?.message || e));
    return failed;
  }
}
