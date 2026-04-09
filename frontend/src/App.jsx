import { useState } from "react";
import CouncilPage from "@/pages/CouncilPage";
import DealsPage from "@/pages/Home";
import ExportPage from "@/pages/Export";

const TABS = [
  { id: "council", label: "AI Council",    emoji: "🎮" },
  { id: "deals",   label: "Deal Scanner",  emoji: "📡" },
  { id: "export",  label: "MA Deals",      emoji: "📍" },
];

const USAGE = [
  { label: "Anthropic usage", color: "#A855F7", dot: "#A855F7", url: "https://console.anthropic.com/settings/usage" },
  { label: "OpenAI usage",    color: "#22C55E", dot: "#22C55E", url: "https://platform.openai.com/usage" },
  { label: "Google usage",    color: "#38BDF8", dot: "#38BDF8", url: "https://console.cloud.google.com/apis/dashboard" },
];

/* ── Circuit decoration ───────────────────────────────────────────────────── */
function CircuitSide({ side }) {
  const isLeft = side === "left";
  const labels = isLeft
    ? ["model_1", "debate", "claude"]
    : ["gpt_4o", "claude", "gemini"];
  const colors = ["#F97316", "#A855F7", "#22C55E", "#38BDF8", "#E11D48"];

  return (
    <div style={{
      position: "fixed",
      top: 0,
      [isLeft ? "left" : "right"]: 0,
      width: 160,
      height: "100vh",
      pointerEvents: "none",
      zIndex: 0,
      overflow: "hidden",
      opacity: 0.55,
    }}>
      <svg width="160" height="100%" viewBox="0 0 160 800" preserveAspectRatio="xMidYMid slice">
        {/* Vertical dashed line */}
        <line
          x1={isLeft ? 100 : 60} y1="0"
          x2={isLeft ? 100 : 60} y2="800"
          stroke="#2E3050" strokeWidth="1" strokeDasharray="4 6"
        />
        {/* Nodes + chips */}
        {[100, 200, 320, 450, 580, 700].map((y, i) => {
          const color = colors[i % colors.length];
          const x = isLeft ? 100 : 60;
          return (
            <g key={y}>
              <circle cx={x} cy={y} r="4" fill={color} opacity="0.8" />
              <circle cx={x} cy={y} r="8" fill="none" stroke={color} strokeWidth="1" opacity="0.3" />
              {/* Horizontal line to chip */}
              <line
                x1={x} y1={y}
                x2={isLeft ? x - 40 : x + 40} y2={y}
                stroke={color} strokeWidth="1" opacity="0.5"
              />
              {/* Chip */}
              <rect
                x={isLeft ? x - 90 : x + 40} y={y - 10}
                width={isLeft ? 50 : 50} height={20}
                rx={4} fill="none" stroke={color} strokeWidth="1" opacity="0.6"
              />
              <text
                x={isLeft ? x - 65 : x + 65} y={y + 4}
                fontSize="8" fill={color} textAnchor="middle" opacity="0.8"
                fontFamily="monospace"
              >
                {labels[i % labels.length]}
              </text>
            </g>
          );
        })}
        {/* Diagonal slash lines */}
        <line x1={isLeft ? 140 : 20} y1="80" x2={isLeft ? 60 : 100} y2="260"
          stroke="white" strokeWidth="1" opacity="0.12" />
        <line x1={isLeft ? 130 : 30} y1="400" x2={isLeft ? 50 : 110} y2="600"
          stroke="white" strokeWidth="1" opacity="0.10" />
        {/* Hexagons */}
        {[{ cx: isLeft ? 30 : 130, cy: 170 }, { cx: isLeft ? 60 : 100, cy: 500 }].map((h, i) => (
          <polygon
            key={i}
            points={[0,1,2,3,4,5].map(n => {
              const a = (Math.PI / 3) * n - Math.PI / 6;
              return `${h.cx + 14 * Math.cos(a)},${h.cy + 14 * Math.sin(a)}`;
            }).join(" ")}
            fill="none" stroke={colors[(i + 2) % colors.length]} strokeWidth="1" opacity="0.4"
          />
        ))}
      </svg>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("council");

  return (
    <div style={{ minHeight: "100vh", background: "#0C0D1A", position: "relative" }}>
      <CircuitSide side="left" />
      <CircuitSide side="right" />

      {/* Nav */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(12,13,26,0.85)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        padding: "10px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        {/* Tab group */}
        <div style={{
          display: "flex", gap: 2,
          background: "rgba(255,255,255,0.05)",
          borderRadius: 10, padding: 3,
          border: "1px solid rgba(255,255,255,0.08)",
        }}>
          {TABS.map(({ id, label, emoji }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                padding: "6px 16px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontSize: 13,
                fontFamily: "inherit",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 6,
                transition: "all 0.15s",
                background: tab === id ? "rgba(255,255,255,0.1)" : "transparent",
                color: tab === id ? "#E8ECF8" : "#6B7280",
              }}
            >
              {emoji} {label}
            </button>
          ))}
        </div>

        {/* Usage indicators */}
        <div style={{ display: "flex", gap: 8 }}>
          {USAGE.map(({ label, color, dot, url }) => (
            <a
              key={label}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "4px 12px",
                borderRadius: 99,
                border: `1px solid ${color}40`,
                background: `${color}10`,
                fontSize: 11,
                fontWeight: 500,
                color,
                textDecoration: "none",
                transition: "background 0.15s, border-color 0.15s",
                cursor: "pointer",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = `${color}20`; e.currentTarget.style.borderColor = `${color}80`; }}
              onMouseLeave={e => { e.currentTarget.style.background = `${color}10`; e.currentTarget.style.borderColor = `${color}40`; }}
            >
              <span style={{
                width: 7, height: 7, borderRadius: "50%",
                background: dot, display: "inline-block",
              }} />
              {label} ↗
            </a>
          ))}
        </div>
      </nav>

      {/* Content */}
      <main style={{ position: "relative", zIndex: 1 }}>
        {tab === "council" && <CouncilPage />}
        {tab === "deals"   && <DealsPage />}
        {tab === "export"  && <ExportPage />}
      </main>
    </div>
  );
}
