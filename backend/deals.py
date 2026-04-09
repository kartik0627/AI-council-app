"""
Off-Market Deal Scanner — FastAPI router
Streams acquisition signals from HN, Reddit, and broker sites via SSE.
"""

import asyncio
import csv
import json
from datetime import datetime, timedelta
from pathlib import Path

import httpx
from bs4 import BeautifulSoup
from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from database import (
    upsert_deal, set_industry, get_deals, get_stats,
    get_top_deals, get_scan_history,
    start_scan_run, finish_scan_run,
)
from tagger import tag_deal

router = APIRouter(prefix="/deals", tags=["deals"])

IBBA_CSV = Path(__file__).parent.parent / "massachusetts_ibba_brokers.csv"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                  "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept-Language": "en-US,en;q=0.9",
}

HN_QUERIES = [
    "selling my business",
    "thinking about selling my company",
    "looking for a buyer",
    "small business for sale massachusetts",
    "owner retiring selling business",
    "business acquisition opportunity",
    "profitable business for sale",
    "established business looking for acquirer",
]

REDDIT_SEARCHES = [
    ("smallbusiness",   "business for sale massachusetts"),
    ("smallbusiness",   "selling my business"),
    ("smallbusiness",   "owner looking to sell retire"),
    ("smallbusiness",   "profitable business acquisition"),
    ("entrepreneur",    "business for sale greater boston"),
    ("entrepreneur",    "small business acquisition opportunity"),
    ("entrepreneur",    "selling established business"),
    ("BostonSocialClub","business for sale"),
]

BROKER_SITES = [
    {
        "name": "New England Business Sales",
        "url":  "https://newenglandbusinesssales.com/businesses-for-sale/",
        "selectors": [".listing-summary", ".listing", "article.post"],
        "title_sel": ["h2", "h3", ".listing-title"],
    },
    {
        "name": "Murphy Business Sales MA",
        "url":  "https://murphybusiness.com/ma/buy-a-business/",
        "selectors": [".listing-card", ".business-item", ".entry"],
        "title_sel": ["h2", "h3"],
    },
    {
        "name": "First Choice Business Brokers Boston",
        "url":  "https://boston.fcbb.com/businesses-for-sale?location=Massachusetts&sort=FeaturedLocalBusinesses",
        "selectors": [".listing-row", ".listing-card", ".business"],
        "title_sel": ["h2", "h3", ".business-name"],
    },
    {
        "name": "Synergy Business Brokers MA",
        "url":  "https://synergybb.com/businesses-for-sale/massachusetts/",
        "selectors": [".listing", ".business-card", "article"],
        "title_sel": ["h2", "h3"],
    },
    {
        "name": "Archstone Business Brokers MA",
        "url":  "https://www.archstonebrokers.com/locations-we-serve/massachusetts",
        "selectors": [".listing", "article", ".business-listing"],
        "title_sel": ["h2", "h3", ".title"],
    },
]


# ── Scanners ──────────────────────────────────────────────────────────────────

async def scan_hn(client: httpx.AsyncClient, days: int) -> list[dict]:
    deals = []
    cutoff = int((datetime.now() - timedelta(days=days)).timestamp())
    seen: set[str] = set()
    for query in HN_QUERIES:
        try:
            resp = await client.get(
                "https://hn.algolia.com/api/v1/search",
                params={"query": query, "tags": "story",
                        "numericFilters": f"created_at_i>{cutoff}", "hitsPerPage": 8},
                timeout=10,
            )
            for hit in resp.json().get("hits", []):
                hn_url = f"https://news.ycombinator.com/item?id={hit['objectID']}"
                if hn_url in seen:
                    continue
                seen.add(hn_url)
                title   = hit.get("title", "(no title)")
                snippet = (hit.get("story_text") or "")[:200]
                deals.append({
                    "source":   "Hacker News",
                    "title":    title,
                    "url":      hit.get("url") or hn_url,
                    "hn_url":   hn_url,
                    "date":     hit.get("created_at", "")[:10],
                    "signal":   query,
                    "author":   hit.get("author", ""),
                    "points":   hit.get("points", 0),
                    "comments": hit.get("num_comments", 0),
                    "snippet":  snippet,
                    "is_ma":    _is_massachusetts(title, snippet, query),
                })
        except Exception:
            pass
    return deals


async def scan_reddit(client: httpx.AsyncClient, days: int) -> list[dict]:
    deals = []
    cutoff = datetime.now() - timedelta(days=days)
    seen: set[str] = set()
    for sub, query in REDDIT_SEARCHES:
        try:
            resp = await client.get(
                f"https://www.reddit.com/r/{sub}/search.json",
                params={"q": query, "sort": "new", "limit": 10, "restrict_sr": 1},
                timeout=10,
                headers={**HEADERS, "Accept": "application/json"},
            )
            for post in resp.json().get("data", {}).get("children", []):
                p = post["data"]
                created = datetime.fromtimestamp(p.get("created_utc", 0))
                if created < cutoff:
                    continue
                url = f"https://reddit.com{p.get('permalink', '')}"
                if url in seen:
                    continue
                seen.add(url)
                title   = p.get("title", "")
                snippet = (p.get("selftext") or "")[:200]
                deals.append({
                    "source":   f"Reddit r/{sub}",
                    "title":    title,
                    "url":      url,
                    "date":     created.strftime("%Y-%m-%d"),
                    "signal":   query,
                    "author":   p.get("author", ""),
                    "points":   p.get("score", 0),
                    "comments": p.get("num_comments", 0),
                    "snippet":  snippet,
                    "is_ma":    _is_massachusetts(title, snippet, query),
                })
        except Exception:
            pass
        await asyncio.sleep(0.4)
    return deals


async def scrape_broker(client: httpx.AsyncClient, site: dict) -> list[dict]:
    listings = []
    try:
        resp = await client.get(site["url"], timeout=15, headers=HEADERS, follow_redirects=True)
        if resp.status_code != 200:
            return listings
        soup = BeautifulSoup(resp.text, "html.parser")
        cards = []
        for sel in site["selectors"]:
            cards = soup.select(sel)
            if len(cards) >= 2:
                break
        if not cards:
            # Fallback: find substantive links
            for a in soup.find_all("a", href=True)[:60]:
                text = a.get_text(strip=True)
                if len(text) > 20 and any(kw in text.lower() for kw in
                        ["business", "revenue", "price", "asking", "ebitda", "gross"]):
                    href = a["href"]
                    full = href if href.startswith("http") else site["url"].rstrip("/") + "/" + href.lstrip("/")
                    listings.append({
                        "source": site["name"], "title": text[:100], "url": full,
                        "date": datetime.now().strftime("%Y-%m-%d"),
                        "signal": "broker listing", "author": site["name"],
                        "points": 0, "comments": 0, "snippet": "", "is_ma": True,
                    })
            return listings[:12]
        for card in cards[:15]:
            title = ""
            for sel in site["title_sel"]:
                el = card.select_one(sel)
                if el:
                    title = el.get_text(strip=True)
                    break
            if not title:
                title = card.get_text(strip=True)[:80]
            link_el = card.select_one("a[href]")
            href = link_el["href"] if link_el else site["url"]
            full = href if href.startswith("http") else site["url"].rstrip("/") + "/" + href.lstrip("/")
            if len(title) < 5:
                continue
            listings.append({
                "source": site["name"], "title": title[:120], "url": full,
                "date": datetime.now().strftime("%Y-%m-%d"),
                "signal": "broker listing", "author": site["name"],
                "points": 0, "comments": 0, "snippet": "", "is_ma": True,
            })
    except Exception:
        pass
    return listings


# ── SMB Deal Hunter ───────────────────────────────────────────────────────────

SMB_LIST_URL = (
    "https://app.smbdealhunter.xyz/v1/datasource/airtable/"
    "81e4d704-ac6c-49c4-9e6c-af13be379ad6/"
    "56c8da36-5f2f-4482-b514-7bce3bfcfedf/"
    "52f68423-8888-45b4-8f3e-b244012f823b/"
    "5fd7bc00-b6d0-48d1-bea9-a3113db85545/data"
)

SMB_HEADERS = {
    "Content-Type": "application/json",
    "Origin": "https://app.smbdealhunter.xyz",
    "softr-page-id": "56c8da36-5f2f-4482-b514-7bce3bfcfedf",
}

MA_KEYWORDS = ["massachusetts", "boston", "metrowest", "worcester", "springfield",
               "cambridge", "newton", "framingham", "lowell", "quincy", " ma,", ", ma"]


def _is_massachusetts(*texts: str) -> bool:
    combined = " ".join(t.lower() for t in texts if t)
    return any(kw in combined for kw in MA_KEYWORDS)


async def scan_smb_deal_hunter(client: httpx.AsyncClient) -> list[dict]:
    """Paginate through SMB Deal Hunter API and return all active listings."""
    deals = []
    offset = None
    today = datetime.now().strftime("%Y-%m-%d")

    while True:
        try:
            body = {
                "options": {"cellFormat": "string", "timeZone": "UTC", "userLocale": "en-US"},
                "pageContext": None,
                "filterCriteria": {},
                "pagingOption": {"offset": offset, "count": 100},
            }
            resp = await client.post(SMB_LIST_URL, json=body, headers=SMB_HEADERS, timeout=20)
            data = resp.json()
            records = data.get("records", [])

            for rec in records:
                f = rec.get("fields", {})
                record_id = rec.get("id", "")
                location = f.get("Location", "")
                title = f.get("Name", "").strip()
                if not title or not record_id:
                    continue

                asking = f.get("Asking Price", "")
                ebitda = f.get("Cash Flow/EBITDA", "")
                industry = f.get("Industry", "")
                date_added = f.get("Date Added", today)
                year_est = f.get("Year Established", "")
                commentary = (f.get("Helen's 2 Cents") or "")[:300]

                snippet_parts = []
                if asking:
                    snippet_parts.append(f"Asking: {asking}")
                if ebitda:
                    snippet_parts.append(f"EBITDA: {ebitda}")
                if industry:
                    snippet_parts.append(f"Industry: {industry}")
                if location:
                    snippet_parts.append(f"Location: {location}")
                if year_est and year_est != "N/A":
                    snippet_parts.append(f"Est: {year_est}")
                if commentary:
                    snippet_parts.append(commentary)

                deals.append({
                    "source": "SMB Deal Hunter",
                    "title": title[:200],
                    "url": f"https://app.smbdealhunter.xyz/item-detail?recordId={record_id}",
                    "date": date_added,
                    "signal": "smb deal hunter listing",
                    "author": "SMB Deal Hunter",
                    "is_ma":  _is_massachusetts(location),
                    "points": 1 if _is_massachusetts(location) else 0,
                    "comments": 0,
                    "snippet": " | ".join(snippet_parts)[:500],
                    "location": location,
                    "asking_price": asking,
                    "ebitda": ebitda,
                    "industry_tag": industry,
                })

            offset = data.get("offset")
            if not offset:
                break

        except Exception:
            break

    return deals


def load_brokers() -> list[dict]:
    brokers = []
    if not IBBA_CSV.exists():
        return brokers
    with open(IBBA_CSV, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            name = (row.get("Name") or "").strip()
            email = (row.get("Email") or "").strip()
            if name and email:
                brokers.append({
                    "name":    name,
                    "company": (row.get("Company") or "").strip(),
                    "phone":   (row.get("Phone") or "").strip(),
                    "email":   email.lower(),
                    "status":  (row.get("Status") or "").strip(),
                })
    return brokers


# ── SSE scan endpoint ─────────────────────────────────────────────────────────

@router.get("/scan")
async def scan_deals(days: int = 30):
    async def event_stream():
        async def send(event: str, data: dict):
            yield f"event: {event}\ndata: {json.dumps(data)}\n\n"

        new_count = 0
        dup_count = 0
        run_id = start_scan_run(days)

        async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True) as client:

            # Phase 1 — HN
            async for chunk in send("phase", {"phase": 1, "label": "Scanning Hacker News..."}):
                yield chunk
            hn_deals = await scan_hn(client, days)
            for d in hn_deals:
                is_new, deal_id = upsert_deal(d, scan_run_id=run_id)
                if is_new:
                    new_count += 1
                    asyncio.create_task(_tag_and_save(deal_id, d))
                    async for chunk in send("deal", {**d, "is_new": True}):
                        yield chunk
                else:
                    dup_count += 1

            # Phase 2 — Reddit
            async for chunk in send("phase", {"phase": 2, "label": "Scanning Reddit..."}):
                yield chunk
            reddit_deals = await scan_reddit(client, days)
            for d in reddit_deals:
                is_new, deal_id = upsert_deal(d, scan_run_id=run_id)
                if is_new:
                    new_count += 1
                    asyncio.create_task(_tag_and_save(deal_id, d))
                    async for chunk in send("deal", {**d, "is_new": True}):
                        yield chunk
                else:
                    dup_count += 1

            # Phase 3 — Broker sites (parallel)
            async for chunk in send("phase", {"phase": 3, "label": "Scanning broker websites..."}):
                yield chunk
            results = await asyncio.gather(
                *[scrape_broker(client, site) for site in BROKER_SITES],
                return_exceptions=True,
            )
            broker_deals = []
            for r in results:
                if isinstance(r, list):
                    broker_deals.extend(r)
                    for d in r:
                        is_new, deal_id = upsert_deal(d, scan_run_id=run_id)
                        if is_new:
                            new_count += 1
                            asyncio.create_task(_tag_and_save(deal_id, d))
                            async for chunk in send("deal", {**d, "is_new": True}):
                                yield chunk
                        else:
                            dup_count += 1

            # Phase 4 — SMB Deal Hunter
            async for chunk in send("phase", {"phase": 4, "label": "Scanning SMB Deal Hunter..."}):
                yield chunk
            smb_deals = await scan_smb_deal_hunter(client)
            for d in smb_deals:
                is_new, deal_id = upsert_deal(d, scan_run_id=run_id)
                if is_new:
                    new_count += 1
                    asyncio.create_task(_tag_and_save(deal_id, d))
                    async for chunk in send("deal", {**d, "is_new": True}):
                        yield chunk
                else:
                    dup_count += 1

        all_deals = hn_deals + reddit_deals + broker_deals + smb_deals
        finish_scan_run(run_id, len(all_deals), new_count, dup_count)

        by_source: dict[str, int] = {}
        for d in all_deals:
            by_source[d["source"]] = by_source.get(d["source"], 0) + 1

        db_stats = get_stats()
        async for chunk in send("summary", {
            "total": len(all_deals),
            "new": new_count,
            "duplicates_skipped": dup_count,
            "by_source": by_source,
            "db_total": db_stats["total"],
        }):
            yield chunk
        async for chunk in send("done", {}):
            yield chunk

    return StreamingResponse(event_stream(), media_type="text/event-stream")


async def _tag_and_save(deal_id: int, deal: dict):
    """Background task: score deal against buyer profile and persist."""
    try:
        industry, fit_score, fit_reason = await tag_deal(
            deal.get("title", ""),
            deal.get("snippet", ""),
            deal.get("source", ""),
        )
        set_industry(deal_id, industry, fit_score, fit_reason)
    except Exception:
        pass


# ── Query endpoints ───────────────────────────────────────────────────────────

@router.get("/massachusetts")
async def massachusetts_deals(fmt: str = "json"):
    """
    Return all Massachusetts deals from DB.
    ?fmt=csv returns a downloadable CSV file.
    ?fmt=json returns JSON (default).
    """
    from database import get_conn
    with get_conn() as conn:
        rows = conn.execute(
            """SELECT title, url, source, snippet, industry, fit_score, fit_reason,
                      deal_date, first_seen, asking_price, ebitda, location
               FROM deals
               WHERE is_ma = 1
               ORDER BY fit_score DESC, first_seen DESC"""
        ).fetchall()

    deals = [dict(r) for r in rows]

    if fmt == "csv":
        import io
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Title", "URL", "Source", "Industry", "Fit Score", "Fit Reason",
                         "Asking Price", "EBITDA", "Location", "Date Found", "Snippet"])
        for d in deals:
            writer.writerow([
                d.get("title", ""), d.get("url", ""), d.get("source", ""),
                d.get("industry", ""), d.get("fit_score", ""), d.get("fit_reason", ""),
                d.get("asking_price", ""), d.get("ebitda", ""), d.get("location", ""),
                d.get("first_seen", "")[:10], d.get("snippet", ""),
            ])
        from fastapi.responses import Response
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=massachusetts_deals.csv"},
        )

    return {"deals": deals, "count": len(deals)}


@router.get("/saved")
async def saved_deals(
    industry: str | None = None,
    source: str | None = None,
    min_fit: int | None = None,
    days: int | None = None,
    limit: int = 200,
):
    """Return stored deals from the local DB with optional filters."""
    deals = get_deals(industry=industry, source=source, min_fit=min_fit, days=days, limit=limit)
    return {"deals": deals, "count": len(deals)}


@router.get("/stats")
async def deal_stats():
    """Return DB summary statistics."""
    return get_stats()


@router.get("/top")
async def top_deals(n: int = 10, hours: int = 24):
    """Return top N deals found in the last `hours` hours, ranked by fit score."""
    deals = get_top_deals(n=n, since_hours=hours)
    return {"deals": deals, "count": len(deals)}


@router.get("/history")
async def scan_history():
    """Return the last 30 scan run records."""
    return {"runs": get_scan_history()}


@router.get("/brokers")
async def get_brokers():
    return {"brokers": load_brokers()}
