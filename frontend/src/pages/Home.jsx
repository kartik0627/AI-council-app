import { useState, useEffect, useRef, useCallback } from "react";
import DealCard from "@/components/deals/DealCard";
import BrokerTable from "@/components/deals/BrokerTable";
import { API_BASE } from "@/lib/apiConfig";

const SOURCES    = ["All", "Hacker News", "Reddit", "SMB Deal Hunter"];
const INDUSTRIES = ["All", "Accounting / Bookkeeping", "B2B Services", "Distribution", "Service-based", "Other"];
const PHASE_LABELS = { 1: "Hacker News", 2: "Reddit", 3: "Broker sites", 4: "SMB Deal Hunter" };

function Spinner({ size = 14, color = "#7C3AED" }) {
  return (
    <span style={{
      display: "inline-block", width: size, height: size,
      border: `2px solid ${color}40`,
      borderTopColor: color,
      borderRadius: "50%",
      animation: "spin 0.7s linear infinite",
    }} />
  );
}

function StatPill({ label, value, color = "#E8ECF8" }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 6,
      padding: "5px 14px", borderRadius: 99,
      background: "#12132A", border: "1px solid #1E2040",
      fontSize: 12,
    }}>
      <span style={{ color, fontWeight: 700 }}>{value}</span>
      <span style={{ color: "#4B5563" }}>{label}</span>
    </div>
  );
}

function Select({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      style={{
        padding: "5px 10px",
        borderRadius: 8,
        border: "1px solid #1E2040",
        background: "#12132A",
        color: "#9CA3AF",
        fontSize: 11,
        fontFamily: "inherit",
        outline: "none",
        cursor: "pointer",
      }}
    >
      {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
    </select>
  );
}

function ScanBar({ phase, label, newCount }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12,
      padding: "12px 18px", borderRadius: 12,
      background: "rgba(124,58,237,0.08)",
      border: "1px solid rgba(124,58,237,0.25)",
      animation: "fadeUp 0.3s ease forwards",
    }}>
      <Spinner size={14} color="#7C3AED" />
      <span style={{ fontSize: 13, color: "#C4B5FD", flex: 1 }}>{label}</span>
      {newCount > 0 && (
        <span style={{ fontSize: 12, color: "#22C55E", fontWeight: 700 }}>+{newCount} new</span>
      )}
      <div style={{ display: "flex", gap: 4 }}>
        {[1, 2, 3, 4].map(p => (
          <div key={p} title={PHASE_LABELS[p]} style={{
            width: 6, height: 6, borderRadius: "50%",
            background: phase > p ? "#22C55E" : phase === p ? "#7C3AED" : "#1E2040",
            transition: "background 0.3s",
          }} />
        ))}
      </div>
    </div>
  );
}

export default function DealsPage() {
  const [deals, setDeals]             = useState([]);
  const [stats, setStats]             = useState(null);
  const [brokers, setBrokers]         = useState([]);
  const [isScanning, setIsScanning]   = useState(false);
  const [scanPhase, setScanPhase]     = useState(0);
  const [scanLabel, setScanLabel]     = useState("");
  const [newCount, setNewCount]       = useState(0);
  const [sourceFilter, setSource]     = useState("All");
  const [industryFilter, setIndustry] = useState("All");
  const [fitFilter, setFit]           = useState(0);
  const [showBrokers, setShowBrokers] = useState(false);
  const esRef = useRef(null);

  const loadDeals = useCallback(async () => {
    try {
      const p = new URLSearchParams({ limit: 300 });
      if (sourceFilter !== "All") p.set("source", sourceFilter);
      if (industryFilter !== "All") p.set("industry", industryFilter);
      if (fitFilter > 0) p.set("min_fit", fitFilter);
      const data = await fetch(`${API_BASE}/deals/saved?${p}`).then(r => r.json());
      setDeals(data.deals || []);
    } catch {}
  }, [sourceFilter, industryFilter, fitFilter]);

  const loadStats = useCallback(async () => {
    try { setStats(await fetch(`${API_BASE}/deals/stats`).then(r => r.json())); } catch {}
  }, []);

  const loadBrokers = useCallback(async () => {
    try { setBrokers((await fetch(`${API_BASE}/deals/brokers`).then(r => r.json())).brokers || []); } catch {}
  }, []);

  useEffect(() => { loadDeals(); loadStats(); }, [loadDeals, loadStats]);
  useEffect(() => () => esRef.current?.close(), []);

  function startScan() {
    if (isScanning) return;
    setIsScanning(true); setScanPhase(0); setScanLabel("Starting scan…"); setNewCount(0);
    const es = new EventSource(`${API_BASE}/deals/scan?days=30`);
    esRef.current = es;
    es.addEventListener("phase",   e => { const d = JSON.parse(e.data); setScanPhase(d.phase); setScanLabel(d.label); });
    es.addEventListener("deal",    e => { const d = JSON.parse(e.data); if (d.is_new) { setNewCount(n => n + 1); setDeals(p => [d, ...p]); } });
    es.addEventListener("summary", () => loadStats());
    es.addEventListener("done",    () => { es.close(); setIsScanning(false); setScanLabel(""); loadDeals(); });
    es.onerror = () => { es.close(); setIsScanning(false); setScanLabel(""); };
  }

  function handleBrokers() {
    if (!brokers.length) loadBrokers();
    setShowBrokers(v => !v);
  }

  const fitOptions = [
    { value: 0, label: "All fits" },
    { value: 3, label: "Fit ≥ 3★" },
    { value: 4, label: "Fit ≥ 4★" },
    { value: 5, label: "Fit = 5★" },
  ];

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "40px 24px 80px" }}>

      {/* Hero */}
      <div style={{ textAlign: "center", marginBottom: 36 }}>
        <div style={{ fontSize: 48, marginBottom: 10 }}>📡</div>
        <h1 style={{ fontSize: 52, fontWeight: 800, letterSpacing: "0.04em", marginBottom: 8 }}>
          <span style={{
            background: "linear-gradient(90deg, #22C55E, #38BDF8, #22C55E)",
            backgroundSize: "200% auto",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            animation: "gradShift 4s ease infinite",
          }}>
            DEAL SCANNER
          </span>
        </h1>
        <p style={{ fontSize: 14, color: "#6B7280", fontStyle: "italic" }}>
          Off-market acquisition signals from HN, Reddit, brokers &amp; more
        </p>
      </div>

      {/* Stats row */}
      {stats && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginBottom: 28 }}>
          <StatPill value={stats.total?.toLocaleString()} label="total deals" color="#A78BFA" />
          <StatPill value={stats.new_today} label="today" color="#22C55E" />
          {stats.by_source && Object.entries(stats.by_source).slice(0, 3).map(([src, cnt]) => (
            <StatPill key={src} value={cnt} label={src} color="#9CA3AF" />
          ))}
          {stats.recent_runs?.[0]?.started_at && (
            <StatPill
              value={stats.recent_runs[0].started_at.slice(0, 16).replace("T", " ")}
              label="last scan"
              color="#4B5563"
            />
          )}
        </div>
      )}

      {/* Controls */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
        marginBottom: 20, padding: "12px 16px",
        background: "#12132A", border: "1px solid #1E2040", borderRadius: 12,
      }}>
        {/* Scan button */}
        <button
          onClick={startScan}
          disabled={isScanning}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "7px 18px", borderRadius: 8, border: "none",
            background: isScanning ? "rgba(124,58,237,0.15)" : "rgba(124,58,237,0.8)",
            color: "#fff", fontSize: 12, fontWeight: 700, fontFamily: "inherit",
            cursor: isScanning ? "not-allowed" : "pointer",
            transition: "background 0.2s",
          }}
        >
          {isScanning ? <Spinner size={12} color="white" /> : "⚡"}
          {isScanning ? "Scanning…" : "Run Scan"}
        </button>

        {/* Brokers button */}
        <button
          onClick={handleBrokers}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "7px 16px", borderRadius: 8,
            border: "1px solid #1E2040",
            background: showBrokers ? "rgba(56,189,248,0.12)" : "transparent",
            color: showBrokers ? "#38BDF8" : "#6B7280",
            fontSize: 12, fontWeight: 600, fontFamily: "inherit",
            cursor: "pointer", transition: "all 0.15s",
          }}
        >
          👥 {showBrokers ? "Hide Brokers" : "MA Brokers"}
          {brokers.length > 0 && (
            <span style={{
              fontSize: 10, padding: "1px 6px", borderRadius: 99,
              background: "rgba(56,189,248,0.15)", color: "#38BDF8",
            }}>
              {brokers.length}
            </span>
          )}
        </button>

        {/* Divider */}
        <div style={{ width: 1, height: 20, background: "#1E2040", margin: "0 4px" }} />

        {/* Filters */}
        <span style={{ fontSize: 11, color: "#4B5563" }}>Filter:</span>
        <Select value={sourceFilter}    onChange={setSource}   options={SOURCES} />
        <Select value={industryFilter}  onChange={setIndustry} options={INDUSTRIES} />
        <Select
          value={fitFilter}
          onChange={v => setFit(Number(v))}
          options={fitOptions}
        />

        {/* Count */}
        <span style={{ fontSize: 11, color: "#374151", marginLeft: "auto" }}>
          {deals.length.toLocaleString()} deals
        </span>
      </div>

      {/* Scan progress */}
      {isScanning && (
        <div style={{ marginBottom: 16 }}>
          <ScanBar phase={scanPhase} label={scanLabel} newCount={newCount} />
        </div>
      )}

      {/* Broker table */}
      {showBrokers && brokers.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <BrokerTable brokers={brokers} />
        </div>
      )}

      {/* Deal grid */}
      {deals.length === 0 ? (
        <div style={{
          textAlign: "center", padding: "80px 0",
          color: "#374151", fontSize: 14,
        }}>
          {isScanning
            ? <><Spinner size={20} color="#7C3AED" /><br /><br />Waiting for first results…</>
            : <>📭 No deals yet — hit <strong style={{ color: "#A78BFA" }}>Run Scan</strong> to get started.</>
          }
        </div>
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: 12,
        }}>
          {deals.map((deal, i) => (
            <DealCard key={deal.url || i} deal={deal} />
          ))}
        </div>
      )}
    </div>
  );
}
