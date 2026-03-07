/**
 * Fetches supply-chain-relevant RSS feeds via the existing /api/rss-proxy
 * infrastructure and converts headlines into alert-compatible objects.
 */

const PROFILE_KEY = 'manufacturer-profile';

const rss = (url: string) => `/api/rss-proxy?url=${encodeURIComponent(url)}`;

const SC_FEEDS: { name: string; url: string; category: string }[] = [
  { name: 'Supply Chain Disruption', url: rss('https://news.google.com/rss/search?q=%22supply+chain%22+disruption+when:1d&hl=en-US&gl=US&ceid=US:en'), category: 'logistics' },
  { name: 'Port & Shipping', url: rss('https://news.google.com/rss/search?q=port+congestion+OR+%22shipping+delay%22+OR+%22port+closure%22+when:1d&hl=en-US&gl=US&ceid=US:en'), category: 'logistics' },
  { name: 'Semiconductor', url: rss('https://news.google.com/rss/search?q=semiconductor+shortage+OR+chip+shortage+OR+TSMC+when:1d&hl=en-US&gl=US&ceid=US:en'), category: 'supply_shortage' },
  { name: 'Trade & Sanctions', url: rss('https://news.google.com/rss/search?q=trade+sanctions+OR+tariff+OR+%22export+ban%22+when:1d&hl=en-US&gl=US&ceid=US:en'), category: 'geopolitical' },
  { name: 'Natural Disaster & Manufacturing', url: rss('https://news.google.com/rss/search?q=(earthquake+OR+typhoon+OR+flood+OR+hurricane)+(factory+OR+port+OR+manufacturing)+when:1d&hl=en-US&gl=US&ceid=US:en'), category: 'natural_disaster' },
  { name: 'Freight & Logistics', url: rss('https://news.google.com/rss/search?q=%22freight+rates%22+OR+%22logistics+disruption%22+OR+%22container+shortage%22+when:1d&hl=en-US&gl=US&ceid=US:en'), category: 'logistics' },
  { name: 'Geopolitical Supply Risk', url: rss('https://news.google.com/rss/search?q=%22supply+chain%22+(geopolitical+OR+war+OR+conflict+OR+sanctions)+when:1d&hl=en-US&gl=US&ceid=US:en'), category: 'geopolitical' },
  { name: 'Commodities & Raw Materials', url: rss('https://news.google.com/rss/search?q=(%22raw+materials%22+OR+%22commodity+prices%22+OR+lithium+OR+%22rare+earth%22)+(shortage+OR+surge+OR+crisis)+when:2d&hl=en-US&gl=US&ceid=US:en'), category: 'supply_shortage' },
  { name: 'Cyber & Infrastructure', url: rss('https://news.google.com/rss/search?q=(cyberattack+OR+ransomware+OR+%22power+outage%22)+(port+OR+factory+OR+manufacturer)+when:2d&hl=en-US&gl=US&ceid=US:en'), category: 'cyber' },
  { name: 'Labor & Strikes', url: rss('https://news.google.com/rss/search?q=(strike+OR+%22labor+dispute%22+OR+%22worker+shortage%22)+(factory+OR+port+OR+warehouse)+when:2d&hl=en-US&gl=US&ceid=US:en'), category: 'labor' },
];

const COUNTRY_KEYWORDS: Record<string, string[]> = {
  US: ['united states', 'u.s.', 'american', 'us port', 'us factory', 'washington', 'california', 'texas', 'new york'],
  CN: ['china', 'chinese', 'beijing', 'shanghai', 'shenzhen', 'guangdong', 'yangtze'],
  TW: ['taiwan', 'taiwanese', 'tsmc', 'hsinchu', 'kaohsiung'],
  JP: ['japan', 'japanese', 'tokyo', 'osaka', 'nikkei'],
  KR: ['south korea', 'korean', 'seoul', 'samsung', 'sk hynix', 'busan'],
  DE: ['germany', 'german', 'berlin', 'munich', 'volkswagen', 'bmw', 'rhine'],
  GB: ['uk', 'britain', 'british', 'london', 'felixstowe', 'southampton'],
  FR: ['france', 'french', 'paris', 'marseille'],
  IT: ['italy', 'italian', 'rome', 'milan', 'genoa'],
  IN: ['india', 'indian', 'mumbai', 'delhi', 'chennai', 'bangalore'],
  VN: ['vietnam', 'vietnamese', 'hanoi', 'ho chi minh'],
  TH: ['thailand', 'thai', 'bangkok', 'laem chabang'],
  MY: ['malaysia', 'malaysian', 'penang', 'kuala lumpur'],
  ID: ['indonesia', 'indonesian', 'jakarta', 'surabaya'],
  PH: ['philippines', 'filipino', 'manila', 'cebu'],
  SG: ['singapore', 'singaporean'],
  BD: ['bangladesh', 'bangladeshi', 'dhaka', 'chittagong'],
  BR: ['brazil', 'brazilian', 'santos', 'são paulo'],
  MX: ['mexico', 'mexican', 'juarez', 'monterrey', 'tijuana', 'laredo'],
  AU: ['australia', 'australian', 'sydney', 'melbourne'],
  NL: ['netherlands', 'dutch', 'rotterdam', 'amsterdam'],
  SA: ['saudi', 'riyadh', 'jeddah'],
  AE: ['uae', 'dubai', 'abu dhabi', 'emirates'],
  TR: ['turkey', 'turkish', 'istanbul', 'ankara'],
  EG: ['egypt', 'egyptian', 'suez', 'cairo'],
  ZA: ['south africa', 'johannesburg', 'cape town', 'durban', 'eskom'],
  PL: ['poland', 'polish', 'gdansk', 'warsaw'],
  CZ: ['czech', 'prague'],
  RO: ['romania', 'romanian', 'bucharest'],
  SE: ['sweden', 'swedish', 'stockholm', 'gothenburg'],
  CH: ['switzerland', 'swiss', 'basel', 'zurich'],
  CA: ['canada', 'canadian', 'vancouver', 'toronto', 'montreal'],
  AR: ['argentina', 'argentine', 'buenos aires'],
  CL: ['chile', 'chilean', 'santiago', 'valparaiso'],
  CO: ['colombia', 'colombian', 'bogota', 'cartagena'],
  RU: ['russia', 'russian', 'moscow'],
  UA: ['ukraine', 'ukrainian', 'kyiv', 'odesa'],
  NG: ['nigeria', 'nigerian', 'lagos'],
  KE: ['kenya', 'kenyan', 'mombasa', 'nairobi'],
  IL: ['israel', 'israeli', 'tel aviv', 'haifa'],
  NZ: ['new zealand', 'auckland', 'wellington'],
  BE: ['belgium', 'belgian', 'antwerp', 'brussels'],
  AT: ['austria', 'austrian', 'vienna'],
  ET: ['ethiopia', 'ethiopian', 'addis ababa'],
};

const SEVERITY_KEYWORDS: Record<string, string[]> = {
  critical: ['catastroph', 'devastating', 'emergency', 'collapse', 'war breaks'],
  high: ['crisis', 'severe', 'halt', 'suspend', 'embargo', 'ransomware', 'critical'],
  medium: ['major', 'significant', 'surge', 'shortage', 'disruption', 'strike', 'sanctions', 'attack', 'delay'],
  low: ['increase', 'concern', 'risk', 'warning', 'impact', 'challenge', 'slow', 'potential', 'monitor', 'stable', 'gradual', 'minor', 'slight'],
};

const SOURCE_TYPE_MAP: Record<string, string> = {
  logistics: 'Reuters',
  supply_shortage: 'Bloomberg',
  geopolitical: 'Financial Times',
  natural_disaster: 'Associated Press',
  cyber: 'Reuters',
  labor: 'BBC News',
  financial: 'Wall Street Journal',
};

export interface RssAlert {
  id: string;
  title: string;
  message: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  countries: string[];
  source: string;
  category: string;
  timestamp: string;
  link?: string;
}

function extractCountries(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const [code, keywords] of Object.entries(COUNTRY_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        found.push(code);
        break;
      }
    }
  }
  return found;
}

function classifySeverity(text: string): 'critical' | 'high' | 'medium' | 'low' {
  const lower = text.toLowerCase();
  for (const [sev, keywords] of Object.entries(SEVERITY_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) return sev as 'critical' | 'high' | 'medium' | 'low';
    }
  }
  return 'medium';
}

function getProfileCountries(): Set<string> {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return new Set();
    const p = JSON.parse(raw);
    const src: string[] = p.sourceCountries ?? [];
    const dst: string[] = p.destinationCountries ?? [];
    return new Set([...src, ...dst]);
  } catch { return new Set(); }
}

function parseFeedXml(xml: string, feedName: string, category: string): RssAlert[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  const items = doc.querySelectorAll('item');
  const alerts: RssAlert[] = [];

  items.forEach((item, i) => {
    if (i >= 15) return;
    const title = item.querySelector('title')?.textContent?.trim() ?? '';
    const link = item.querySelector('link')?.textContent?.trim() ?? '';
    const pubDate = item.querySelector('pubDate')?.textContent?.trim() ?? '';
    const description = item.querySelector('description')?.textContent?.trim() ?? '';

    if (!title) return;

    const fullText = `${title} ${description}`;
    const countries = extractCountries(fullText);
    const severity = classifySeverity(fullText);

    alerts.push({
      id: `RSS-${btoa(link || title).slice(0, 12)}-${i}`,
      title: title.length > 120 ? title.slice(0, 117) + '...' : title,
      message: description.replace(/<[^>]*>/g, '').slice(0, 250),
      severity,
      countries,
      source: SOURCE_TYPE_MAP[category] ?? 'Reuters',
      category,
      timestamp: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      link,
    });
  });

  return alerts;
}

async function fetchFeedWithRetry(feed: { name: string; url: string; category: string }): Promise<RssAlert[]> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(feed.url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) {
        if (attempt === 0) {
          await new Promise(r => setTimeout(r, 2000));
          continue;
        }
        return [];
      }
      const xml = await res.text();
      return parseFeedXml(xml, feed.name, feed.category);
    } catch {
      if (attempt === 0) {
        await new Promise(r => setTimeout(r, 2000));
        continue;
      }
    }
  }
  return [];
}

let _cachedAlerts: RssAlert[] = [];
let _lastFetch = 0;
const CACHE_TTL = 5 * 60 * 1000;

export async function fetchSupplyChainNews(): Promise<RssAlert[]> {
  if (Date.now() - _lastFetch < CACHE_TTL && _cachedAlerts.length > 0) {
    return _cachedAlerts;
  }

  const results = await Promise.allSettled(SC_FEEDS.map(f => fetchFeedWithRetry(f)));
  const allAlerts: RssAlert[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled') allAlerts.push(...r.value);
  }

  if (allAlerts.length === 0 && _cachedAlerts.length > 0) {
    return _cachedAlerts;
  }

  allAlerts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const seen = new Set<string>();
  const deduped: RssAlert[] = [];
  for (const a of allAlerts) {
    const key = a.title.toLowerCase().slice(0, 60);
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(a);
    }
  }

  _cachedAlerts = deduped.slice(0, 100);
  _lastFetch = Date.now();
  return _cachedAlerts;
}

export async function fetchFilteredSupplyChainNews(): Promise<RssAlert[]> {
  const all = await fetchSupplyChainNews();
  const profileCountries = getProfileCountries();

  if (profileCountries.size === 0) return all;

  return all.filter(a => {
    if (a.countries.length === 0) return true;
    return a.countries.some(c => profileCountries.has(c));
  });
}
