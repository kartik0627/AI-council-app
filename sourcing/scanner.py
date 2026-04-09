"""
Off-Market Business Acquisition Deal Scanner
=============================================
Scans Hacker News, Reddit, Indie Hackers, broker websites, and generates
IBBA outreach emails for off-market MA business acquisitions.

Run:
    python scanner.py [--days 30] [--output html|json|both]

Sources:
    1. Hacker News (Algolia API — free, no auth)
    2. Reddit r/entrepreneur, r/smallbusiness (JSON API — free)
    3. Indie Hackers acquisition/exit discussions
    4. MA broker listing sites (5 sites from IBBA CSV)
    5. IBBA broker outreach email drafts
"""

import asyncio
import csv
import json
import argparse
from datetime import datetime, timedelta
from pathlib import Path

import httpx
from bs4 import BeautifulSoup
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).parent
IBBA_CSV = BASE_DIR.parent / "massachusetts_ibba_brokers.csv"
OUTPUT_DIR = BASE_DIR / "output"
OUTPUT_DIR.mkdir(exist_ok=True)

# ── Buyer criteria (edit these to match your profile) ─────────────────────────
CRITERIA = {
    "revenue_min":       500_000,   # $500K ARR minimum
    "revenue_max":     5_000_000,   # $5M ARR maximum
    "ebitda_multiple_max": 5,        # Max 5× EBITDA
    "geography":       "Massachusetts",
    "sectors":         [
        "SaaS", "B2B software", "professional services",
        "HVAC", "plumbing", "trades", "home services",
        "accounting", "CPA firm", "managed services",
    ],
    "sba_eligible":    True,
}

# ── HN search signals ─────────────────────────────────────────────────────────
HN_QUERIES = [
    "selling my saas",
    "looking for acquirer",
    "bootstrapped profitable exit",
    "acquired small SaaS",
    "thinking about selling my business",
    "SaaS acquisition opportunity",
    "indie hacker exit",
]

# ── Reddit subreddits + search terms ─────────────────────────────────────────
REDDIT_SEARCHES = [
    ("entrepreneur",   "selling my business"),
    ("entrepreneur",   "acquired my saas"),
    ("smallbusiness",  "thinking about selling"),
    ("smallbusiness",  "business for sale massachusetts"),
    ("SaaS",           "acquisition exit"),
    ("indiehackers",   "selling exit"),
]

# ── Broker sites from IBBA CSV ────────────────────────────────────────────────
BROKER_SITES = [
    {
        "name":     "New England Business Sales",
        "listings_url": "https://newenglandbusinesssales.com/businesses-for-sale/",
        "selectors": [".listing-summary", ".listing", "article.post"],
        "title_sel": ["h2", "h3", ".listing-title"],
        "price_sel": [".price", ".asking-price", ".listing-price"],
    },
    {
        "name":     "Murphy Business Sales MA",
        "listings_url": "https://murphybusiness.com/ma/buy-a-business/",
        "selectors": [".listing-card", ".business-item", ".entry"],
        "title_sel": ["h2", "h3", ".listing-name"],
        "price_sel": [".price", ".asking-price"],
    },
    {
        "name":     "First Choice Business Brokers Boston",
        "listings_url": "https://boston.fcbb.com/businesses-for-sale?location=Massachusetts&sort=FeaturedLocalBusinesses",
        "selectors": [".listing-row", ".listing-card", ".business"],
        "title_sel": ["h2", "h3", ".business-name"],
        "price_sel": [".asking-price", ".price"],
    },
    {
        "name":     "Synergy Business Brokers MA",
        "listings_url": "https://synergybb.com/businesses-for-sale/massachusetts/",
        "selectors": [".listing", ".business-card", "article"],
        "title_sel": ["h2", "h3"],
        "price_sel": [".price", ".asking"],
    },
    {
        "name":     "Archstone Business Brokers MA",
        "listings_url": "https://www.archstonebrokers.com/locations-we-serve/massachusetts",
        "selectors": [".listing", "article", ".business-listing"],
        "title_sel": ["h2", "h3", ".title"],
        "price_sel": [".price"],
    },
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                  "AppleWebKit/537.36 (KHTML, like Gecko) "
                  "Chrome/124.0.0.0 Safari/537.36",
    "Accept-Language": "en-US,en;q=0.9",
}


# ══════════════════════════════════════════════════════════════════════════════
# SOURCE 1: Hacker News via Algolia API
# ══════════════════════════════════════════════════════════════════════════════

async def scan_hacker_news(client: httpx.AsyncClient, days: int = 30) -> list[dict]:
    print("  Scanning Hacker News...")
    deals = []
    cutoff = int((datetime.now() - timedelta(days=days)).timestamp())

    for query in HN_QUERIES:
        try:
            resp = await client.get(
                "https://hn.algolia.com/api/v1/search",
                params={
                    "query": query,
                    "tags": "story",
                    "numericFilters": f"created_at_i>{cutoff}",
                    "hitsPerPage": 8,
                },
                timeout=10,
            )
            resp.raise_for_status()
            for hit in resp.json().get("hits", []):
                deals.append({
                    "source":    "Hacker News",
                    "title":     hit.get("title", "(no title)"),
                    "url":       hit.get("url") or f"https://news.ycombinator.com/item?id={hit['objectID']}",
                    "hn_url":    f"https://news.ycombinator.com/item?id={hit['objectID']}",
                    "points":    hit.get("points", 0),
                    "comments":  hit.get("num_comments", 0),
                    "date":      hit.get("created_at", "")[:10],
                    "signal":    query,
                    "author":    hit.get("author", ""),
                    "snippet":   (hit.get("story_text") or "")[:200],
                })
        except Exception as e:
            print(f"    HN error for '{query}': {e}")

    # Deduplicate by HN URL
    seen, unique = set(), []
    for d in deals:
        key = d["hn_url"]
        if key not in seen:
            seen.add(key)
            unique.append(d)

    print(f"    → {len(unique)} unique HN hits")
    return unique


# ══════════════════════════════════════════════════════════════════════════════
# SOURCE 2: Reddit (free JSON API, no auth)
# ══════════════════════════════════════════════════════════════════════════════

async def scan_reddit(client: httpx.AsyncClient, days: int = 30) -> list[dict]:
    print("  Scanning Reddit...")
    deals = []
    cutoff = datetime.now() - timedelta(days=days)

    for subreddit, query in REDDIT_SEARCHES:
        try:
            resp = await client.get(
                f"https://www.reddit.com/r/{subreddit}/search.json",
                params={"q": query, "sort": "new", "limit": 10, "restrict_sr": 1},
                timeout=10,
                headers={**HEADERS, "Accept": "application/json"},
            )
            resp.raise_for_status()
            data = resp.json()
            for post in data.get("data", {}).get("children", []):
                p = post["data"]
                created = datetime.fromtimestamp(p.get("created_utc", 0))
                if created < cutoff:
                    continue
                deals.append({
                    "source":   f"Reddit r/{subreddit}",
                    "title":    p.get("title", ""),
                    "url":      f"https://reddit.com{p.get('permalink', '')}",
                    "points":   p.get("score", 0),
                    "comments": p.get("num_comments", 0),
                    "date":     created.strftime("%Y-%m-%d"),
                    "signal":   query,
                    "author":   p.get("author", ""),
                    "snippet":  (p.get("selftext") or "")[:200],
                })
        except Exception as e:
            print(f"    Reddit error for r/{subreddit} '{query}': {e}")
        await asyncio.sleep(0.5)  # be polite to Reddit

    seen, unique = set(), []
    for d in deals:
        if d["url"] not in seen:
            seen.add(d["url"])
            unique.append(d)

    print(f"    → {len(unique)} unique Reddit posts")
    return unique


# ══════════════════════════════════════════════════════════════════════════════
# SOURCE 3: Indie Hackers (public search)
# ══════════════════════════════════════════════════════════════════════════════

IH_SEARCHES = [
    "selling",
    "acquired",
    "exit",
    "for sale",
]

async def scan_indie_hackers(client: httpx.AsyncClient) -> list[dict]:
    print("  Scanning Indie Hackers...")
    deals = []
    # IH posts endpoint (public, no auth)
    for term in IH_SEARCHES:
        try:
            resp = await client.get(
                "https://www.indiehackers.com/api/firestore/posts",
                params={
                    "orderBy": "createdAt",
                    "limit": 20,
                    "group": "acquisition",
                },
                timeout=10,
                headers=HEADERS,
            )
            # IH API format varies — parse gracefully
            if resp.status_code == 200:
                data = resp.json()
                posts = data if isinstance(data, list) else data.get("posts", [])
                for post in posts:
                    title = post.get("title", "") or post.get("rawTitle", "")
                    if not any(t in title.lower() for t in ["sell", "acqui", "exit", "sale"]):
                        continue
                    deals.append({
                        "source":  "Indie Hackers",
                        "title":   title,
                        "url":     f"https://www.indiehackers.com/post/{post.get('slug', '')}",
                        "points":  post.get("votes", 0),
                        "comments": post.get("commentCount", 0),
                        "date":    "",
                        "signal":  term,
                        "author":  post.get("userId", ""),
                        "snippet": (post.get("body") or "")[:200],
                    })
        except Exception:
            pass  # IH API is undocumented; gracefully skip

    # Fallback: scrape IH acquisition group page
    try:
        resp = await client.get(
            "https://www.indiehackers.com/group/acquisitions",
            timeout=10,
            headers=HEADERS,
        )
        if resp.status_code == 200:
            soup = BeautifulSoup(resp.text, "html.parser")
            for post_el in soup.select(".feed-item, .post-item, article")[:20]:
                title_el = post_el.select_one("h2, h3, .post-title, .title")
                link_el  = post_el.select_one("a[href]")
                if title_el and link_el:
                    href = link_el["href"]
                    full_url = href if href.startswith("http") else f"https://www.indiehackers.com{href}"
                    deals.append({
                        "source":  "Indie Hackers",
                        "title":   title_el.get_text(strip=True),
                        "url":     full_url,
                        "points":  0,
                        "comments": 0,
                        "date":    "",
                        "signal":  "acquisitions group",
                        "author":  "",
                        "snippet": "",
                    })
    except Exception as e:
        print(f"    IH scrape error: {e}")

    seen, unique = set(), []
    for d in deals:
        if d["url"] not in seen:
            seen.add(d["url"])
            unique.append(d)

    print(f"    → {len(unique)} Indie Hackers posts")
    return unique


# ══════════════════════════════════════════════════════════════════════════════
# SOURCE 4: Broker website scrapers
# ══════════════════════════════════════════════════════════════════════════════

def _extract_text(el, selectors: list[str]) -> str:
    for sel in selectors:
        found = el.select_one(sel)
        if found:
            return found.get_text(strip=True)
    return el.get_text(strip=True)[:80]


async def scrape_broker_site(client: httpx.AsyncClient, site: dict) -> list[dict]:
    name = site["name"]
    url  = site["listings_url"]
    listings = []
    try:
        resp = await client.get(url, timeout=15, headers=HEADERS, follow_redirects=True)
        if resp.status_code != 200:
            print(f"    {name}: HTTP {resp.status_code}")
            return listings

        soup = BeautifulSoup(resp.text, "html.parser")

        # Try each selector until we find listings
        cards = []
        for sel in site["selectors"]:
            cards = soup.select(sel)
            if len(cards) >= 2:
                break

        if not cards:
            # Fallback: grab all links that look like listings
            for a in soup.find_all("a", href=True):
                href = a["href"]
                text = a.get_text(strip=True)
                if len(text) > 20 and any(kw in text.lower() for kw in
                   ["business", "revenue", "price", "asking", "ebitda", "gross"]):
                    full_url = href if href.startswith("http") else url.rstrip("/") + "/" + href.lstrip("/")
                    listings.append({
                        "source":   name,
                        "title":    text[:100],
                        "url":      full_url,
                        "price":    "",
                        "date":     datetime.now().strftime("%Y-%m-%d"),
                        "snippet":  "",
                        "signal":   "broker listing",
                        "author":   name,
                        "points":   0,
                        "comments": 0,
                    })
            if listings:
                print(f"    {name}: {len(listings)} listings (fallback link scan)")
            else:
                print(f"    {name}: 0 listings found (likely JS-rendered)")
            return listings[:15]

        for card in cards[:20]:
            title = _extract_text(card, site["title_sel"])
            price = _extract_text(card, site["price_sel"]) if site.get("price_sel") else ""
            link_el = card.select_one("a[href]")
            href = link_el["href"] if link_el else url
            full_url = href if href.startswith("http") else url.rstrip("/") + "/" + href.lstrip("/")

            if len(title) < 5:
                continue
            listings.append({
                "source":   name,
                "title":    title[:120],
                "url":      full_url,
                "price":    price[:60] if price else "",
                "date":     datetime.now().strftime("%Y-%m-%d"),
                "snippet":  "",
                "signal":   "broker listing",
                "author":   name,
                "points":   0,
                "comments": 0,
            })
        print(f"    {name}: {len(listings)} listings")
    except Exception as e:
        print(f"    {name}: error — {e}")
    return listings


async def scan_broker_sites(client: httpx.AsyncClient) -> list[dict]:
    print("  Scanning broker websites...")
    tasks = [scrape_broker_site(client, site) for site in BROKER_SITES]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    all_listings = []
    for r in results:
        if isinstance(r, list):
            all_listings.extend(r)
    print(f"    → {len(all_listings)} total broker listings")
    return all_listings


# ══════════════════════════════════════════════════════════════════════════════
# SOURCE 5: IBBA broker outreach list + email drafts
# ══════════════════════════════════════════════════════════════════════════════

def load_ibba_brokers() -> list[dict]:
    brokers = []
    if not IBBA_CSV.exists():
        print(f"  IBBA CSV not found at {IBBA_CSV}")
        return brokers
    with open(IBBA_CSV, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            name = (row.get("Name") or "").strip()
            email = (row.get("Email") or "").strip()
            company = (row.get("Company") or "").strip()
            phone = (row.get("Phone") or "").strip()
            status = (row.get("Status") or "").strip()
            if name and email:
                brokers.append({
                    "name":    name,
                    "company": company,
                    "phone":   phone,
                    "email":   email.lower(),
                    "status":  status,
                })
    print(f"  Loaded {len(brokers)} IBBA brokers from CSV")
    return brokers


def draft_outreach_email(broker: dict) -> str:
    first = broker["name"].split()[0].title()
    already_connected = bool(broker.get("status"))
    if already_connected:
        subject = f"Following up — off-market acquisition search (SBA-ready buyer)"
        body = f"""Hi {first},

Following up on our previous conversation. I wanted to stay on your radar as I continue my active search for an acquisition in Massachusetts.

Quick reminder of my criteria:
• Revenue: $500K–$5M
• Sectors: B2B software, SaaS, professional services, skilled trades (HVAC/plumbing)
• Geography: Massachusetts (prefer Greater Boston, Metro West, South Shore)
• Structure: SBA 7(a) preferred, clean balance sheet
• Timeline: Ready to close within 90 days of finding the right deal

If anything has crossed your desk that hasn't hit the market yet, I'd love to hear about it — even early-stage opportunities. I move quickly and can provide proof of funds and a signed NDA same day.

Thanks again for your time.

Best,
[Your Name]
[Phone]
[Email]"""
    else:
        subject = f"Off-market acquisition search — SBA-ready buyer, $500K–$5M revenue"
        body = f"""Hi {first},

My name is [Your Name] and I'm an SBA-qualified buyer actively searching for an off-market acquisition in Massachusetts.

I was referred to {broker['company']} through the IBBA network and wanted to introduce myself directly.

What I'm looking for:
• Revenue: $500K–$5M (profitable, positive EBITDA)
• Sectors: B2B software / SaaS, professional services, skilled trades (HVAC, plumbing, home services)
• Geography: Massachusetts — Greater Boston to Worcester corridor
• Structure: SBA 7(a) or clean seller-financed deal
• Timeline: 60–90 days close

I'm a serious buyer with SBA pre-qualification, proof of funds, and an attorney on retainer. I'd love to know if you have any listings that haven't hit the public market yet, or if you're aware of owners in these sectors who are considering an exit in the next 12 months.

Happy to jump on a quick call. Thank you for your time.

Best regards,
[Your Name]
[Phone] | [Email]"""

    return f"SUBJECT: {subject}\n\n{body}"


# ══════════════════════════════════════════════════════════════════════════════
# REPORT GENERATOR (HTML)
# ══════════════════════════════════════════════════════════════════════════════

def _source_color(source: str) -> str:
    if "Hacker News" in source:  return "#ff6600"
    if "Reddit"     in source:   return "#ff4500"
    if "Indie"      in source:   return "#0070f3"
    if "broker"     in source.lower() or source in [s["name"] for s in BROKER_SITES]:
        return "#22c55e"
    return "#8b5cf6"


def generate_html_report(
    all_deals: list[dict],
    brokers: list[dict],
    days: int,
    run_at: str,
) -> str:
    by_source: dict[str, list[dict]] = {}
    for d in all_deals:
        by_source.setdefault(d["source"], []).append(d)

    source_sections = ""
    for source, items in by_source.items():
        color = _source_color(source)
        cards = ""
        for item in items:
            price_html = (
                f'<span class="price">{item.get("price", "")}</span>'
                if item.get("price") else ""
            )
            snippet = item.get("snippet", "")
            snippet_html = f'<p class="snippet">{snippet[:180]}{"…" if len(snippet) > 180 else ""}</p>' if snippet else ""
            meta = f'<span class="meta">{item.get("date","")}</span>'
            if item.get("points"):
                meta += f' · <span class="meta">▲ {item["points"]}</span>'
            if item.get("comments"):
                meta += f' · <span class="meta">💬 {item["comments"]}</span>'
            if item.get("author"):
                meta += f' · <span class="meta">@{item["author"]}</span>'

            cards += f"""
            <div class="card">
              <a href="{item['url']}" target="_blank" class="card-title">{item.get('title','')}</a>
              {price_html}
              {meta}
              {snippet_html}
              <span class="signal-tag">{item.get('signal','')}</span>
            </div>"""

        source_sections += f"""
        <section class="source-section">
          <h2 style="border-left:4px solid {color}; padding-left:12px; color:{color}">
            {source}
            <span class="count-badge">{len(items)}</span>
          </h2>
          <div class="card-grid">{cards}</div>
        </section>"""

    # Broker table
    broker_rows = ""
    for b in brokers:
        status_class = "status-active" if b["status"] else ""
        broker_rows += f"""
          <tr>
            <td>{b['name']}</td>
            <td>{b['company']}</td>
            <td><a href="tel:{b['phone']}">{b['phone']}</a></td>
            <td><a href="mailto:{b['email']}">{b['email']}</a></td>
            <td class="{status_class}">{b['status'] or '—'}</td>
          </tr>"""

    total = len(all_deals)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Off-Market Deal Scan — {run_at[:10]}</title>
<style>
  :root {{
    --bg: #0d0d0d; --surface: #161616; --border: #2a2a2a;
    --text: #e8e8e8; --muted: #888; --accent: #a78bfa;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{ background: var(--bg); color: var(--text); font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 14px; line-height: 1.6; }}
  header {{ padding: 40px 48px 24px; border-bottom: 1px solid var(--border); }}
  header h1 {{ font-size: 28px; color: var(--accent); margin-bottom: 6px; }}
  header .meta-row {{ color: var(--muted); font-size: 12px; }}
  .stats {{ display: flex; gap: 32px; padding: 24px 48px; border-bottom: 1px solid var(--border); }}
  .stat {{ }}
  .stat .num {{ font-size: 32px; font-weight: 700; color: var(--accent); }}
  .stat .label {{ font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .08em; }}
  main {{ padding: 32px 48px; max-width: 1400px; }}
  .source-section {{ margin-bottom: 48px; }}
  .source-section h2 {{ font-size: 16px; margin-bottom: 16px; display: flex; align-items: center; gap: 10px; }}
  .count-badge {{ background: #2a2a2a; color: var(--muted); font-size: 11px; padding: 2px 8px; border-radius: 12px; }}
  .card-grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 16px; }}
  .card {{ background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 8px; transition: border-color .15s; }}
  .card:hover {{ border-color: #444; }}
  .card-title {{ color: var(--text); text-decoration: none; font-weight: 600; font-size: 13px; line-height: 1.4; word-break: break-word; }}
  .card-title:hover {{ color: var(--accent); }}
  .price {{ display: inline-block; background: rgba(34,197,94,.15); color: #4ade80; border: 1px solid rgba(34,197,94,.3); font-size: 11px; padding: 2px 8px; border-radius: 6px; font-weight: 700; }}
  .meta {{ color: var(--muted); font-size: 11px; }}
  .snippet {{ color: #aaa; font-size: 12px; line-height: 1.5; }}
  .signal-tag {{ display: inline-block; background: rgba(167,139,250,.1); color: var(--accent); border: 1px solid rgba(167,139,250,.25); font-size: 10px; padding: 1px 6px; border-radius: 4px; text-transform: lowercase; }}

  /* Broker table */
  .broker-section {{ margin-top: 48px; border-top: 1px solid var(--border); padding-top: 32px; }}
  .broker-section h2 {{ font-size: 16px; color: #fbbf24; border-left: 4px solid #fbbf24; padding-left: 12px; margin-bottom: 20px; }}
  table {{ width: 100%; border-collapse: collapse; font-size: 12px; }}
  th {{ text-align: left; padding: 8px 12px; color: var(--muted); border-bottom: 1px solid var(--border); text-transform: uppercase; letter-spacing: .06em; font-size: 10px; }}
  td {{ padding: 10px 12px; border-bottom: 1px solid #1e1e1e; vertical-align: top; }}
  tr:hover td {{ background: rgba(255,255,255,.02); }}
  td a {{ color: #60a5fa; text-decoration: none; }}
  td a:hover {{ text-decoration: underline; }}
  .status-active {{ color: #4ade80; font-size: 11px; }}

  /* Criteria box */
  .criteria {{ background: rgba(167,139,250,.06); border: 1px solid rgba(167,139,250,.2); border-radius: 10px; padding: 20px 24px; margin-bottom: 32px; }}
  .criteria h3 {{ font-size: 13px; color: var(--accent); margin-bottom: 10px; }}
  .criteria ul {{ list-style: none; display: flex; flex-wrap: wrap; gap: 8px; }}
  .criteria ul li {{ background: #1e1e1e; border: 1px solid #333; border-radius: 6px; padding: 4px 10px; font-size: 11px; color: #ccc; }}
</style>
</head>
<body>
<header>
  <h1>⟨ Off-Market Deal Scanner ⟩</h1>
  <div class="meta-row">Generated {run_at} · Last {days} days · {total} signals found</div>
</header>

<div class="stats">
  <div class="stat"><div class="num">{total}</div><div class="label">Total Signals</div></div>
  <div class="stat"><div class="num">{len(by_source)}</div><div class="label">Sources Scanned</div></div>
  <div class="stat"><div class="num">{len(brokers)}</div><div class="label">IBBA Brokers</div></div>
  <div class="stat"><div class="num">{days}</div><div class="label">Day Window</div></div>
</div>

<main>
<div class="criteria">
  <h3>// Buyer Criteria</h3>
  <ul>
    <li>Revenue: ${CRITERIA['revenue_min']:,} – ${CRITERIA['revenue_max']:,}</li>
    <li>Max Multiple: {CRITERIA['ebitda_multiple_max']}× EBITDA</li>
    <li>Geography: {CRITERIA['geography']}</li>
    <li>SBA 7(a) eligible</li>
    {''.join(f'<li>{s}</li>' for s in CRITERIA['sectors'])}
  </ul>
</div>

{source_sections}

<div class="broker-section">
  <h2>IBBA Broker Network — {len(brokers)} Massachusetts Contacts</h2>
  <table>
    <thead>
      <tr><th>Name</th><th>Company</th><th>Phone</th><th>Email</th><th>Status</th></tr>
    </thead>
    <tbody>{broker_rows}</tbody>
  </table>
</div>
</main>
</body>
</html>"""


# ══════════════════════════════════════════════════════════════════════════════
# OUTREACH EMAIL WRITER
# ══════════════════════════════════════════════════════════════════════════════

def write_outreach_emails(brokers: list[dict], output_dir: Path) -> None:
    outreach_dir = output_dir / "outreach"
    outreach_dir.mkdir(exist_ok=True)

    emails = []
    for broker in brokers:
        draft = draft_outreach_email(broker)
        emails.append({
            "to": broker["email"],
            "name": broker["name"],
            "company": broker["company"],
            "draft": draft,
        })

    # Write one combined file
    combined = "\n\n" + ("=" * 80) + "\n\n"
    combined = combined.join(
        f"TO: {e['to']}\nNAME: {e['name']} — {e['company']}\n\n{e['draft']}"
        for e in emails
    )
    (outreach_dir / "ibba_broker_outreach_all.txt").write_text(combined, encoding="utf-8")

    # Write JSON for easy import to email tools
    with open(outreach_dir / "ibba_brokers.json", "w", encoding="utf-8") as f:
        json.dump(emails, f, indent=2, ensure_ascii=False)

    print(f"  Outreach drafts written to {outreach_dir}/")


# ══════════════════════════════════════════════════════════════════════════════
# MAIN
# ══════════════════════════════════════════════════════════════════════════════

async def main(days: int = 30, output_format: str = "both") -> None:
    run_at = datetime.now().strftime("%Y-%m-%d %H:%M")
    date_slug = datetime.now().strftime("%Y-%m-%d")

    print(f"\n{'='*60}")
    print(f"  Off-Market Acquisition Scanner")
    print(f"  {run_at} · window={days}d")
    print(f"{'='*60}\n")

    async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True) as client:

        # Run all scans concurrently
        print("[Phase 1] Running community source scans...")
        hn_deals, reddit_deals, ih_deals = await asyncio.gather(
            scan_hacker_news(client, days),
            scan_reddit(client, days),
            scan_indie_hackers(client),
        )

        print("\n[Phase 2] Scanning broker websites...")
        broker_listings = await scan_broker_sites(client)

    all_deals = hn_deals + reddit_deals + ih_deals + broker_listings
    print(f"\n[Phase 3] Loaded IBBA broker network...")
    brokers = load_ibba_brokers()

    print(f"\n{'='*60}")
    print(f"  TOTAL SIGNALS FOUND: {len(all_deals)}")
    print(f"    Hacker News:   {len(hn_deals)}")
    print(f"    Reddit:        {len(reddit_deals)}")
    print(f"    Indie Hackers: {len(ih_deals)}")
    print(f"    Broker Sites:  {len(broker_listings)}")
    print(f"    IBBA Brokers:  {len(brokers)}")
    print(f"{'='*60}\n")

    # Generate outputs
    if output_format in ("json", "both"):
        json_path = OUTPUT_DIR / f"deals_{date_slug}.json"
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump({"run_at": run_at, "days": days, "deals": all_deals}, f, indent=2)
        print(f"  JSON → {json_path}")

    if output_format in ("html", "both"):
        html = generate_html_report(all_deals, brokers, days, run_at)
        html_path = OUTPUT_DIR / f"report_{date_slug}.html"
        html_path.write_text(html, encoding="utf-8")
        print(f"  HTML → {html_path}")

    print("\n[Phase 4] Generating IBBA outreach email drafts...")
    write_outreach_emails(brokers, OUTPUT_DIR)

    print(f"\n  Done. Open {OUTPUT_DIR}/report_{date_slug}.html to review.\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Off-market acquisition deal scanner")
    parser.add_argument("--days",   type=int, default=30, help="Look-back window in days (default: 30)")
    parser.add_argument("--output", choices=["html", "json", "both"], default="both", help="Output format")
    args = parser.parse_args()
    asyncio.run(main(days=args.days, output_format=args.output))
