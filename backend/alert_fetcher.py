"""
Live supply-chain alert pipeline:
  RSS feeds -> dedup -> classify (Gemini with keyword fallback) -> in-memory alert store
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import re
import uuid
from datetime import datetime, timezone
from typing import Any

import feedparser
from google import genai

logger = logging.getLogger("alert_fetcher")

# ---------------------------------------------------------------------------
# Curated supply-chain RSS feeds
# ---------------------------------------------------------------------------

SUPPLY_CHAIN_FEEDS: list[dict[str, str]] = [
    {
        "name": "Supply Chain Disruption",
        "url": "https://news.google.com/rss/search?q=%22supply+chain%22+disruption+when:1d&hl=en-US&gl=US&ceid=US:en",
        "category": "logistics",
    },
    {
        "name": "Port & Shipping Delays",
        "url": "https://news.google.com/rss/search?q=port+congestion+OR+%22shipping+delay%22+OR+%22port+closure%22+when:1d&hl=en-US&gl=US&ceid=US:en",
        "category": "logistics",
    },
    {
        "name": "Semiconductor Shortage",
        "url": "https://news.google.com/rss/search?q=semiconductor+shortage+OR+chip+shortage+OR+TSMC+when:1d&hl=en-US&gl=US&ceid=US:en",
        "category": "supply_shortage",
    },
    {
        "name": "Trade & Sanctions",
        "url": "https://news.google.com/rss/search?q=trade+sanctions+OR+tariff+OR+%22export+ban%22+when:1d&hl=en-US&gl=US&ceid=US:en",
        "category": "geopolitical",
    },
    {
        "name": "Natural Disaster & Manufacturing",
        "url": "https://news.google.com/rss/search?q=(earthquake+OR+typhoon+OR+flood+OR+hurricane)+AND+(factory+OR+port+OR+manufacturing)+when:1d&hl=en-US&gl=US&ceid=US:en",
        "category": "natural_disaster",
    },
    {
        "name": "Freight & Logistics",
        "url": "https://news.google.com/rss/search?q=%22freight+rates%22+OR+%22logistics+disruption%22+OR+%22container+shortage%22+when:1d&hl=en-US&gl=US&ceid=US:en",
        "category": "logistics",
    },
    {
        "name": "Supply Chain Dive",
        "url": "https://www.supplychaindive.com/feeds/news/",
        "category": "logistics",
    },
    {
        "name": "Geopolitical Supply Risk",
        "url": "https://news.google.com/rss/search?q=%22supply+chain%22+AND+(geopolitical+OR+war+OR+conflict+OR+sanctions)+when:1d&hl=en-US&gl=US&ceid=US:en",
        "category": "geopolitical",
    },
    {
        "name": "Raw Materials & Commodities",
        "url": "https://news.google.com/rss/search?q=(%22raw+materials%22+OR+%22commodity+prices%22+OR+lithium+OR+%22rare+earth%22)+AND+(shortage+OR+surge+OR+crisis)+when:2d&hl=en-US&gl=US&ceid=US:en",
        "category": "supply_shortage",
    },
    {
        "name": "Cyber & Infrastructure",
        "url": "https://news.google.com/rss/search?q=(cyberattack+OR+ransomware+OR+%22power+outage%22)+AND+(port+OR+factory+OR+manufacturer)+when:2d&hl=en-US&gl=US&ceid=US:en",
        "category": "cyber",
    },
]

MAX_ALERTS = 200
FETCH_INTERVAL_SECONDS = 5 * 60  # 5 minutes
MAX_HEADLINES_PER_BATCH = 25

# ---------------------------------------------------------------------------
# In-memory alert store
# ---------------------------------------------------------------------------

live_alerts: list[dict[str, Any]] = []
_seen_hashes: set[str] = set()


def _headline_hash(title: str, link: str) -> str:
    return hashlib.sha256(f"{title}|{link}".encode()).hexdigest()[:16]


# ---------------------------------------------------------------------------
# Keyword-based fallback classifier (no Gemini needed)
# ---------------------------------------------------------------------------

COUNTRY_KEYWORDS: dict[str, list[str]] = {
    "US": ["united states", "u.s.", "american", "us port", "us factory", "washington", "california", "texas", "new york"],
    "CN": ["china", "chinese", "beijing", "shanghai", "shenzhen", "guangdong", "yangtze"],
    "TW": ["taiwan", "taiwanese", "tsmc", "hsinchu", "kaohsiung"],
    "JP": ["japan", "japanese", "tokyo", "osaka", "nikkei"],
    "KR": ["south korea", "korean", "seoul", "samsung", "sk hynix", "busan"],
    "DE": ["germany", "german", "berlin", "munich", "volkswagen", "bmw", "rhine"],
    "GB": ["uk", "britain", "british", "london", "felixstowe", "southampton"],
    "FR": ["france", "french", "paris", "marseille"],
    "IT": ["italy", "italian", "rome", "milan", "genoa"],
    "IN": ["india", "indian", "mumbai", "delhi", "chennai", "bangalore"],
    "VN": ["vietnam", "vietnamese", "hanoi", "ho chi minh"],
    "TH": ["thailand", "thai", "bangkok", "laem chabang"],
    "MY": ["malaysia", "malaysian", "penang", "kuala lumpur"],
    "ID": ["indonesia", "indonesian", "jakarta", "surabaya"],
    "PH": ["philippines", "filipino", "manila", "cebu"],
    "SG": ["singapore", "singaporean"],
    "BD": ["bangladesh", "bangladeshi", "dhaka", "chittagong"],
    "BR": ["brazil", "brazilian", "santos"],
    "MX": ["mexico", "mexican", "juarez", "monterrey", "tijuana", "laredo"],
    "AU": ["australia", "australian", "sydney", "melbourne"],
    "NL": ["netherlands", "dutch", "rotterdam", "amsterdam"],
    "SA": ["saudi", "riyadh", "jeddah"],
    "AE": ["uae", "dubai", "abu dhabi", "emirates"],
    "TR": ["turkey", "turkish", "istanbul", "ankara"],
    "EG": ["egypt", "egyptian", "suez", "cairo"],
    "ZA": ["south africa", "johannesburg", "cape town", "durban", "eskom"],
    "PL": ["poland", "polish", "gdansk", "warsaw"],
    "CZ": ["czech", "prague"],
    "RO": ["romania", "romanian", "bucharest"],
    "SE": ["sweden", "swedish", "stockholm", "gothenburg"],
    "CH": ["switzerland", "swiss", "basel", "zurich"],
    "CA": ["canada", "canadian", "vancouver", "toronto", "montreal"],
    "AR": ["argentina", "argentine", "buenos aires"],
    "CL": ["chile", "chilean", "santiago", "valparaiso"],
    "CO": ["colombia", "colombian", "bogota", "cartagena"],
    "RU": ["russia", "russian", "moscow"],
    "UA": ["ukraine", "ukrainian", "kyiv", "odesa"],
    "NG": ["nigeria", "nigerian", "lagos"],
    "KE": ["kenya", "kenyan", "mombasa", "nairobi"],
    "IL": ["israel", "israeli", "tel aviv", "haifa"],
    "NZ": ["new zealand", "auckland", "wellington"],
    "BE": ["belgium", "belgian", "antwerp", "brussels"],
    "AT": ["austria", "austrian", "vienna"],
    "ET": ["ethiopia", "ethiopian", "addis ababa"],
}

SEVERITY_KEYWORDS: dict[str, list[str]] = {
    "critical": ["catastroph", "devastating", "emergency", "collapse", "war breaks"],
    "high": ["crisis", "severe", "halt", "suspend", "embargo", "ransomware", "critical"],
    "medium": ["major", "significant", "surge", "shortage", "disruption", "strike", "sanctions", "attack", "delay"],
    "low": ["increase", "concern", "risk", "warning", "impact", "challenge", "slow", "potential", "monitor", "stable", "gradual", "minor", "slight"],
}

SOURCE_TYPE_MAP: dict[str, str] = {
    "logistics": "Reuters",
    "supply_shortage": "Bloomberg",
    "geopolitical": "Financial Times",
    "natural_disaster": "Associated Press",
    "cyber": "Reuters",
    "labor": "BBC News",
    "financial": "Wall Street Journal",
}


def _extract_countries(text: str) -> list[str]:
    lower = text.lower()
    found: list[str] = []
    for code, keywords in COUNTRY_KEYWORDS.items():
        for kw in keywords:
            if kw in lower:
                found.append(code)
                break
    return found


def _classify_severity(text: str) -> str:
    lower = text.lower()
    for sev, keywords in SEVERITY_KEYWORDS.items():
        for kw in keywords:
            if kw in lower:
                return sev
    return "medium"


def classify_with_keywords(headlines: list[dict[str, str]]) -> list[dict[str, Any]]:
    """Keyword-based classification — always works, no API needed."""
    results: list[dict[str, Any]] = []
    for h in headlines:
        title = h.get("title", "")
        full_text = f"{title} {h.get('description', '')}"
        feed_category = h.get("category", "logistics")

        countries = _extract_countries(full_text)
        severity = _classify_severity(full_text)
        source_type = SOURCE_TYPE_MAP.get(feed_category, "News Monitor")

        results.append({
            "relevant": True,
            "title": title[:80] if len(title) > 80 else title,
            "summary": title,
            "severity": severity,
            "countries": countries,
            "category": feed_category,
            "source_type": source_type,
        })
    return results


# ---------------------------------------------------------------------------
# Gemini classification (premium path)
# ---------------------------------------------------------------------------

CLASSIFY_PROMPT = """\
You are a supply-chain intelligence analyst. Analyze the following news headlines and classify each one for supply-chain impact.

For EACH headline, return a JSON object with these fields:
- "index": the headline number (starting at 1)
- "relevant": boolean — is this relevant to manufacturing supply chains?
- "title": a concise alert title (max 80 chars)
- "summary": 1-2 sentence summary of the supply chain impact
- "severity": one of "critical", "high", "medium", "low"
- "countries": array of ISO 3166-1 alpha-2 country codes affected (e.g. ["CN", "US", "DE"])
- "category": one of "natural_disaster", "geopolitical", "logistics", "supply_shortage", "cyber", "labor", "financial", "regulatory"
- "source_type": one of "Reuters", "Bloomberg", "Financial Times", "Associated Press", "Wall Street Journal", "BBC News", "CNBC", "Nikkei Asia"

Return ONLY a JSON array of objects. Omit headlines where relevant=false.

Headlines:
{headlines}
"""


async def classify_headlines_gemini(headlines: list[dict[str, str]]) -> list[dict[str, Any]] | None:
    """Send a batch of headlines to Gemini. Returns None on failure (so caller can fallback)."""
    api_key = os.environ.get("GOOGLE_API_KEY", "")
    if not api_key:
        logger.warning("GOOGLE_API_KEY not set — skipping Gemini classification")
        return None

    numbered = "\n".join(
        f"{i+1}. [{h['source']}] {h['title']}"
        for i, h in enumerate(headlines)
    )
    prompt = CLASSIFY_PROMPT.replace("{headlines}", numbered)

    for attempt in range(2):
        try:
            client = genai.Client(api_key=api_key)
            response = await asyncio.to_thread(
                client.models.generate_content,
                model="gemini-2.5-flash",
                contents=prompt,
            )
            text = response.text.strip()
            if text.startswith("```"):
                text = re.sub(r"^```\w*\n?", "", text)
                text = re.sub(r"\n?```$", "", text)

            results = json.loads(text)
            if isinstance(results, dict) and "alerts" in results:
                results = results["alerts"]
            if not isinstance(results, list):
                logger.warning("Gemini returned non-list: %s", type(results))
                return None
            logger.info("Gemini classified %d headlines successfully", len(results))
            return results
        except Exception as e:
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                if attempt < 1:
                    logger.warning("Rate limited (attempt %d/2), retrying in 10s", attempt + 1)
                    await asyncio.sleep(10)
                    continue
                logger.warning("Gemini rate limited — falling back to keyword classification")
                return None
            logger.error("Gemini classification failed: %s", e)
            return None

    return None


# ---------------------------------------------------------------------------
# RSS fetching
# ---------------------------------------------------------------------------

async def fetch_feed(feed: dict[str, str]) -> list[dict[str, str]]:
    """Fetch a single RSS feed and return raw headline dicts."""
    try:
        parsed = await asyncio.to_thread(feedparser.parse, feed["url"])
        items = []
        for entry in parsed.entries[:10]:
            title = getattr(entry, "title", "").strip()
            link = getattr(entry, "link", "").strip()
            pub = getattr(entry, "published", "")
            desc = getattr(entry, "summary", "").strip()
            if not title:
                continue
            items.append({
                "title": title,
                "link": link,
                "published": pub,
                "description": desc,
                "source": feed["name"],
                "category": feed.get("category", "logistics"),
            })
        return items
    except Exception as e:
        logger.warning("Failed to fetch feed %s: %s", feed["name"], e)
        return []


async def fetch_all_feeds() -> list[dict[str, str]]:
    """Fetch all feeds concurrently and return deduplicated headlines."""
    tasks = [fetch_feed(f) for f in SUPPLY_CHAIN_FEEDS]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    all_items: list[dict[str, str]] = []
    for r in results:
        if isinstance(r, list):
            all_items.extend(r)
    return all_items


# ---------------------------------------------------------------------------
# Main pipeline
# ---------------------------------------------------------------------------

async def run_pipeline_once() -> int:
    """Fetch feeds, classify (Gemini or keyword fallback), store new alerts."""
    raw_items = await fetch_all_feeds()
    if not raw_items:
        logger.info("No RSS items fetched")
        return 0

    logger.info("Fetched %d total RSS items across %d feeds", len(raw_items), len(SUPPLY_CHAIN_FEEDS))

    new_items = []
    for item in raw_items:
        h = _headline_hash(item["title"], item.get("link", ""))
        if h not in _seen_hashes:
            _seen_hashes.add(h)
            new_items.append(item)

    if not new_items:
        logger.info("No new headlines after dedup (%d already seen)", len(_seen_hashes))
        return 0

    batch = new_items[:MAX_HEADLINES_PER_BATCH]
    logger.info("Processing %d new headlines", len(batch))

    # Try Gemini first, fall back to keywords if it fails
    classified = await classify_headlines_gemini(batch)
    used_gemini = classified is not None
    if classified is None:
        logger.info("Using keyword-based classification as fallback")
        classified = classify_with_keywords(batch)

    added = 0
    for item in classified:
        if not item.get("relevant", True):
            continue
        alert = {
            "id": f"LIVE-{uuid.uuid4().hex[:8].upper()}",
            "title": item.get("title", "Supply Chain Alert"),
            "message": item.get("summary", ""),
            "severity": item.get("severity", "medium"),
            "countries": item.get("countries", []),
            "region": "",
            "source": item.get("source_type", "News Monitor"),
            "category": item.get("category", "logistics"),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "classified_by": "gemini" if used_gemini else "keywords",
        }
        live_alerts.insert(0, alert)
        added += 1

    while len(live_alerts) > MAX_ALERTS:
        live_alerts.pop()

    logger.info("Added %d live alerts via %s (total: %d)", added, "Gemini" if used_gemini else "keywords", len(live_alerts))
    return added


async def alert_fetch_loop() -> None:
    """Background loop — runs pipeline on an interval."""
    logger.info("Alert fetcher starting (interval: %ds)", FETCH_INTERVAL_SECONDS)
    try:
        await run_pipeline_once()
    except Exception as e:
        logger.error("Initial pipeline run failed: %s", e)

    while True:
        await asyncio.sleep(FETCH_INTERVAL_SECONDS)
        try:
            await run_pipeline_once()
        except Exception as e:
            logger.error("Pipeline run failed: %s", e)


def get_live_alerts() -> list[dict[str, Any]]:
    """Return the current in-memory alert list (newest first)."""
    return list(live_alerts)
