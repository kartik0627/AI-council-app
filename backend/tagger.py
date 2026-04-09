"""
Deal scorer and tagger.
Uses Claude Haiku to score each new deal against the buyer's full profile
and assign an industry category. Runs as a background task after DB insert.
"""

import os
import json
import anthropic

BUYER_PROFILE = """
BUYER PROFILE SUMMARY:
- Location: Massachusetts — Greater Boston, MetroWest, and surrounding communities
- Target revenue: $500K–$3M annual revenue
- Deal size: $300K–$2M acquisition price
- Equity: $150K personal capital, SBA 7(a) pre-qualified
- Business model wanted: Semi-absentee, management/staff already in place
- Years established: 5+ years preferred
- EBITDA: $100K+ preferred
- Recurring revenue with long-standing client relationships
- Low customer concentration (no client > 30% of revenue)
- Clean books (reviewed/compiled financials)
- Owner willing to provide transition support
- Target industries: Accounting/bookkeeping, B2B services (commercial cleaning, staffing, IT support),
  distribution (wholesale, regional routes), service-based businesses (home services, trades, professional services)
- Buyer is NOT interested in: pure SaaS, tech startups, restaurants, retail, real estate
"""

INDUSTRIES = [
    "Accounting / Bookkeeping",
    "B2B Services",
    "Distribution",
    "Service-based",
    "Other",
]

SYSTEM = f"""You are a deal scoring assistant for a business acquisition buyer.

{BUYER_PROFILE}

Given a deal listing (title, snippet, source), you will:
1. Assign an industry category from the list
2. Assign a fit_score from 1–5 based on how well it matches the buyer profile:
   5 = Excellent fit — clearly in target industry, MA location signals, established business
   4 = Good fit — likely in target industry, some positive signals
   3 = Possible fit — unclear industry but not excluded, worth reviewing
   2 = Weak fit — probably outside target or missing key signals
   1 = Poor fit — wrong geography, wrong industry (SaaS, restaurant, retail), or irrelevant

Return ONLY valid JSON in this exact format, nothing else:
{{"industry": "<category>", "fit_score": <1-5>, "reason": "<one sentence>"}}"""


async def tag_deal(title: str, snippet: str, source: str) -> tuple[str, int, str]:
    """
    Returns (industry_label, fit_score 1-5, reason).
    Uses claude-haiku for speed and cost efficiency.
    """
    client = anthropic.AsyncAnthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))

    prompt = f"""Title: {title}
Snippet: {snippet or "(none)"}
Source: {source}

Score this deal against the buyer profile."""

    try:
        msg = await client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=120,
            system=SYSTEM,
            messages=[{"role": "user", "content": prompt}],
        )
        raw = msg.content[0].text.strip()
        # Strip markdown code fences if present
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        data = json.loads(raw)
        industry = data.get("industry", "Other")
        if industry not in INDUSTRIES:
            industry = "Other"
        fit_score = max(1, min(5, int(data.get("fit_score", 2))))
        reason = data.get("reason", "")
        return industry, fit_score, reason
    except Exception:
        return "Other", 1, ""
