import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";

// ── Model personalities ───────────────────────────────────────────────────────
const MODEL = {
  "Claude":   { color: "#F97316", bg: "rgba(249,115,22,0.12)",  border: "rgba(249,115,22,0.35)",  emoji: "🎭", nickname: "The Dramatic One",    label: "Claude Sonnet 4.6" },
  "GPT-4o":   { color: "#22C55E", bg: "rgba(34,197,94,0.12)",   border: "rgba(34,197,94,0.35)",   emoji: "😎", nickname: "The Know-It-All",     label: "GPT"           },
  "Gemini":   { color: "#38BDF8", bg: "rgba(56,189,248,0.12)",  border: "rgba(56,189,248,0.35)",  emoji: "⚡", nickname: "The Overenthusiast",  label: "Gemini"        },
};

const AGREEMENT = {
  full:     { label: "Unanimous",  color: "#22C55E" },
  majority: { label: "Majority",   color: "#EAB308" },
  partial:  { label: "Split",      color: "#DC2626" },
};

const SUGGESTIONS = [
  "CPA firm vs HVAC company — which is a better acquisition?",
  "What EBITDA multiple is fair for a $2M service business?",
  "Should I use SBA loan or seller financing for my first acquisition?",
  "Commercial cleaning vs distribution — which scales better?",
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function rgb(hex) {
  return `${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)}`;
}

// ── Skeleton bars ─────────────────────────────────────────────────────────────
function Skeletons({ count = 3 }) {
  const widths = ["65%","80%","55%","72%","45%"];
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:8, margin:"16px 0" }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height:10, width:widths[i % widths.length] }}/>
      ))}
    </div>
  );
}

// ── Spinner ───────────────────────────────────────────────────────────────────
function Spinner({ color = "#7C3AED", size = 13 }) {
  return (
    <span style={{
      display:"inline-block", width:size, height:size,
      border:`2px solid rgba(${rgb(color)},0.2)`,
      borderTopColor:color, borderRadius:"50%",
      animation:"spin 0.7s linear infinite", flexShrink:0,
    }}/>
  );
}

// ── Model avatar chip ─────────────────────────────────────────────────────────
function EmojiAvatar({ model, size = 44 }) {
  const m = MODEL[model];
  return (
    <div style={{
      width:size, height:size, borderRadius:12, flexShrink:0,
      background:m.bg, border:`1.5px solid ${m.border}`,
      display:"flex", alignItems:"center", justifyContent:"center",
      fontSize:size * 0.45,
    }}>
      {m.emoji}
    </div>
  );
}

// ── Model card (Phase 1) ──────────────────────────────────────────────────────
function ModelCard({ data, loading }) {
  const name = data?.model ?? loading;
  const m = MODEL[name] ?? { color:"#888", bg:"#1A1C2E", border:"#2A2C45", emoji:"🤖", nickname:"", label:name };
  return (
    <div style={{
      flex:"1 1 0", minWidth:0, width:0,
      background:"#12132A",
      border:`1.5px solid ${m.border}`,
      borderRadius:16, padding:"20px 20px 16px",
      boxShadow:`0 2px 12px rgba(255,255,255,0.04), 0 0 0 0px rgba(${rgb(m.color)},0)`,
      animation: data ? "fadeUp 0.4s ease both" : "none",
    }}>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
        <EmojiAvatar model={name}/>
        <div>
          <div style={{ fontSize:14, fontWeight:700, color:m.color, letterSpacing:"0.02em" }}>
            {m.label}
          </div>
          <div style={{ fontSize:11, color:"#6B7280", fontStyle:"italic", marginTop:2 }}>
            {m.nickname}
          </div>
        </div>
      </div>

      <div style={{ height:1, background:"rgba(255,255,255,0.05)", marginBottom:12 }}/>

      {/* Body */}
      {data?.error ? (
        <p style={{ fontSize:12, color:"#DC2626" }}>Error: {data.error}</p>
      ) : data?.response ? (
        <div className="prose" style={{ color:"#C8D0E8", minWidth:0, wordBreak:"break-word", overflowWrap:"break-word" }}>
          <ReactMarkdown>{data.response}</ReactMarkdown>
        </div>
      ) : (
        <>
          <Skeletons count={3}/>
          <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:12, color:"#6B7280" }}>
            🤔 Thinking hard...
          </div>
        </>
      )}
    </div>
  );
}

// ── Deliberation message ──────────────────────────────────────────────────────
function DelibMsg({ msg, index }) {
  const m = MODEL[msg.model] ?? { color:"#888", emoji:"🤖", label:msg.model };
  return (
    <div style={{
      display:"flex", gap:12, alignItems:"flex-start",
      animation:"fadeUp 0.3s ease both",
      animationDelay:`${index * 50}ms`,
      paddingBottom:16,
      borderBottom:"1px solid rgba(255,255,255,0.05)",
    }}>
      <div style={{
        width:32, height:32, borderRadius:9, flexShrink:0,
        background:`rgba(${rgb(m.color)},0.12)`,
        border:`1px solid rgba(${rgb(m.color)},0.25)`,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:15, marginTop:2,
      }}>
        {m.emoji}
      </div>
      <div style={{ flex:1 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
          <span style={{ fontSize:12, fontWeight:700, color:m.color }}>{m.label}</span>
          <span style={{
            fontSize:10, color:"#6B7280",
            background:"#1A1C2E", border:"1px solid #E2E6EF",
            padding:"1px 8px", borderRadius:99,
          }}>
            Round {msg.round}
          </span>
        </div>
        <div className="prose" style={{ color:"#8892AA" }}>
          <ReactMarkdown>{msg.message}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}

// ── Verdict card (Phase 3) ────────────────────────────────────────────────────
function VerdictCard({ consensus, agreement_level }) {
  const ag = AGREEMENT[agreement_level] ?? AGREEMENT.majority;
  return (
    <div style={{
      background:"#12132A",
      border:`1.5px solid rgba(234,179,8,0.5)`,
      borderRadius:16, padding:"20px 22px",
      boxShadow:"0 2px 12px rgba(255,255,255,0.04)",
      animation:"fadeUp 0.5s ease both",
    }}>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
        <div style={{
          width:44, height:44, borderRadius:12,
          background:"rgba(234,179,8,0.12)", border:"1.5px solid rgba(234,179,8,0.3)",
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:20,
        }}>
          🔨
        </div>
        <div>
          <div style={{ fontSize:14, fontWeight:800, color:"#EAB308", letterSpacing:"0.08em" }}>
            THE VERDICT
          </div>
          <div style={{ fontSize:11, color:"#6B7280", fontStyle:"italic", marginTop:2 }}>
            The Council has spoken
          </div>
        </div>
        {consensus && (
          <div style={{
            marginLeft:"auto", fontSize:10, fontWeight:700,
            padding:"3px 10px", borderRadius:99,
            background:`rgba(${rgb(ag.color)},0.12)`,
            border:`1px solid rgba(${rgb(ag.color)},0.3)`,
            color:ag.color, letterSpacing:"0.06em", textTransform:"uppercase",
          }}>
            {ag.label}
          </div>
        )}
      </div>

      <div style={{ height:1, background:"rgba(255,255,255,0.05)", marginBottom:14 }}/>

      {consensus ? (
        <div className="prose" style={{ color:"#E8ECF8", fontSize:13.5 }}>
          <ReactMarkdown>{consensus}</ReactMarkdown>
        </div>
      ) : (
        <>
          <Skeletons count={2}/>
          <div style={{ fontSize:12, color:"#6B7280", display:"flex", alignItems:"center", gap:8 }}>
            ⚖️ Deliberating final verdict...
          </div>
        </>
      )}
    </div>
  );
}

// ── Deliberation section wrapper ──────────────────────────────────────────────
function DebateSection({ deliberation, rounds, active }) {
  return (
    <div style={{
      background:"#12132A",
      border:"1.5px solid rgba(255,255,255,0.06)",
      borderRadius:16, padding:"20px 22px",
      boxShadow:"0 2px 12px rgba(255,255,255,0.05)",
      animation:"fadeUp 0.3s ease both",
    }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
        <div style={{
          width:32, height:32, borderRadius:9,
          background:"rgba(124,58,237,0.1)", border:"1px solid rgba(124,58,237,0.2)",
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:15,
        }}>💬</div>
        <div>
          <div style={{ fontSize:12, fontWeight:700, color:"#7C3AED", letterSpacing:"0.06em" }}>
            THE DEBATE
          </div>
          <div style={{ fontSize:10, color:"#6B7280", fontStyle:"italic" }}>
            {rounds} round{rounds > 1 ? "s" : ""} of deliberation
          </div>
        </div>
        {active && <span style={{ marginLeft:"auto" }}><Spinner/></span>}
      </div>
      <div style={{ height:1, background:"rgba(255,255,255,0.05)", marginBottom:16 }}/>
      <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
        {deliberation.map((msg, i) => <DelibMsg key={i} msg={msg} index={i}/>)}
        {active && deliberation.length === 0 && (
          <div style={{ fontSize:12, color:"#6B7280", display:"flex", gap:8, alignItems:"center" }}>
            <Spinner/> Models are debating...
          </div>
        )}
      </div>
    </div>
  );
}

// ── Background decorations ────────────────────────────────────────────────────
function BackgroundDecor() {
  return (
    <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:0, overflow:"hidden" }}>

      {/* ── LEFT SIDE ── */}
      <svg style={{ position:"absolute", left:0, top:0, height:"100%", width:220, opacity:1 }}
        viewBox="0 0 220 900" preserveAspectRatio="xMinYMin slice">

        {/* Vertical dotted rail */}
        <line x1="40" y1="60" x2="40" y2="840" stroke="#C5CDE8" strokeWidth="1.5" strokeDasharray="4 8"/>

        {/* Nodes on rail */}
        {[120,240,360,480,600,720].map((y,i) => (
          <g key={i}>
            <circle cx="40" cy={y} r="5" fill="none" stroke={["#7C3AED","#38BDF8","#22C55E","#F97316","#7C3AED","#38BDF8"][i]} strokeWidth="1.5" opacity="0.9"/>
            <circle cx="40" cy={y} r="2.5" fill={["#7C3AED","#38BDF8","#22C55E","#F97316","#7C3AED","#38BDF8"][i]} opacity="1"/>
            <line x1="40" y1={y} x2={60 + (i % 2) * 20} y2={y} stroke={["#7C3AED","#38BDF8","#22C55E","#F97316","#7C3AED","#38BDF8"][i]} strokeWidth="1.5" opacity="0.6"/>
            <rect x={60 + (i % 2) * 20} y={y - 7} width={30 + (i % 3) * 14} height="14" rx="4"
              fill={`rgba(${["155,143,255","56,189,248","34,197,94","249,115,22","155,143,255","56,189,248"][i]},0.08)`}
              stroke={["#7C3AED","#38BDF8","#22C55E","#F97316","#7C3AED","#38BDF8"][i]} strokeWidth="1.5" opacity="0.55"/>
          </g>
        ))}

        {/* Big ring top-left */}
        <circle cx="0" cy="180" r="130" fill="none" stroke="#7C3AED" strokeWidth="1.5" opacity="0.2"/>
        <circle cx="0" cy="180" r="90"  fill="none" stroke="#7C3AED" strokeWidth="1"   opacity="0.12"/>

        {/* Corner bracket */}
        <path d="M 10 20 L 10 55 L 45 55" fill="none" stroke="#7C3AED" strokeWidth="2" opacity="0.6" strokeLinecap="round"/>

        {/* Scattered dots */}
        {[[90,90],[150,200],[80,320],[170,440],[100,550],[160,660],[85,770]].map(([x,y],i) => (
          <circle key={i} cx={x} cy={y} r="2.5" fill="#7C3AED" opacity={0.25 + (i % 3) * 0.1}/>
        ))}

        {/* Hexagons */}
        <path d="M 135 155 L 150 146 L 165 155 L 165 173 L 150 182 L 135 173 Z"
          fill="rgba(56,189,248,0.06)" stroke="#38BDF8" strokeWidth="1.5" opacity="0.45"/>
        <path d="M 95 395 L 108 387 L 121 395 L 121 411 L 108 419 L 95 411 Z"
          fill="rgba(34,197,94,0.06)" stroke="#22C55E" strokeWidth="1.5" opacity="0.45"/>

        {/* Diagonal grid lines */}
        <line x1="60" y1="0"   x2="220" y2="300" stroke="#D0D8EF" strokeWidth="1.5"/>
        <line x1="0"  y1="200" x2="180" y2="600" stroke="#D0D8EF" strokeWidth="1.5"/>

        {/* Bottom ring */}
        <circle cx="60" cy="880" r="80" fill="none" stroke="#F97316" strokeWidth="1.5" opacity="0.2"/>

        {/* Floating label tags */}
        {[["#7C3AED","#F5F0FF", 72, 285, "model_1"],["#38BDF8","#EFF6FF", 100, 505, "debate"],["#22C55E","#F0FFF4", 68, 695, "verdict"]].map(([c,bg,x,y,t],i) => (
          <g key={i} opacity="0.75">
            <rect x={x} y={y} width={t.length*7.5+14} height="20" rx="5" fill={bg} stroke={c} strokeWidth="1.5"/>
            <text x={x+7} y={y+14} fontSize="9.5" fill={c} fontFamily="monospace" fontWeight="600">{t}</text>
          </g>
        ))}
      </svg>

      {/* ── RIGHT SIDE ── */}
      <svg style={{ position:"absolute", right:0, top:0, height:"100%", width:220, opacity:1 }}
        viewBox="0 0 220 900" preserveAspectRatio="xMaxYMin slice">

        {/* Vertical dotted rail */}
        <line x1="180" y1="60" x2="180" y2="840" stroke="#C5CDE8" strokeWidth="1.5" strokeDasharray="4 8"/>

        {/* Nodes on rail */}
        {[150,270,390,510,630,750].map((y,i) => (
          <g key={i}>
            <circle cx="180" cy={y} r="5" fill="none" stroke={["#38BDF8","#22C55E","#7C3AED","#F97316","#38BDF8","#22C55E"][i]} strokeWidth="1.5" opacity="0.9"/>
            <circle cx="180" cy={y} r="2.5" fill={["#38BDF8","#22C55E","#7C3AED","#F97316","#38BDF8","#22C55E"][i]} opacity="1"/>
            <line x1="180" y1={y} x2={160 - (i % 2) * 20} y2={y} stroke={["#38BDF8","#22C55E","#7C3AED","#F97316","#38BDF8","#22C55E"][i]} strokeWidth="1.5" opacity="0.6"/>
            <rect x={125 - (i % 2) * 20} y={y - 7} width={30 + (i % 3) * 12} height="14" rx="4"
              fill={`rgba(${["56,189,248","34,197,94","155,143,255","249,115,22","56,189,248","34,197,94"][i]},0.08)`}
              stroke={["#38BDF8","#22C55E","#7C3AED","#F97316","#38BDF8","#22C55E"][i]} strokeWidth="1.5" opacity="0.55"/>
          </g>
        ))}

        {/* Big ring top-right */}
        <circle cx="220" cy="200" r="140" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.2"/>
        <circle cx="220" cy="200" r="95"  fill="none" stroke="#38BDF8" strokeWidth="1"   opacity="0.12"/>

        {/* Corner bracket */}
        <path d="M 210 20 L 210 55 L 175 55" fill="none" stroke="#38BDF8" strokeWidth="2" opacity="0.6" strokeLinecap="round"/>

        {/* Scattered dots */}
        {[[60,110],[120,220],[70,350],[140,470],[65,580],[130,690],[75,800]].map(([x,y],i) => (
          <circle key={i} cx={x} cy={y} r="2.5" fill="#38BDF8" opacity={0.25 + (i % 3) * 0.1}/>
        ))}

        {/* Hexagons */}
        <path d="M 55 135 L 70 126 L 85 135 L 85 153 L 70 162 L 55 153 Z"
          fill="rgba(124,58,237,0.06)" stroke="#7C3AED" strokeWidth="1.5" opacity="0.45"/>
        <path d="M 85 445 L 100 437 L 115 445 L 115 461 L 100 469 L 85 461 Z"
          fill="rgba(249,115,22,0.06)" stroke="#F97316" strokeWidth="1.5" opacity="0.45"/>

        {/* Diagonal grid */}
        <line x1="160" y1="0"   x2="0"   y2="280" stroke="#D0D8EF" strokeWidth="1.5"/>
        <line x1="220" y1="180" x2="40"  y2="580" stroke="#D0D8EF" strokeWidth="1.5"/>

        {/* Bottom ring */}
        <circle cx="160" cy="860" r="90" fill="none" stroke="#22C55E" strokeWidth="1.5" opacity="0.2"/>

        {/* Floating label tags */}
        {[["#38BDF8","#EFF6FF", 72, 305, "gpt_4o"],["#7C3AED","#F5F0FF", 50, 525, "claude"],["#F97316","#FFF7ED", 75, 725, "gemini"]].map(([c,bg,x,y,t],i) => (
          <g key={i} opacity="0.75">
            <rect x={x} y={y} width={t.length*7.5+14} height="20" rx="5" fill={bg} stroke={c} strokeWidth="1.5"/>
            <text x={x+7} y={y+14} fontSize="9.5" fill={c} fontFamily="monospace" fontWeight="600">{t}</text>
          </g>
        ))}
      </svg>

      {/* ── BOTTOM gradient fade ── */}
      <div style={{
        position:"absolute", bottom:0, left:0, right:0, height:200,
        background:"linear-gradient(to top, #0C0D1A, transparent)",
      }}/>
    </div>
  );
}

// ── Deal Scanner Tab ──────────────────────────────────────────────────────────
const SOURCE_COLOR = {
  "Hacker News":                    "#ff6600",
  "Reddit r/entrepreneur":          "#ff4500",
  "Reddit r/smallbusiness":         "#ff4500",
  "Reddit r/SaaS":                  "#ff4500",
  "Indie Hackers":                  "#0070f3",
};
function dealColor(source) {
  if (SOURCE_COLOR[source]) return SOURCE_COLOR[source];
  if (source.startsWith("Reddit")) return "#ff4500";
  return "#22C55E"; // broker sites
}

function DealCard({ deal, index }) {
  const color = dealColor(deal.source);
  return (
    <div style={{
      background:"#12132A", border:`1px solid rgba(255,255,255,0.07)`,
      borderRadius:12, padding:"14px 16px",
      boxShadow:"0 1px 4px rgba(0,0,0,0.05)",
      animation:"fadeUp 0.3s ease both",
      animationDelay:`${Math.min(index * 20, 300)}ms`,
      display:"flex", flexDirection:"column", gap:8,
      transition:"border-color 0.15s",
    }}
    onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(0,0,0,0.15)"}
    onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"}
    >
      <a href={deal.url} target="_blank" rel="noopener noreferrer" style={{
        color:"#E8ECF8", fontSize:13, fontWeight:600, lineHeight:1.4,
        textDecoration:"none", wordBreak:"break-word",
      }}
      onMouseEnter={e => e.target.style.color = color}
      onMouseLeave={e => e.target.style.color = "#E8ECF8"}
      >
        {deal.title}
      </a>
      {deal.snippet && (
        <p style={{ fontSize:11, color:"#8892AA", lineHeight:1.5, margin:0,
          display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>
          {deal.snippet}
        </p>
      )}
      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
        <span style={{
          fontSize:10, padding:"2px 8px", borderRadius:99,
          background:`rgba(${deal.source.startsWith("Hacker") ? "255,102,0" : deal.source.startsWith("Reddit") ? "255,69,0" : "34,197,94"},0.1)`,
          border:`1px solid ${color}44`, color,
        }}>{deal.source}</span>
        {deal.date && <span style={{ fontSize:10, color:"#6B7280" }}>{deal.date}</span>}
        {deal.points > 0 && <span style={{ fontSize:10, color:"#6B7280" }}>▲ {deal.points}</span>}
        {deal.signal && deal.signal !== "broker listing" && (
          <span style={{ fontSize:10, color:"#6B7280", fontStyle:"italic" }}>"{deal.signal}"</span>
        )}
        {deal.hn_url && deal.hn_url !== deal.url && (
          <a href={deal.hn_url} target="_blank" rel="noopener noreferrer"
            style={{ fontSize:10, color:"#ff6600", textDecoration:"none" }}>
            comments ↗
          </a>
        )}
      </div>
    </div>
  );
}

const FIT_COLOR = { 5:"#22C55E", 4:"#86EFAC", 3:"#EAB308", 2:"#F97316", 1:"#DC2626" };
const FIT_LABEL = { 5:"Excellent", 4:"Good", 3:"Possible", 2:"Weak", 1:"Poor" };

function TopDealCard({ deal, rank }) {
  const fitColor = FIT_COLOR[deal.fit_score] || "#6B7280";
  const fitLabel = FIT_LABEL[deal.fit_score] || "Unscored";
  return (
    <div style={{
      background:"#12132A", border:`1.5px solid ${fitColor}44`,
      borderRadius:14, padding:"14px 16px",
      display:"flex", flexDirection:"column", gap:8,
      animation:"fadeUp 0.3s ease both",
    }}>
      <div style={{ display:"flex", alignItems:"flex-start", gap:10 }}>
        <div style={{
          width:26, height:26, borderRadius:8, flexShrink:0,
          background:`rgba(${fitColor === "#22C55E" ? "34,197,94" : fitColor === "#86EFAC" ? "134,239,172" : "234,179,8"},0.15)`,
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:11, fontWeight:800, color:fitColor,
        }}>#{rank}</div>
        <a href={deal.url} target="_blank" rel="noopener noreferrer" style={{
          fontSize:13, fontWeight:600, color:"#E8ECF8", lineHeight:1.4,
          textDecoration:"none", wordBreak:"break-word", flex:1,
        }}
        onMouseEnter={e => e.target.style.color = fitColor}
        onMouseLeave={e => e.target.style.color = "#E8ECF8"}
        >{deal.title}</a>
      </div>
      {deal.fit_reason && (
        <p style={{ fontSize:11, color:"#8892AA", lineHeight:1.5, margin:0, paddingLeft:36 }}>
          {deal.fit_reason}
        </p>
      )}
      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", paddingLeft:36 }}>
        <span style={{
          fontSize:10, padding:"2px 8px", borderRadius:99,
          background:`rgba(${fitColor === "#22C55E" ? "34,197,94" : "234,179,8"},0.12)`,
          border:`1px solid ${fitColor}44`, color:fitColor, fontWeight:700,
        }}>{fitLabel} fit</span>
        {deal.industry && <span style={{ fontSize:10, color:"#8892AA" }}>{deal.industry}</span>}
        <span style={{ fontSize:10, color:"#6B7280" }}>{deal.source}</span>
        {deal.deal_date && <span style={{ fontSize:10, color:"#6B7280" }}>{deal.deal_date}</span>}
      </div>
    </div>
  );
}

function DealsTab() {
  const [days, setDays]           = useState(30);
  const [scanning, setScanning]   = useState(false);
  const [phase, setPhase]         = useState(null);
  const [deals, setDeals]         = useState([]);
  const [summary, setSummary]     = useState(null);
  const [dbStats, setDbStats]     = useState(null);
  const [topDeals, setTopDeals]   = useState([]);
  const [maOnly, setMaOnly]       = useState(false);
  const [brokers, setBrokers]     = useState([]);
  const [brokersLoaded, setBrkL]  = useState(false);
  const bottomRef                 = useRef(null);

  const isMassachusetts = (d) => d.is_ma === true;

  const loadTopAndStats = () => {
    fetch("http://localhost:8000/deals/stats")
      .then(r => r.json()).then(d => setDbStats(d)).catch(() => {});
    fetch("http://localhost:8000/deals/top?n=10&hours=24")
      .then(r => r.json()).then(d => setTopDeals(d.deals || [])).catch(() => {});
  };

  // Load broker list + DB stats + top deals on mount
  useEffect(() => {
    fetch("http://localhost:8000/deals/brokers")
      .then(r => r.json())
      .then(d => { setBrokers(d.brokers || []); setBrkL(true); })
      .catch(() => setBrkL(true));
    loadTopAndStats();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior:"smooth" });
  }, [deals.length]);

  const runScan = async () => {
    setScanning(true); setDeals([]); setSummary(null); setPhase(null);
    try {
      const res = await fetch(`http://localhost:8000/deals/scan?days=${days}`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream:true });
        const parts = buf.split("\n\n");
        buf = parts.pop();
        for (const part of parts) {
          const lines = part.trim().split("\n");
          let eventType = "message", dataStr = "";
          for (const line of lines) {
            if (line.startsWith("event: ")) eventType = line.slice(7);
            if (line.startsWith("data: "))  dataStr   = line.slice(6);
          }
          if (!dataStr) continue;
          const data = JSON.parse(dataStr);
          if      (eventType === "phase")   setPhase(data.label);
          else if (eventType === "deal")    setDeals(p => [...p, data]);
          else if (eventType === "summary") setSummary(data);
          else if (eventType === "done") {
            setPhase(null);
            loadTopAndStats();
          }
        }
      }
    } catch (e) { setPhase(`Error: ${e.message}`); }
    setScanning(false);
  };

  const filteredDeals = maOnly ? deals.filter(isMassachusetts) : deals;
  const maCount = deals.filter(isMassachusetts).length;

  const bySource = filteredDeals.reduce((acc, d) => {
    acc[d.source] = (acc[d.source] || []);
    acc[d.source].push(d);
    return acc;
  }, {});

  return (
    <div>

      {/* ── TOP 10 TODAY ── */}
      {topDeals.length > 0 && (
        <div style={{ marginBottom:28, animation:"fadeUp 0.3s ease both" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
            <div style={{ width:3, height:20, borderRadius:2, background:"#EAB308" }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#EAB308", letterSpacing:"0.06em" }}>
              🏆 TOP {topDeals.length} TODAY — CONTACT THESE FIRST
            </span>
            <span style={{
              fontSize:10, color:"#6B7280", background:"#1A1C2E",
              border:"1px solid #2A2C45", padding:"1px 8px", borderRadius:99,
            }}>last 24h · ranked by fit score</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {topDeals.map((d, i) => <TopDealCard key={d.id} deal={d} rank={i + 1}/>)}
          </div>
        </div>
      )}

      {/* Controls */}
      <div style={{
        background:"#12132A", border:"1.5px solid rgba(34,197,94,0.3)",
        borderRadius:16, padding:"18px 20px", marginBottom:16,
        boxShadow:"0 2px 8px rgba(255,255,255,0.05)",
        display:"flex", alignItems:"center", gap:16, flexWrap:"wrap",
      }}>
        <div style={{ flex:1 }}>
          <div style={{ fontSize:13, fontWeight:700, color:"#22C55E", marginBottom:4 }}>
            📡 Off-Market Deal Scanner
          </div>
          <div style={{ fontSize:11, color:"#6B7280" }}>
            Scans HN, Reddit, and MA broker sites for acquisition signals
          </div>
        </div>
        <label style={{ display:"flex", alignItems:"center", gap:8, fontSize:11, color:"#8892AA" }}>
          Window:
          <select value={days} onChange={e => setDays(Number(e.target.value))} style={{
            background:"#0C0D1A", border:"1px solid #E2E6EF", borderRadius:6,
            padding:"4px 8px", fontSize:11, color:"#C8D0E8", cursor:"pointer",
            outline:"none", fontFamily:"'JetBrains Mono', monospace",
          }}>
            {[14,30,60,90].map(d => <option key={d} value={d}>Last {d} days</option>)}
          </select>
        </label>
        <button onClick={runScan} disabled={scanning} style={{
          padding:"10px 22px", borderRadius:10, border:"none",
          fontSize:13, fontWeight:700, cursor: scanning ? "not-allowed" : "pointer",
          color: scanning ? "rgba(0,0,0,0.3)" : "#fff",
          fontFamily:"'JetBrains Mono', monospace",
          background: scanning
            ? "rgba(255,255,255,0.05)"
            : "linear-gradient(90deg, #16A34A, #0EA5E9, #16A34A)",
          backgroundSize:"200% auto",
          animation: scanning ? "none" : "gradShift 3s ease infinite",
        }}>
          {scanning ? <span style={{ display:"flex", alignItems:"center", gap:8 }}><Spinner color="#22C55E"/> Scanning...</span> : "⟳ Run Scan →"}
        </button>
      </div>

      {/* Phase status */}
      {phase && (
        <div style={{
          display:"flex", alignItems:"center", gap:10,
          padding:"10px 16px", background:"rgba(34,197,94,0.06)",
          border:"1px solid rgba(34,197,94,0.15)", borderRadius:10,
          fontSize:12, color:"#22C55E", marginBottom:16,
          animation:"fadeUp 0.2s ease both",
        }}>
          <Spinner color="#22C55E"/>
          {phase}
        </div>
      )}

      {/* DB stats bar — always visible when data exists */}
      {dbStats && dbStats.total > 0 && (
        <div style={{
          display:"flex", gap:10, flexWrap:"wrap", marginBottom:16,
          padding:"10px 14px",
          background:"rgba(124,58,237,0.06)", border:"1px solid rgba(124,58,237,0.2)",
          borderRadius:10, animation:"fadeUp 0.3s ease both", alignItems:"center",
        }}>
          <span style={{ fontSize:11, color:"#7C3AED", fontWeight:700, letterSpacing:"0.06em" }}>🗄 DATABASE</span>
          <span style={{ fontSize:12, color:"#C8D0E8", fontWeight:600 }}>{dbStats.total} total deals stored</span>
          <span style={{ fontSize:11, color:"#6B7280" }}>·</span>
          <span style={{ fontSize:12, color:"#22C55E", fontWeight:600 }}>{dbStats.new_today} new today</span>
          {Object.entries(dbStats.by_industry || {}).map(([ind, cnt]) => (
            <span key={ind} style={{
              fontSize:10, padding:"2px 8px", borderRadius:99,
              background:"rgba(124,58,237,0.1)", color:"#A78BFA",
              border:"1px solid rgba(124,58,237,0.2)",
            }}>{ind}: {cnt}</span>
          ))}
        </div>
      )}

      {/* Scan summary bar */}
      {summary && (
        <div style={{
          display:"flex", gap:12, flexWrap:"wrap", marginBottom:24,
          animation:"fadeUp 0.3s ease both",
        }}>
          <div style={{
            background:"rgba(34,197,94,0.08)", border:"1px solid rgba(34,197,94,0.2)",
            borderRadius:10, padding:"10px 18px",
            fontSize:24, fontWeight:800, color:"#22C55E",
            display:"flex", flexDirection:"column",
          }}>
            {summary.new ?? summary.total}
            <span style={{ fontSize:10, color:"#6B7280", fontWeight:400, marginTop:2 }}>NEW THIS SCAN</span>
          </div>
          {summary.duplicates_skipped > 0 && (
            <div style={{
              background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)",
              borderRadius:10, padding:"10px 18px",
              fontSize:24, fontWeight:800, color:"#6B7280",
              display:"flex", flexDirection:"column",
            }}>
              {summary.duplicates_skipped}
              <span style={{ fontSize:10, color:"#6B7280", fontWeight:400, marginTop:2 }}>ALREADY SEEN</span>
            </div>
          )}
          {Object.entries(summary.by_source).map(([src, count]) => (
            <div key={src} style={{
              background:"#12132A", border:`1px solid ${dealColor(src)}33`,
              borderRadius:10, padding:"10px 18px",
              fontSize:20, fontWeight:700, color:dealColor(src),
              display:"flex", flexDirection:"column",
            }}>
              {count}
              <span style={{ fontSize:10, color:"#6B7280", fontWeight:400, marginTop:2 }}>{src}</span>
            </div>
          ))}
        </div>
      )}

      {/* Massachusetts filter toggle */}
      {deals.length > 0 && (
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:20 }}>
          <button
            onClick={() => setMaOnly(v => !v)}
            style={{
              display:"flex", alignItems:"center", gap:8,
              padding:"7px 16px", borderRadius:10, border:"none", cursor:"pointer",
              fontFamily:"'JetBrains Mono', monospace", fontSize:12, fontWeight:700,
              background: maOnly ? "#22C55E" : "rgba(34,197,94,0.1)",
              color: maOnly ? "#fff" : "#22C55E",
              border: `1.5px solid ${maOnly ? "#22C55E" : "rgba(34,197,94,0.3)"}`,
              transition:"all 0.15s",
            }}
          >
            📍 Massachusetts Only
          </button>
          <span style={{ fontSize:11, color:"#6B7280" }}>
            {maOnly
              ? `Showing ${maCount} MA deal${maCount !== 1 ? "s" : ""}`
              : `${maCount} of ${deals.length} deals in Massachusetts — click to filter`}
          </span>
        </div>
      )}

      {/* Results by source */}
      {Object.entries(bySource).map(([source, items]) => (
        <div key={source} style={{ marginBottom:32 }}>
          <div style={{
            display:"flex", alignItems:"center", gap:10, marginBottom:12,
          }}>
            <div style={{
              width:3, height:20, borderRadius:2, background:dealColor(source),
            }}/>
            <span style={{ fontSize:12, fontWeight:700, color:dealColor(source), letterSpacing:"0.06em" }}>
              {source}
            </span>
            <span style={{
              background:"#1A1C2E", border:"1px solid #E2E6EF",
              fontSize:10, color:"#6B7280", padding:"1px 8px", borderRadius:99,
            }}>
              {items.length}
            </span>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(320px,1fr))", gap:10 }}>
            {items.map((d, i) => <DealCard key={i} deal={d} index={i}/>)}
          </div>
        </div>
      ))}

      {!scanning && deals.length === 0 && (
        <div style={{ textAlign:"center", padding:"60px 0", color:"#6B7280", fontSize:12 }}>
          Hit "Run Scan" to find off-market acquisition signals
        </div>
      )}

      {/* IBBA Broker Table */}
      {brokersLoaded && brokers.length > 0 && (
        <div style={{
          marginTop:40, borderTop:"1px solid rgba(255,255,255,0.08)", paddingTop:32,
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
            <div style={{ width:3, height:20, borderRadius:2, background:"#EAB308" }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#EAB308", letterSpacing:"0.06em" }}>
              IBBA BROKER NETWORK
            </span>
            <span style={{
              background:"#1A1C2E", border:"1px solid #E2E6EF",
              fontSize:10, color:"#6B7280", padding:"1px 8px", borderRadius:99,
            }}>
              {brokers.length} Massachusetts contacts
            </span>
          </div>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
              <thead>
                <tr>
                  {["Name","Company","Phone","Email","Status"].map(h => (
                    <th key={h} style={{
                      textAlign:"left", padding:"8px 12px",
                      borderBottom:"1px solid rgba(255,255,255,0.06)",
                      fontSize:10, color:"#6B7280", fontWeight:600,
                      letterSpacing:"0.08em", textTransform:"uppercase",
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {brokers.map((b, i) => (
                  <tr key={i} style={{ borderBottom:"1px solid rgba(255,255,255,0.03)" }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.02)"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                  >
                    <td style={{ padding:"9px 12px", color:"#E8ECF8" }}>{b.name}</td>
                    <td style={{ padding:"9px 12px", color:"#8892AA" }}>{b.company}</td>
                    <td style={{ padding:"9px 12px" }}>
                      <a href={`tel:${b.phone}`} style={{ color:"#2563EB", textDecoration:"none" }}>{b.phone}</a>
                    </td>
                    <td style={{ padding:"9px 12px" }}>
                      <a href={`mailto:${b.email}`} style={{ color:"#2563EB", textDecoration:"none" }}>{b.email}</a>
                    </td>
                    <td style={{ padding:"9px 12px", fontSize:11, color: b.status ? "#16A34A" : "#6B7280" }}>
                      {b.status || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div ref={bottomRef}/>
    </div>
  );
}

// ── Massachusetts Deals Tab ───────────────────────────────────────────────────
function MaDealsTab() {
  const [deals, setDeals]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    fetch("http://localhost:8000/deals/massachusetts")
      .then(r => r.json())
      .then(d => { setDeals(d.deals || []); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);

  const downloadCSV = () => {
    window.open("http://localhost:8000/deals/massachusetts?fmt=csv", "_blank");
  };

  const FIT_COLOR = { 5:"#22C55E", 4:"#86EFAC", 3:"#EAB308", 2:"#F97316", 1:"#DC2626" };
  const FIT_LABEL = { 5:"Excellent", 4:"Good", 3:"Possible", 2:"Weak", 1:"Poor" };

  return (
    <div>
      {/* Header */}
      <div style={{
        display:"flex", alignItems:"center", justifyContent:"space-between",
        marginBottom:20, flexWrap:"wrap", gap:12,
      }}>
        <div>
          <div style={{ fontSize:14, fontWeight:700, color:"#E8ECF8", marginBottom:4 }}>
            📍 Massachusetts Deals
          </div>
          <div style={{ fontSize:11, color:"#6B7280" }}>
            All businesses found in Massachusetts across every scan · ranked by fit score
          </div>
        </div>
        <div style={{ display:"flex", gap:10 }}>
          <button onClick={downloadCSV} style={{
            padding:"8px 18px", borderRadius:10, border:"1.5px solid rgba(234,179,8,0.4)",
            background:"rgba(234,179,8,0.08)", color:"#EAB308",
            fontSize:12, fontWeight:700, cursor:"pointer",
            fontFamily:"'JetBrains Mono', monospace",
          }}>
            ⬇ Download CSV
          </button>
          <button onClick={() => { setLoading(true); fetch("http://localhost:8000/deals/massachusetts").then(r=>r.json()).then(d=>{setDeals(d.deals||[]);setLoading(false);}).catch(()=>setLoading(false)); }} style={{
            padding:"8px 18px", borderRadius:10, border:"1.5px solid rgba(56,189,248,0.3)",
            background:"rgba(56,189,248,0.06)", color:"#38BDF8",
            fontSize:12, fontWeight:700, cursor:"pointer",
            fontFamily:"'JetBrains Mono', monospace",
          }}>
            ↺ Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ textAlign:"center", padding:"60px 0", color:"#6B7280", fontSize:12 }}>
          <Spinner color="#38BDF8"/> &nbsp; Loading Massachusetts deals...
        </div>
      )}

      {error && (
        <div style={{ background:"rgba(220,38,38,0.1)", border:"1px solid rgba(220,38,38,0.3)", borderRadius:10, padding:"12px 16px", color:"#DC2626", fontSize:12 }}>
          {error}
        </div>
      )}

      {!loading && !error && deals.length === 0 && (
        <div style={{ textAlign:"center", padding:"60px 0", color:"#6B7280", fontSize:12 }}>
          No Massachusetts deals yet — run a scan first.
        </div>
      )}

      {!loading && deals.length > 0 && (
        <>
          <div style={{ fontSize:11, color:"#6B7280", marginBottom:16 }}>
            {deals.length} deals found · sorted by fit score
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {deals.map((d, i) => {
              const fitColor = FIT_COLOR[d.fit_score] || "#6B7280";
              const fitLabel = FIT_LABEL[d.fit_score] || "Unscored";
              return (
                <div key={i} style={{
                  background:"#12132A", border:`1px solid ${fitColor}33`,
                  borderRadius:14, padding:"14px 18px",
                  display:"flex", flexDirection:"column", gap:8,
                  animation:"fadeUp 0.2s ease both",
                }}>
                  <div style={{ display:"flex", alignItems:"flex-start", gap:12 }}>
                    <div style={{ flex:1 }}>
                      <a href={d.url} target="_blank" rel="noopener noreferrer" style={{
                        fontSize:13, fontWeight:700, color:"#E8ECF8",
                        textDecoration:"none", lineHeight:1.4, wordBreak:"break-word",
                      }}
                      onMouseEnter={e => e.target.style.color = fitColor}
                      onMouseLeave={e => e.target.style.color = "#E8ECF8"}
                      >
                        {d.title}
                      </a>
                    </div>
                    {d.fit_score && (
                      <span style={{
                        fontSize:10, fontWeight:700, padding:"3px 10px", borderRadius:99, flexShrink:0,
                        background:`rgba(${fitColor === "#22C55E" ? "34,197,94" : fitColor === "#86EFAC" ? "134,239,172" : "234,179,8"},0.12)`,
                        border:`1px solid ${fitColor}44`, color:fitColor,
                      }}>{fitLabel} fit</span>
                    )}
                  </div>

                  {d.fit_reason && (
                    <p style={{ fontSize:11, color:"#8892AA", margin:0, lineHeight:1.5 }}>
                      {d.fit_reason}
                    </p>
                  )}

                  <div style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"center" }}>
                    {d.asking_price && (
                      <span style={{ fontSize:11, fontWeight:600, color:"#22C55E" }}>💰 {d.asking_price}</span>
                    )}
                    {d.ebitda && (
                      <span style={{ fontSize:11, fontWeight:600, color:"#38BDF8" }}>📊 EBITDA: {d.ebitda}</span>
                    )}
                    {d.industry && (
                      <span style={{
                        fontSize:10, padding:"2px 8px", borderRadius:99,
                        background:"rgba(124,58,237,0.1)", border:"1px solid rgba(124,58,237,0.2)", color:"#A78BFA",
                      }}>{d.industry}</span>
                    )}
                    <span style={{ fontSize:10, color:"#6B7280" }}>{d.source}</span>
                    {d.location && <span style={{ fontSize:10, color:"#6B7280" }}>📍 {d.location}</span>}
                    {d.first_seen && <span style={{ fontSize:10, color:"#6B7280" }}>{d.first_seen.slice(0,10)}</span>}
                  </div>

                  {d.snippet && (
                    <p style={{
                      fontSize:11, color:"#6B7280", margin:0, lineHeight:1.5,
                      display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden",
                    }}>
                      {d.snippet}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("council");
  const [question, setQuestion]         = useState("");
  const [rounds, setRounds]             = useState(2);
  const [phase, setPhase]               = useState(0);
  const [initialResponses, setInitial]  = useState([]);
  const [deliberation, setDeliberation] = useState([]);
  const [consensus, setConsensus]       = useState(null);
  const [error, setError]               = useState(null);
  const bottomRef                       = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior:"smooth" });
  }, [initialResponses, deliberation, consensus]);

  const reset = () => {
    setPhase(0); setInitial([]); setDeliberation([]); setConsensus(null); setError(null);
  };

  const handleSubmit = async (q = question) => {
    const text = (typeof q === "string" ? q : question).trim();
    if (!text || (phase > 0 && phase < 4)) return;
    if (text !== question) setQuestion(text);
    setPhase(1);
    setInitial([]);
    setDeliberation([]);
    setConsensus(null);
    setError(null);

    try {
      const res = await fetch("http://localhost:8000/deliberate/stream", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body:JSON.stringify({ question: text, deliberation_rounds:rounds }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || "Server error"); }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream:true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop();
        for (const part of parts) {
          const lines = part.trim().split("\n");
          let eventType = "message", dataStr = "";
          for (const line of lines) {
            if (line.startsWith("event: ")) eventType = line.slice(7);
            if (line.startsWith("data: "))  dataStr   = line.slice(6);
          }
          if (!dataStr) continue;
          const data = JSON.parse(dataStr);
          if      (eventType === "phase")                setPhase(data.phase);
          else if (eventType === "initial_response")     setInitial(p => [...p, data]);
          else if (eventType === "deliberation_message") setDeliberation(p => [...p, data]);
          else if (eventType === "consensus")            { setConsensus(data); setPhase(4); }
        }
      }
    } catch (e) { setError(e.message); setPhase(0); }
  };

  const running = phase > 0 && phase < 4;
  const submittedQuestion = phase > 0 ? question : null;

  return (
    <div style={{ minHeight:"100vh", background:"#0C0D1A" }}>

      <BackgroundDecor/>

      {/* Top glow */}
      <div style={{
        position:"fixed", top:-300, left:"50%", transform:"translateX(-50%)",
        width:800, height:600, borderRadius:"50%", pointerEvents:"none", zIndex:0,
        background:"radial-gradient(ellipse, rgba(124,58,237,0.05) 0%, transparent 70%)",
      }}/>

      <div style={{ position:"relative", zIndex:1, maxWidth:880, margin:"0 auto", padding:"52px 24px 96px" }}>

        {/* ── TOP BAR: tabs + billing links ── */}
        <div style={{
          display:"flex", justifyContent:"space-between", alignItems:"center",
          marginBottom:28, flexWrap:"wrap", gap:12,
        }}>
          {/* Tab switcher */}
          <div style={{
            display:"flex", background:"#12132A",
            border:"1px solid rgba(255,255,255,0.08)", borderRadius:10, padding:4, gap:4,
            boxShadow:"0 1px 4px rgba(255,255,255,0.05)",
          }}>
            {[
              { id:"council", label:"🤖 AI Council" },
              { id:"deals",   label:"📡 Deal Scanner" },
              { id:"ma",      label:"📍 MA Deals" },
            ].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                padding:"7px 16px", borderRadius:7, border:"none", cursor:"pointer",
                fontSize:12, fontWeight:700, fontFamily:"'JetBrains Mono', monospace",
                transition:"all 0.15s",
                background: tab === t.id ? "rgba(255,255,255,0.04)" : "transparent",
                color: tab === t.id ? "#E8ECF8" : "#6B7280",
              }}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Billing links (only on council tab) */}
          {tab === "council" && (
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {[
                { label:"Anthropic", emoji:"🟣", color:"#7C3AED", url:"https://console.anthropic.com/settings/plans" },
                { label:"OpenAI",    emoji:"🟢", color:"#22C55E", url:"https://platform.openai.com/usage" },
                { label:"Google",    emoji:"🔵", color:"#38BDF8", url:"https://aistudio.google.com/" },
              ].map(({ label, emoji, color, url }) => (
                <a key={label} href={url} target="_blank" rel="noopener noreferrer" style={{
                  display:"inline-flex", alignItems:"center", gap:6,
                  padding:"5px 12px", borderRadius:99, textDecoration:"none",
                  background:"#12132A", border:`1px solid rgba(${rgb(color)},0.3)`,
                  fontSize:11, fontWeight:600, color,
                  fontFamily:"'JetBrains Mono', monospace", letterSpacing:"0.03em",
                  transition:"all 0.2s",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.background = `rgba(${rgb(color)},0.1)`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = `rgba(${rgb(color)},0.3)`; e.currentTarget.style.background = "#12132A"; }}
                >
                  {emoji} {label} usage ↗
                </a>
              ))}
            </div>
          )}
        </div>

        {/* ── DEALS TAB ── */}
        {tab === "deals" && <DealsTab/>}

        {/* ── MA DEALS TAB ── */}
        {tab === "ma" && <MaDealsTab/>}

        {/* ── COUNCIL TAB ── */}
        {tab === "council" && <>

        {/* ── HEADER ── */}
        <div style={{ textAlign:"center", marginBottom:44 }}>
          <div style={{ fontSize:52, marginBottom:10 }}>🤖</div>
          <h1 style={{
            fontFamily:"'JetBrains Mono', monospace",
            fontSize:"clamp(36px, 6vw, 56px)", fontWeight:800,
            letterSpacing:"0.05em", marginBottom:12, lineHeight:1,
          }}>
            <span className="gradient-title">AI COUNCIL</span>
          </h1>
          <p style={{ fontSize:14, color:"#6B7280", fontStyle:"italic" }}>
            Three models walk into a debate...
          </p>
        </div>

        {/* ── INPUT ── */}
        <div style={{
          background:"#12132A",
          border:"1.5px solid rgba(14,165,233,0.35)",
          borderRadius:16, padding:"18px 20px", marginBottom:16,
          boxShadow:"0 2px 8px rgba(255,255,255,0.05)",
        }}>
          <textarea
            rows={3}
            placeholder="Ask the Council anything…"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit(); }}
            style={{
              width:"100%", border:"none", resize:"none",
              fontSize:14, lineHeight:1.7, color:"#E8ECF8",
              background:"transparent", fontFamily:"'JetBrains Mono', monospace",
              outline:"none", marginBottom:4,
            }}
          />
        </div>

        {/* Submit button */}
        <button
          onClick={() => handleSubmit()}
          disabled={running}
          style={{
            width:"100%", padding:"14px", borderRadius:12, border:"none",
            fontSize:14, fontWeight:700, fontFamily:"'JetBrains Mono', monospace",
            letterSpacing:"0.04em",
            cursor: running ? "not-allowed" : "pointer",
            color: running ? "rgba(0,0,0,0.3)" : "#fff",
            background: running
              ? "rgba(255,255,255,0.05)"
              : "linear-gradient(90deg, #7C3AED, #0EA5E9, #7C3AED)",
            backgroundSize: "200% auto",
            animation: running ? "none" : "gradShift 3s ease infinite",
            marginBottom:20, opacity: !question.trim() ? 0.4 : 1,
            transition:"opacity 0.2s",
          }}
        >
          {running ? "⚡ Council is deliberating..." : "⚡ Ask the Council →"}
        </button>

        {/* Suggestion chips */}
        {phase === 0 && (
          <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:32 }}>
            {SUGGESTIONS.map((s, i) => (
              <button
                key={i}
                onClick={() => { setQuestion(s); handleSubmit(s); }}
                style={{
                  padding:"6px 14px", borderRadius:99,
                  background:"transparent",
                  border:"1px solid rgba(255,255,255,0.08)",
                  fontSize:11, color:"#8892AA", cursor:"pointer",
                  fontFamily:"'JetBrains Mono', monospace",
                  transition:"all 0.2s",
                }}
                onMouseEnter={e => { e.target.style.borderColor="rgba(124,58,237,0.4)"; e.target.style.color="#7C3AED"; }}
                onMouseLeave={e => { e.target.style.borderColor="rgba(255,255,255,0.08)"; e.target.style.color="#8892AA"; }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.25)",
            borderRadius:12, padding:"12px 16px", fontSize:12, color:"#DC2626", marginBottom:24,
          }}>
            {error}
          </div>
        )}

        {/* ── THE QUESTION ── */}
        {submittedQuestion && (
          <div style={{ textAlign:"center", marginBottom:40, animation:"fadeUp 0.4s ease both" }}>
            <div style={{
              fontSize:10, fontWeight:700, color:"#6B7280",
              letterSpacing:"0.15em", marginBottom:14,
            }}>
              THE QUESTION
            </div>
            <div style={{
              fontSize:"clamp(16px, 2.5vw, 22px)", fontWeight:700,
              color:"#E8ECF8", lineHeight:1.5, maxWidth:720, margin:"0 auto",
            }}>
              "{submittedQuestion}"
            </div>
          </div>
        )}

        {/* ── PHASE 1: Model cards ── */}
        {phase >= 1 && (
          <div style={{ display:"flex", gap:14, flexWrap:"wrap", marginBottom:28 }}>
            {["Claude","GPT-4o","Gemini"].map(name => {
              const data = initialResponses.find(r => r.model === name);
              return <ModelCard key={name} data={data ?? null} loading={data ? null : name}/>;
            })}
          </div>
        )}

        {/* ── PHASE 2: Debate ── */}
        {phase >= 2 && (
          <div style={{ marginBottom:28 }}>
            <DebateSection
              deliberation={deliberation}
              rounds={rounds}
              active={phase === 2}
            />
          </div>
        )}

        {/* ── PHASE 3: Verdict ── */}
        {phase >= 3 && (
          <div style={{ marginBottom:28 }}>
            <VerdictCard
              consensus={consensus?.consensus ?? null}
              agreement_level={consensus?.agreement_level}
              loading={!consensus}
            />
          </div>
        )}

        {/* New question + rounds when done */}
        {phase === 4 && (
          <div style={{
            display:"flex", justifyContent:"center", gap:12,
            marginTop:16, animation:"fadeUp 0.3s ease both",
          }}>
            <button
              onClick={reset}
              style={{
                padding:"10px 24px", borderRadius:10,
                border:"1px solid rgba(255,255,255,0.08)", fontSize:13,
                color:"#C8D0E8", background:"#12132A", cursor:"pointer",
                fontFamily:"'JetBrains Mono', monospace",
              }}
            >
              ↺ New question
            </button>
          </div>
        )}

        {/* Rounds control — subtle, always visible when idle */}
        {phase === 0 && (
          <div style={{ textAlign:"center", marginTop:8 }}>
            <label style={{ fontSize:11, color:"#6B7280", display:"inline-flex", alignItems:"center", gap:8 }}>
              Deliberation rounds:
              <select
                value={rounds}
                onChange={e => setRounds(Number(e.target.value))}
                style={{
                  background:"#12132A", border:"1px solid #E2E6EF",
                  borderRadius:6, padding:"3px 8px", fontSize:11,
                  color:"#8892AA", cursor:"pointer", outline:"none",
                  fontFamily:"'JetBrains Mono', monospace",
                }}
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </label>
          </div>
        )}

        <div ref={bottomRef}/>
        </>}

      </div>
    </div>
  );
}
