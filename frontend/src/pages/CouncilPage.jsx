import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { API_BASE } from "@/lib/apiConfig";

/* ── Model config ─────────────────────────────────────────────────────────── */
const MODEL = {
  "Claude": {
    color: "#F97316", bg: "rgba(249,115,22,0.10)", border: "rgba(249,115,22,0.30)",
    emoji: "🎭", nickname: "The Dramatic One", label: "Claude Sonnet 4.6",
    iconBg: "rgba(249,115,22,0.25)",
  },
  "GPT-4o": {
    color: "#22C55E", bg: "rgba(34,197,94,0.10)", border: "rgba(34,197,94,0.30)",
    emoji: "😎", nickname: "The Know-It-All", label: "GPT",
    iconBg: "rgba(34,197,94,0.25)",
  },
  "Gemini": {
    color: "#38BDF8", bg: "rgba(56,189,248,0.10)", border: "rgba(56,189,248,0.30)",
    emoji: "⚡", nickname: "The Overenthusiast", label: "Gemini",
    iconBg: "rgba(56,189,248,0.25)",
  },
};

const AGREEMENT = {
  full:     { label: "UNANIMOUS",  color: "#22C55E", bg: "rgba(34,197,94,0.15)"   },
  majority: { label: "MAJORITY",   color: "#EAB308", bg: "rgba(234,179,8,0.15)"   },
  partial:  { label: "SPLIT",      color: "#DC2626", bg: "rgba(220,38,38,0.15)"   },
};

const SUGGESTIONS = [
  "CPA firm vs HVAC company — which is the better acquisition?",
  "What EBITDA multiple is fair for a $2M service business?",
  "Should I use SBA loan or seller financing for my first acquisition?",
  "Commercial cleaning vs distribution — which scales better?",
];

const MODELS = ["Claude", "GPT-4o", "Gemini"];

/* ── Helpers ──────────────────────────────────────────────────────────────── */
function Skeletons({ count = 3 }) {
  const widths = ["65%", "80%", "55%", "72%", "45%"];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, margin: "12px 0" }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 10, width: widths[i % widths.length] }} />
      ))}
    </div>
  );
}

function Spinner({ color = "#7C3AED", size = 13 }) {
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

/* ── Model card ───────────────────────────────────────────────────────────── */
function ModelCard({ name, loading, response, error }) {
  const m = MODEL[name];
  return (
    <div style={{
      background: m.bg,
      border: `1px solid ${m.border}`,
      borderRadius: 14,
      padding: "20px 20px",
      display: "flex",
      flexDirection: "column",
      gap: 12,
      flex: 1,
      minWidth: 0,
      transition: "border-color 0.3s",
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 10,
          background: m.iconBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 22, flexShrink: 0,
        }}>
          {m.emoji}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: m.color }}>{m.label}</div>
          <div style={{ fontSize: 11, color: "#6B7280", fontStyle: "italic" }}>{m.nickname}</div>
        </div>
        {loading && (
          <div style={{ marginLeft: "auto" }}>
            <Spinner color={m.color} size={14} />
          </div>
        )}
      </div>

      <div style={{ height: 1, background: `${m.border}`, opacity: 0.5 }} />

      {/* Body */}
      {loading && !response && (
        <div>
          <Skeletons count={3} />
          <div style={{ fontSize: 11, color: "#6B7280", display: "flex", alignItems: "center", gap: 6 }}>
            🤔 Thinking hard...
          </div>
        </div>
      )}
      {(response || error) && (
        <div className="prose" style={{ color: "#CBD5E1", fontSize: 13, lineHeight: 1.8 }}>
          {error ? (
            <span style={{ color: m.color, fontSize: 12 }}>{error}</span>
          ) : (
            <ReactMarkdown>{response}</ReactMarkdown>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Deliberation message ─────────────────────────────────────────────────── */
function DebateMessage({ msg, index }) {
  const m = MODEL[msg.model];
  if (!m) return null;
  return (
    <div style={{
      display: "flex", gap: 14,
      animation: "fadeUp 0.3s ease forwards",
      animationDelay: `${index * 0.04}s`,
      opacity: 0,
    }}>
      <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: m.iconBg,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 16,
        }}>
          {m.emoji}
        </div>
        <div style={{ width: 1, flex: 1, background: `${m.border}`, marginTop: 6, minHeight: 24 }} />
      </div>
      <div style={{ flex: 1, paddingBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 13, color: m.color }}>{msg.model}</span>
          <span style={{
            fontSize: 10, padding: "2px 8px", borderRadius: 99,
            border: `1px solid ${m.border}`, color: m.color, fontWeight: 600,
          }}>
            Round {msg.round}
          </span>
        </div>
        <div style={{
          background: m.bg,
          border: `1px solid ${m.border}`,
          borderRadius: 10, padding: "12px 16px",
        }}>
          <div className="prose" style={{ color: "#CBD5E1", fontSize: 13, lineHeight: 1.75 }}>
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Verdict card ─────────────────────────────────────────────────────────── */
function VerdictCard({ consensus, agreementLevel, loading }) {
  const ag = AGREEMENT[agreementLevel] || AGREEMENT.partial;
  return (
    <div style={{
      background: "rgba(234,179,8,0.07)",
      border: `1px solid rgba(234,179,8,0.35)`,
      borderRadius: 14, padding: "24px 28px",
      animation: "fadeUp 0.4s ease forwards",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 10,
          background: "rgba(234,179,8,0.15)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 20,
        }}>
          🔨
        </div>
        <div>
          <div style={{
            fontWeight: 800, fontSize: 15, color: "#EAB308",
            letterSpacing: "0.12em", textTransform: "uppercase",
          }}>
            The Verdict
          </div>
          <div style={{ fontSize: 11, color: "#6B7280", fontStyle: "italic" }}>The Council has spoken</div>
        </div>
        {agreementLevel && (
          <div style={{
            marginLeft: "auto",
            padding: "4px 14px",
            borderRadius: 99,
            background: ag.bg,
            color: ag.color,
            fontSize: 11, fontWeight: 700,
            letterSpacing: "0.08em",
          }}>
            {ag.label}
          </div>
        )}
      </div>

      <div style={{ height: 1, background: "rgba(234,179,8,0.2)", marginBottom: 16 }} />

      {loading && !consensus ? (
        <div>
          <Skeletons count={4} />
          <div style={{ fontSize: 11, color: "#6B7280", display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
            ⚖️ Deliberating final verdict...
          </div>
        </div>
      ) : (
        <div className="prose" style={{ color: "#CBD5E1", fontSize: 13, lineHeight: 1.8 }}>
          <ReactMarkdown>{consensus}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}

/* ── Main page ────────────────────────────────────────────────────────────── */
export default function CouncilPage() {
  const [question, setQuestion]     = useState("");
  const [submitted, setSubmitted]   = useState("");
  const [responses, setResponses]   = useState({});
  const [deliberations, setDelib]   = useState([]);
  const [consensus, setConsensus]   = useState("");
  const [agreement, setAgreement]   = useState(null);
  const [phase, setPhase]           = useState(0);
  const [loading, setLoading]       = useState(false);
  const [rounds, setRounds]         = useState(2);
  const esRef = useRef(null);

  function reset() {
    esRef.current?.abort();
    setSubmitted(""); setResponses({}); setDelib([]);
    setConsensus(""); setAgreement(null); setPhase(0); setLoading(false);
  }

  async function handleAsk(q) {
    const text = (q || question).trim();
    if (!text || loading) return;
    reset();
    setSubmitted(text);
    setQuestion(text);
    setLoading(true);
    setPhase(1);

    const controller = new AbortController();
    esRef.current = controller;

    try {
      const res = await fetch(`${API_BASE}/deliberate/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, deliberation_rounds: rounds }),
        signal: controller.signal,
      });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // Parse SSE lines from buffer
        const parts = buffer.split("\n\n");
        buffer = parts.pop(); // keep incomplete chunk

        for (const part of parts) {
          let eventType = "message";
          let dataStr = "";
          for (const line of part.split("\n")) {
            if (line.startsWith("event: ")) eventType = line.slice(7).trim();
            if (line.startsWith("data: "))  dataStr  = line.slice(6).trim();
          }
          if (!dataStr) continue;
          const d = JSON.parse(dataStr);

          if (eventType === "phase")                setPhase(d.phase);
          if (eventType === "initial_response")     setResponses(prev => ({ ...prev, [d.model]: d.response || d.error || "" }));
          if (eventType === "deliberation_message") setDelib(prev => [...prev, { model: d.model, content: d.message, round: d.round }]);
          if (eventType === "consensus")            { setConsensus(d.consensus || ""); setAgreement(d.agreement_level); }
          if (eventType === "done")                 { setLoading(false); setPhase(4); }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") console.error(err);
    }
    setLoading(false);
  }

  return (
    <div style={{
      maxWidth: 860,
      margin: "0 auto",
      padding: "48px 24px 80px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 28,
    }}>

      {/* Hero */}
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 52, marginBottom: 12, animation: "float 3s ease-in-out infinite" }}>🤖</div>
        <h1 style={{
          fontSize: 64, fontWeight: 800,
          letterSpacing: "0.04em",
          lineHeight: 1.1,
          marginBottom: 10,
        }}>
          <span className="gradient-title">AI COUNCIL</span>
        </h1>
        <p style={{ fontSize: 15, color: "#6B7280", fontStyle: "italic" }}>
          Three models walk into a debate...
        </p>
      </div>

      {/* Input area */}
      <div style={{ width: "100%" }}>
        <textarea
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="Ask the Council anything…"
          onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleAsk(); }}
          rows={3}
          style={{
            width: "100%",
            background: "#12132A",
            border: "1px solid #2E3050",
            borderRadius: 12,
            padding: "16px 18px",
            fontSize: 14,
            color: "#E8ECF8",
            fontFamily: "inherit",
            resize: "vertical",
            outline: "none",
            marginBottom: 10,
            transition: "border-color 0.2s",
          }}
          onFocus={e => { e.target.style.borderColor = "#7C3AED"; }}
          onBlur={e => { e.target.style.borderColor = "#2E3050"; }}
        />

        {/* Rounds selector */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <span style={{ fontSize: 12, color: "#6B7280" }}>Deliberation rounds:</span>
          {[1, 2, 3].map(n => (
            <button
              key={n}
              onClick={() => setRounds(n)}
              style={{
                padding: "4px 14px",
                borderRadius: 8,
                border: `1px solid ${rounds === n ? "#7C3AED" : "#2E3050"}`,
                background: rounds === n ? "rgba(124,58,237,0.15)" : "transparent",
                color: rounds === n ? "#A78BFA" : "#6B7280",
                fontSize: 12,
                fontFamily: "inherit",
                fontWeight: rounds === n ? 700 : 400,
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              {n}
            </button>
          ))}
        </div>

        <button
          onClick={() => handleAsk()}
          disabled={!question.trim() || loading}
          className="btn-gradient"
          style={{
            width: "100%",
            padding: "14px",
            border: "none",
            borderRadius: 12,
            fontSize: 15,
            fontWeight: 700,
            fontFamily: "inherit",
            color: "#fff",
            cursor: !question.trim() || loading ? "not-allowed" : "pointer",
            letterSpacing: "0.04em",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
          }}
        >
          {loading ? (
            <><Spinner color="white" size={14} /> Council is deliberating...</>
          ) : (
            "⚡ Ask the Council →"
          )}
        </button>
      </div>

      {/* Suggestion chips */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
        {SUGGESTIONS.map(s => (
          <button
            key={s}
            onClick={() => handleAsk(s)}
            disabled={loading}
            style={{
              padding: "6px 14px",
              borderRadius: 99,
              border: "1px solid #2E3050",
              background: "transparent",
              color: "#6B7280",
              fontSize: 11,
              fontFamily: "inherit",
              cursor: loading ? "not-allowed" : "pointer",
              transition: "all 0.15s",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={e => { if (!loading) { e.target.style.borderColor = "#7C3AED50"; e.target.style.color = "#E8ECF8"; }}}
            onMouseLeave={e => { e.target.style.borderColor = "#2E3050"; e.target.style.color = "#6B7280"; }}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Question display */}
      {submitted && (
        <div style={{ width: "100%", textAlign: "center", animation: "fadeUp 0.4s ease forwards" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 12, marginBottom: 14,
          }}>
            <div style={{ flex: 1, height: 1, background: "#2E3050" }} />
            <span style={{ fontSize: 10, letterSpacing: "0.2em", color: "#4B5563", fontWeight: 700 }}>
              THE QUESTION
            </span>
            <div style={{ flex: 1, height: 1, background: "#2E3050" }} />
          </div>
          <p style={{
            fontSize: 20, fontWeight: 700, color: "#E8ECF8",
            lineHeight: 1.45, maxWidth: 720, margin: "0 auto",
          }}>
            "{submitted}"
          </p>
        </div>
      )}

      {/* Model cards */}
      {(submitted || phase > 0) && (
        <div style={{ display: "flex", gap: 16, width: "100%", alignItems: "stretch" }}>
          {MODELS.map(name => (
            <ModelCard
              key={name}
              name={name}
              loading={phase === 1 && !responses[name]}
              response={responses[name]}
              error={null}
            />
          ))}
        </div>
      )}

      {/* Deliberation */}
      {deliberations.length > 0 && (
        <div style={{ width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <div style={{ flex: 1, height: 1, background: "#2E3050" }} />
            <span style={{ fontSize: 10, letterSpacing: "0.2em", color: "#4B5563", fontWeight: 700 }}>
              THE DEBATE
            </span>
            <div style={{ flex: 1, height: 1, background: "#2E3050" }} />
          </div>
          {deliberations.map((msg, i) => (
            <DebateMessage key={i} msg={msg} index={i} />
          ))}
        </div>
      )}

      {/* Verdict */}
      {(phase >= 3 || consensus) && (
        <div style={{ width: "100%" }}>
          <VerdictCard
            consensus={consensus}
            agreementLevel={agreement}
            loading={phase === 3 && !consensus}
          />
        </div>
      )}

      {/* New question button */}
      {phase === 4 && (
        <button
          onClick={reset}
          style={{
            padding: "10px 28px",
            borderRadius: 10,
            border: "1px solid #2E3050",
            background: "transparent",
            color: "#6B7280",
            fontSize: 13,
            fontFamily: "inherit",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            transition: "all 0.15s",
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "#7C3AED50"; e.currentTarget.style.color = "#E8ECF8"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "#2E3050"; e.currentTarget.style.color = "#6B7280"; }}
        >
          ↩ New question
        </button>
      )}
    </div>
  );
}
