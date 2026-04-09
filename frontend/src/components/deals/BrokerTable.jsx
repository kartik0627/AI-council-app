import { Mail, Phone } from "lucide-react";

export default function BrokerTable({ brokers }) {
  if (!brokers?.length) return null;

  return (
    <div style={{
      background: "#12132A",
      border: "1px solid #1E2040",
      borderRadius: 12,
      overflow: "hidden",
    }}>
      <div style={{
        padding: "12px 16px",
        borderBottom: "1px solid #1E2040",
        display: "flex", alignItems: "center", gap: 8,
      }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#38BDF8" }}>👥 MA IBBA Brokers</span>
        <span style={{
          fontSize: 10, padding: "2px 8px", borderRadius: 99,
          background: "rgba(56,189,248,0.12)", color: "#38BDF8",
        }}>
          {brokers.length}
        </span>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #1E2040" }}>
              {["Name", "Company", "Email", "Phone", "Status"].map(h => (
                <th key={h} style={{
                  padding: "8px 14px", textAlign: "left",
                  fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
                  color: "#4B5563", textTransform: "uppercase",
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {brokers.map((b, i) => (
              <tr
                key={i}
                style={{ borderBottom: "1px solid #1A1B30" }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
              >
                <td style={{ padding: "10px 14px", color: "#E8ECF8", fontWeight: 600 }}>{b.name || "—"}</td>
                <td style={{ padding: "10px 14px", color: "#6B7280" }}>{b.company || "—"}</td>
                <td style={{ padding: "10px 14px" }}>
                  {b.email
                    ? <a href={`mailto:${b.email}`} style={{ color: "#A78BFA", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                        <Mail size={10} />{b.email}
                      </a>
                    : <span style={{ color: "#374151" }}>—</span>}
                </td>
                <td style={{ padding: "10px 14px" }}>
                  {b.phone
                    ? <a href={`tel:${b.phone}`} style={{ color: "#6B7280", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                        <Phone size={10} />{b.phone}
                      </a>
                    : <span style={{ color: "#374151" }}>—</span>}
                </td>
                <td style={{ padding: "10px 14px" }}>
                  {b.status && (
                    <span style={{
                      fontSize: 10, padding: "2px 8px", borderRadius: 99,
                      background: "#1A1B30", color: "#6B7280",
                    }}>
                      {b.status}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
