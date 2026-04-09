import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { API_BASE } from "@/lib/apiConfig";
import { Download, MapPin, Star, ExternalLink, Trophy } from "lucide-react";

const FIT_COLOR = {
  5: "text-emerald-400",
  4: "text-green-400",
  3: "text-yellow-400",
  2: "text-orange-400",
  1: "text-red-400",
};

const FIT_BG = {
  5: "bg-emerald-500/15",
  4: "bg-green-500/15",
  3: "bg-yellow-500/15",
  2: "bg-orange-500/15",
  1: "bg-red-500/15",
};

function DealRow({ deal, rank }) {
  const fitColor = FIT_COLOR[deal.fit_score] || "text-muted-foreground";
  const fitBg = FIT_BG[deal.fit_score] || "bg-muted/20";

  return (
    <Card className="border-border/40 hover:border-border transition-colors">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {rank !== undefined && (
            <div className={`flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold shrink-0 ${fitBg} ${fitColor}`}>
              {rank === 0 ? <Trophy size={14} /> : `#${rank + 1}`}
            </div>
          )}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <a
                href={deal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-foreground hover:text-primary transition-colors flex items-center gap-1"
              >
                {deal.title}
                <ExternalLink size={11} className="opacity-50 shrink-0" />
              </a>
              {deal.fit_score && (
                <div className={`flex items-center gap-1 text-xs font-bold shrink-0 ${fitColor}`}>
                  <Star size={11} />
                  {deal.fit_score}/5
                </div>
              )}
            </div>

            {deal.snippet && (
              <p className="text-xs text-muted-foreground line-clamp-2">{deal.snippet}</p>
            )}

            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-[11px] text-muted-foreground">{deal.source}</span>
              {deal.is_ma === 1 && (
                <span className="flex items-center gap-0.5 text-[11px] text-blue-400">
                  <MapPin size={10} /> MA
                </span>
              )}
              {deal.industry && deal.industry !== "Other" && (
                <Badge variant="secondary" className="text-[10px] px-2 py-0">
                  {deal.industry}
                </Badge>
              )}
              {deal.asking_price && (
                <span className="text-[11px] text-muted-foreground">{deal.asking_price}</span>
              )}
              {deal.first_seen && (
                <span className="text-[11px] text-muted-foreground ml-auto">
                  {deal.first_seen.slice(0, 10)}
                </span>
              )}
            </div>

            {deal.fit_reason && (
              <p className="text-[11px] text-muted-foreground/70 italic border-t border-border/20 pt-1.5">
                {deal.fit_reason}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ExportPage() {
  const [tab, setTab] = useState("top10");
  const [maDeals, setMaDeals] = useState([]);
  const [topDeals, setTopDeals] = useState([]);
  const [maLoading, setMaLoading] = useState(false);
  const [topLoading, setTopLoading] = useState(false);
  const [topHours, setTopHours] = useState(168); // default 7 days

  useEffect(() => {
    if (tab === "ma" && maDeals.length === 0) {
      setMaLoading(true);
      fetch(`${API_BASE}/deals/massachusetts`)
        .then((r) => r.json())
        .then((d) => { setMaDeals(d.deals || []); setMaLoading(false); })
        .catch(() => setMaLoading(false));
    }
  }, [tab]);

  useEffect(() => {
    if (tab === "top10") {
      setTopLoading(true);
      fetch(`${API_BASE}/deals/top?n=10&hours=${topHours}`)
        .then((r) => r.json())
        .then((d) => { setTopDeals(d.deals || []); setTopLoading(false); })
        .catch(() => setTopLoading(false));
    }
  }, [tab, topHours]);

  function handleExportCSV() {
    window.open(`${API_BASE}/deals/massachusetts?fmt=csv`, "_blank");
  }

  const TABS = [
    { id: "top10", label: "Top 10 MA Deals", icon: Trophy },
    { id: "ma", label: "All MA Deals", icon: MapPin },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Tab bar */}
      <div className="flex items-center gap-1 border-b border-border/50 pb-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === id
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
        <div className="ml-auto">
          <Button onClick={handleExportCSV} variant="outline" size="sm">
            <Download size={13} />
            Export MA CSV
          </Button>
        </div>
      </div>

      {/* Top 10 tab */}
      {tab === "top10" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-foreground">
              Top 10 deals by fit score
            </h2>
            <select
              value={topHours}
              onChange={(e) => setTopHours(Number(e.target.value))}
              className="text-xs bg-secondary/50 border border-border rounded-md px-2 py-1 text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value={24}>Last 24 hours</option>
              <option value={72}>Last 3 days</option>
              <option value={168}>Last 7 days</option>
              <option value={720}>Last 30 days</option>
              <option value={8760}>All time</option>
            </select>
            <span className="text-xs text-muted-foreground ml-auto">
              {topDeals.length} result{topDeals.length !== 1 ? "s" : ""}
            </span>
          </div>

          {topLoading && (
            <div className="text-sm text-muted-foreground py-8 text-center">Loading…</div>
          )}
          {!topLoading && topDeals.length === 0 && (
            <div className="text-sm text-muted-foreground py-8 text-center">
              No scored deals in this window. Try extending the time range or run a scan.
            </div>
          )}
          <div className="space-y-3">
            {topDeals.map((deal, i) => (
              <DealRow key={deal.url || i} deal={deal} rank={i} />
            ))}
          </div>
        </div>
      )}

      {/* All MA deals tab */}
      {tab === "ma" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <MapPin size={14} className="text-blue-400" />
              Massachusetts Deals
            </h2>
            <span className="text-xs text-muted-foreground">
              {maDeals.length} found — sorted by fit score
            </span>
          </div>

          {maLoading && (
            <div className="text-sm text-muted-foreground py-8 text-center">Loading…</div>
          )}
          {!maLoading && maDeals.length === 0 && (
            <div className="text-sm text-muted-foreground py-8 text-center">
              No MA deals yet — run a scan from the Deal Scanner tab.
            </div>
          )}
          <div className="space-y-3">
            {maDeals.map((deal, i) => (
              <DealRow key={deal.url || i} deal={deal} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
