import { useState, useRef, useEffect } from "react";

// ── Color map per model ───────────────────────────────────────────────────────
const MODEL_META = {
  Claude: { color: "#7C6FF7", bg: "#F0EFFE", label: "Anthropic" },
  "GPT-4o": { color: "#19A87C", bg: "#E4F8F1", label: "OpenAI" },
  Gemini: { color: "#4A9EE8", bg: "#E8F3FD", label: "Google" },
};

const AGREEMENT_STYLE = {
  full: { label: "Full consensus", color: "#19A87C", bg: "#E4F8F1" },
  majority: { label: "Majority consensus", color: "#E8A020", bg: "#FEF4E3" },
  partial: { label: "Partial consensus", color: "#D95C3A", bg: "#FDEEE9" },
};

// ── Small UI pieces ───────────────────────────────────────────────────────────
function ModelDot({ model, size = 10 }) {
  const meta = MODEL_META[model] || { color: "#888" };
  return (
    <span
      style={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: "50%",
        background: meta.color,
        flexShrink: 0,
      }}
    />
  );
}

function ModelChip({ model }) {
  const meta = MODEL_META[model] || { color: "#888", bg: "#eee", label: "" };
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "3px 10px",
        borderRadius: 99,
        background: meta.bg,
        fontSize: 11,
        fontWeight: 500,
        color: meta.color,
        letterSpacing: "0.01em",
      }}
    >
      <ModelDot model={model} size={6} />
      {model}
    </span>
  );
}

function PhaseHeader({ number, label, active, done }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        marginBottom: 14,
        opacity: done || active ? 1 : 0.35,
        transition: "opacity 0.4s",
      }}
    >
      <div
        style={{
          width: 24,
          height: 24,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 11,
          fontWeight: 600,
          background: done ? "#19A87C" : active ? "#7C6FF7" : "#e0e0e0",
          color: done || active ? "#fff" : "#999",
          transition: "background 0.4s",
          flexShrink: 0,
        }}
      >
        {done ? "✓" : number}
      </div>
      <span
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: active ? "#7C6FF7" : done ? "#19A87C" : "#aaa",
          transition: "color 0.4s",
        }}
      >
        {label}
      </span>
      {active && (
        <span style={{ marginLeft: 4 }}>
          <Spinner />
        </span>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <span
      style={{
        display: "inline-block",
        width: 12,
        height: 12,
        border: "2px solid #e0d9ff",
        borderTopColor: "#7C6FF7",
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
      }}
    />
  );
}

function Card({ children, style = {}, accent }) {
  return (
    <div
      style={{
        background: "#fff",
        border: accent ? `1.5px solid ${accent}` : "1px solid #ebebeb",
        borderRadius: 14,
        padding: "16px 18px",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ── Initial response card ─────────────────────────────────────────────────────
function InitialCard({ data }) {
  const meta = MODEL_META[data.model] || {};
  return (
    <Card style={{ flex: "1 1 0", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <ModelDot model={data.model} size={10} />
        <span style={{ fontWeight: 600, fontSize: 13, color: "#111" }}>{data.model}</span>
        <span
          style={{
            marginLeft: "auto",
            fontSize: 10,
            padding: "2px 8px",
            borderRadius: 99,
            background: meta.bg,
            color: meta.color,
            fontWeight: 500,
          }}
        >
          {meta.label}
        </span>
      </div>
      {data.error ? (
        <p style={{ fontSize: 12.5, color: "#D95C3A", lineHeight: 1.55 }}>
          Error: {data.error}
        </p>
      ) : (
        <p style={{ fontSize: 12.5, color: "#444", lineHeight: 1.65, margin: 0 }}>
          {data.response}
        </p>
      )}
    </Card>
  );
}

// ── Deliberation message ──────────────────────────────────────────────────────
function DelibMsg({ msg }) {
  const meta = MODEL_META[msg.model] || { color: "#888" };
  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        alignItems: "flex-start",
        animation: "fadeIn 0.35s ease",
      }}
    >
      <ModelDot model={msg.model} size={8} style={{ marginTop: 4 }} />
      <div style={{ flex: 1 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: meta.color }}>
          {msg.model}
        </span>
        <span
          style={{
            fontSize: 11,
            color: "#bbb",
            marginLeft: 6,
            fontWeight: 400,
          }}
        >
          Round {msg.round}
        </span>
        <p style={{ fontSize: 12.5, color: "#444", lineHeight: 1.6, margin: "4px 0 0" }}>
          {msg.message}
        </p>
      </div>
    </div>
  );
}

// ── Consensus panel ───────────────────────────────────────────────────────────
function ConsensusPanel({ consensus, agreement_level, models }) {
  const style = AGREEMENT_STYLE[agreement_level] || AGREEMENT_STYLE.majority;
  return (
    <Card accent={style.color} style={{ animation: "fadeIn 0.5s ease" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <div
          style={{
            width: 26,
            height: 26,
            borderRadius: "50%",
            background: style.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 13,
            color: style.color,
          }}
        >
          ✓
        </div>
        <span style={{ fontWeight: 600, fontSize: 14, color: "#111" }}>
          Consensus answer
        </span>
        <span
          style={{
            marginLeft: "auto",
            fontSize: 10,
            fontWeight: 600,
            padding: "3px 10px",
            borderRadius: 99,
            background: style.bg,
            color: style.color,
            letterSpacing: "0.03em",
            textTransform: "uppercase",
          }}
        >
          {style.label}
        </span>
      </div>
      <p
        style={{
          fontSize: 13.5,
          color: "#222",
          lineHeight: 1.7,
          marginBottom: 14,
        }}
      >
        {consensus}
      </p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {models.map((m) => (
          <ModelChip key={m} model={m} />
        ))}
      </div>
    </Card>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [question, setQuestion] = useState("");
  const [rounds, setRounds] = useState(2);
  const [phase, setPhase] = useState(0); // 0=idle, 1=initial, 2=delib, 3=consensus, 4=done
  const [initialResponses, setInitialResponses] = useState([]);
  const [deliberation, setDeliberation] = useState([]);
  const [consensus, setConsensus] = useState(null);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  // Auto-scroll as messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [initialResponses, deliberation, consensus]);

  const reset = () => {
    setPhase(0);
    setInitialResponses([]);
    setDeliberation([]);
    setConsensus(null);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!question.trim() || phase > 0) return;
    reset();
    setPhase(1);

    try {
      const res = await fetch("http://localhost:8000/deliberate/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, deliberation_rounds: rounds }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Server error");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split("\n\n");
        buffer = parts.pop();

        for (const part of parts) {
          const lines = part.trim().split("\n");
          let eventType = "message";
          let dataStr = "";
          for (const line of lines) {
            if (line.startsWith("event: ")) eventType = line.slice(7);
            if (line.startsWith("data: ")) dataStr = line.slice(6);
          }
          if (!dataStr) continue;
          const data = JSON.parse(dataStr);

          if (eventType === "phase") {
            setPhase(data.phase);
          } else if (eventType === "initial_response") {
            setInitialResponses((prev) => [...prev, data]);
          } else if (eventType === "deliberation_message") {
            setDeliberation((prev) => [...prev, data]);
          } else if (eventType === "consensus") {
            setConsensus(data);
            setPhase(4);
          }
        }
      }
    } catch (e) {
      setError(e.message);
      setPhase(0);
    }
  };

  const activeModels = [...new Set(initialResponses.map((r) => r.model))];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700&family=Inter:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'Inter', sans-serif;
          background: #F6F5FF;
          min-height: 100vh;
          color: #111;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        textarea:focus { outline: none; }
        button:hover { opacity: 0.88; }
        button:active { transform: scale(0.98); }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb { background: #ddd; border-radius: 3px; }
      `}</style>

      <div
        style={{
          maxWidth: 820,
          margin: "0 auto",
          padding: "40px 20px 80px",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: 32, textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 12 }}>
            {["Claude", "GPT-4o", "Gemini"].map((m) => (
              <ModelChip key={m} model={m} />
            ))}
          </div>
          <h1
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 32,
              fontWeight: 700,
              color: "#111",
              letterSpacing: "-0.02em",
              marginBottom: 6,
            }}
          >
            Multi-LLM Deliberation
          </h1>
          <p style={{ fontSize: 13.5, color: "#888" }}>
            Ask a question — three AI models respond, debate, and reach a consensus.
          </p>
        </div>

        {/* Input card */}
        <Card style={{ marginBottom: 28 }}>
          <textarea
            rows={3}
            placeholder="Ask a question or pose a dilemma for the models to deliberate on…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit();
            }}
            style={{
              width: "100%",
              border: "none",
              resize: "none",
              fontSize: 14,
              lineHeight: 1.65,
              color: "#111",
              background: "transparent",
              fontFamily: "'Inter', sans-serif",
              marginBottom: 12,
            }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <label style={{ fontSize: 12, color: "#888", display: "flex", alignItems: "center", gap: 6 }}>
              Deliberation rounds
              <select
                value={rounds}
                onChange={(e) => setRounds(Number(e.target.value))}
                style={{
                  border: "1px solid #e0e0e0",
                  borderRadius: 8,
                  padding: "3px 8px",
                  fontSize: 12,
                  color: "#333",
                  background: "#fafafa",
                  cursor: "pointer",
                }}
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </label>
            <div style={{ flex: 1 }} />
            {phase > 0 && phase < 4 && (
              <span style={{ fontSize: 12, color: "#999" }}>Processing…</span>
            )}
            {(phase === 0 || phase === 4) && phase !== 0 && (
              <button
                onClick={reset}
                style={{
                  padding: "8px 16px",
                  borderRadius: 10,
                  border: "1px solid #e0e0e0",
                  fontSize: 13,
                  color: "#555",
                  background: "#fafafa",
                  cursor: "pointer",
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                New question
              </button>
            )}
            <button
              onClick={handleSubmit}
              disabled={!question.trim() || (phase > 0 && phase < 4)}
              style={{
                padding: "8px 22px",
                borderRadius: 10,
                border: "none",
                background: phase > 0 && phase < 4 ? "#c5bef9" : "#7C6FF7",
                color: "#fff",
                fontSize: 13,
                fontWeight: 600,
                cursor: phase > 0 && phase < 4 ? "not-allowed" : "pointer",
                fontFamily: "'Syne', sans-serif",
                letterSpacing: "0.01em",
                transition: "background 0.2s",
              }}
            >
              {phase > 0 && phase < 4 ? "Running…" : "Deliberate →"}
            </button>
          </div>
        </Card>

        {error && (
          <div
            style={{
              background: "#FDEEE9",
              border: "1px solid #f5c4b0",
              borderRadius: 12,
              padding: "12px 16px",
              fontSize: 13,
              color: "#c0442a",
              marginBottom: 20,
            }}
          >
            {error}
          </div>
        )}

        {/* Phase 1 */}
        {phase >= 1 && (
          <div style={{ marginBottom: 24 }}>
            <PhaseHeader
              number={1}
              label="Initial responses"
              active={phase === 1}
              done={phase > 1}
            />
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {initialResponses.map((r, i) => (
                <InitialCard key={i} data={r} />
              ))}
              {phase === 1 &&
                ["Claude", "GPT-4o", "Gemini"]
                  .filter((m) => !initialResponses.find((r) => r.model === m))
                  .map((m) => (
                    <Card key={m} style={{ flex: "1 1 0", minWidth: 0, opacity: 0.5 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                        <ModelDot model={m} size={10} />
                        <span style={{ fontWeight: 600, fontSize: 13, color: "#111" }}>{m}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Spinner />
                        <span style={{ fontSize: 12, color: "#aaa" }}>Thinking…</span>
                      </div>
                    </Card>
                  ))}
            </div>
          </div>
        )}

        {/* Phase 2 */}
        {phase >= 2 && (
          <div style={{ marginBottom: 24 }}>
            <PhaseHeader
              number={2}
              label={`Deliberation (${rounds} round${rounds > 1 ? "s" : ""})`}
              active={phase === 2}
              done={phase > 2}
            />
            <Card>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {deliberation.map((msg, i) => (
                  <DelibMsg key={i} msg={msg} />
                ))}
                {phase === 2 && deliberation.length === 0 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Spinner />
                    <span style={{ fontSize: 12, color: "#aaa" }}>Models are deliberating…</span>
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}

        {/* Phase 3 */}
        {phase >= 3 && (
          <div style={{ marginBottom: 24 }}>
            <PhaseHeader
              number={3}
              label="Consensus"
              active={phase === 3}
              done={phase === 4}
            />
            {consensus ? (
              <ConsensusPanel
                consensus={consensus.consensus}
                agreement_level={consensus.agreement_level}
                models={activeModels}
              />
            ) : (
              <Card style={{ opacity: 0.5 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Spinner />
                  <span style={{ fontSize: 12, color: "#aaa" }}>Synthesizing consensus…</span>
                </div>
              </Card>
            )}
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </>
  );
}
