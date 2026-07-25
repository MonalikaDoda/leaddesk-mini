import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import Footer from "../components/Footer";

const STATUSES = ["New", "Contacted", "Closed"];
const BADGE_CLASS = { New: "badge-new", Contacted: "badge-contacted", Closed: "badge-closed" };

export default function AdminDashboard({ me, onLoggedOut }) {
  const [leads, setLeads] = useState([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (q.trim()) params.q = q.trim();
      if (statusFilter) params.status = statusFilter;
      const data = await api.listLeads(params);
      setLeads(data);
      setError("");
    } catch (err) {
      if (err.status === 401) {
        navigate("/admin/login");
      } else {
        setError(err.message || "Failed to load leads");
      }
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, navigate]);

  useEffect(() => {
    const t = setTimeout(load, 250); // light debounce on search
    return () => clearTimeout(t);
  }, [load]);

  async function cycleStatus(lead) {
    const next = STATUSES[(STATUSES.indexOf(lead.status) + 1) % STATUSES.length];
    // Optimistic update so the click feels instant
    setLeads((ls) => ls.map((l) => (l._id === lead._id ? { ...l, status: next } : l)));
    try {
      await api.updateStatus(lead._id, next);
    } catch (err) {
      load(); // revert to server truth on failure
    }
  }

  async function handleLogout() {
    await api.logout();
    onLoggedOut();
    navigate("/admin/login");
  }

  return (
    <div>
      <div className="wrap" style={{ paddingTop: 48, paddingBottom: 40 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 24 }}>
          <div>
            <p style={{ textTransform: "uppercase", letterSpacing: "0.14em", fontSize: 12, color: "var(--muted)", fontFamily: "Menlo, monospace" }}>
              Admin
            </p>
            <h1 style={{ fontSize: 26, marginTop: 4 }}>Leads</h1>
          </div>
          <div style={{ textAlign: "right", fontSize: 12, color: "var(--muted)" }}>
            <div>{me?.email}</div>
            <button
              onClick={handleLogout}
              style={{ background: "none", border: "none", textDecoration: "underline", cursor: "pointer", padding: 0, marginTop: 4 }}
            >
              Sign out
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
          <input
            placeholder="Search name or email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ flex: 1, padding: "9px 11px", border: "1px solid var(--line)", borderRadius: 3, fontSize: 13 }}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: "9px 11px", border: "1px solid var(--line)", borderRadius: 3, fontSize: 13 }}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {error && <div className="field-error" style={{ marginBottom: 16 }}>{error}</div>}

        {loading ? (
          <p style={{ color: "var(--muted)", fontFamily: "Menlo, monospace", fontSize: 13 }}>Loading…</p>
        ) : leads.length === 0 ? (
          <p style={{ color: "var(--muted)", fontFamily: "Menlo, monospace", fontSize: 13 }}>
            No leads match this view yet.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Budget</th>
                <th>Message</th>
                <th>Received</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead._id}>
                  <td>{lead.name}</td>
                  <td>{lead.email}</td>
                  <td>{lead.budgetRange}</td>
                  <td style={{ maxWidth: 260 }}>{lead.message}</td>
                  <td>{new Date(lead.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      onClick={() => cycleStatus(lead)}
                      className={`badge ${BADGE_CLASS[lead.status]}`}
                      style={{ border: "1px solid var(--line)", cursor: "pointer" }}
                      title="Click to advance status"
                    >
                      {lead.status}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Footer />
    </div>
  );
}
