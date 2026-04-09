import { ExternalLink, MapPin } from "lucide-react";

const SOURCE = {
  "Hacker News":    { color: "#F97316", bg: "rgba(249,115,22,0.12)",  label: "HN"      },
  "Reddit":         { color: "#E11D48", bg: "rgba(225,29,72,0.12)",   label: "Reddit"  },
  "SMB Deal Hunter":{ color: "#38BDF8", bg: "rgba(56,189,248,0.12)",  label: "SMB"     },
};

const INDUSTRY = {
  "Accounting / Bookkeeping": { color: "#A855F7", bg: "rgba(168,85,247,0.12)" },
  "B2B Services":             { color: "#38BDF8", bg: "rgba(56,189,248,0.12)" },
  "Distribution":             { color: "#F59E0B", bg: "rgba(245,158,11,0.12)" },
  "Service-based":            { color: "#22C55E", bg: "rgba(34,197,94,0.12)"  },
  "Other":                    { color: "#6B7280", bg: "rgba(107,114,128,0.12)"},
};

const FIT = {
  5: { color: "#22C55E", stars: "★★★★★" },
  4: { color: "#86EFAC", stars: "★★★★☆" },
  3: { color: "#EAB308", stars: "★★★☆☆" },
  2: { color: "#F97316", stars: "★★☆☆☆" },
  1: { color: "#EF4444", stars: "★☆☆☆☆" },
};

export default function DealCard({ deal }) {
  const src = SOURCE[deal.source] || { color: "#6B7280", bg: "rgba(107,114,128,0.10)", label: deal.source };
  const ind = INDUSTRY[deal.industry] || INDUSTRY["Other"];
  const fit = FIT[deal.fit_score];

  return (
    <div
      style={{
        background: "#12132A",
        border: "1px solid #1E2040",
        borderRadius: 12,
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        transition: "border-color 0.2s, transform 0.15s",
        cursor: "default",
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = "#2E3060"; e.currentTarget.style.transform = "translateY(-1px)"; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = "#1E2040"; e.currentTarget.style.transform = "none"; }}
    >
      {/* Top row: source badge + fit score */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{
          fontSize: 10, fontWeight: 700, letterSpacing: "0.06em",
          padding: "2px 8px", borderRadius: 99,
          background: src.bg, color: src.color,
        }}>
          {src.label}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {deal.is_ma === 1 && (
            <span style={{
              display: "flex", alignItems: "center", gap: 3,
              fontSize: 10, color: "#60A5FA", fontWeight: 600,
            }}>
              <MapPin size={9} /> MA
            </span>
          )}
          {fit && (
            <span style={{ fontSize: 11, color: fit.color, fontWeight: 700 }}>
              {fit.stars}
            </span>
          )}
        </div>
      </div>

      {/* Title */}
      <a
        href={deal.url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          fontSize: 13, fontWeight: 600, color: "#E8ECF8",
          textDecoration: "none", lineHeight: 1.45,
          display: "flex", alignItems: "flex-start", gap: 4,
          transition: "color 0.15s",
        }}
        onMouseEnter={e => { e.currentTarget.style.color = "#A78BFA"; }}
        onMouseLeave={e => { e.currentTarget.style.color = "#E8ECF8"; }}
      >
        <span style={{
          display: "-webkit-box", WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical", overflow: "hidden",
        }}>
          {deal.title}
        </span>
        <ExternalLink size={10} style={{ flexShrink: 0, marginTop: 3, opacity: 0.5 }} />
      </a>

      {/* Snippet */}
      {deal.snippet && (
        <p style={{
          fontSize: 11, color: "#9CA3AF", lineHeight: 1.6, margin: 0,
          display: "-webkit-box", WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical", overflow: "hidden",
        }}>
          {deal.snippet}
        </p>
      )}

      {/* Footer */}
      <div style={{
        display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6,
        paddingTop: 4, borderTop: "1px solid #1E2040",
      }}>
        {deal.industry && deal.industry !== "Other" && (
          <span style={{
            fontSize: 10, padding: "2px 8px", borderRadius: 99,
            background: ind.bg, color: ind.color, fontWeight: 600,
          }}>
            {deal.industry}
          </span>
        )}
        {deal.asking_price && (
          <span style={{ fontSize: 10, color: "#EAB308", fontWeight: 600 }}>
            {deal.asking_price}
          </span>
        )}
        <span style={{ fontSize: 10, color: "#374151", marginLeft: "auto" }}>
          {deal.first_seen?.slice(0, 10)}
        </span>
      </div>

      {/* Fit reason */}
      {deal.fit_reason && (
        <p style={{
          fontSize: 10, color: "#9CA3AF", fontStyle: "italic",
          margin: 0, lineHeight: 1.5,
          borderTop: "1px solid #1E2040", paddingTop: 8,
        }}>
          {deal.fit_reason}
        </p>
      )}
    </div>
  );
}
