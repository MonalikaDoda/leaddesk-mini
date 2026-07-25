import { useState } from "react";
import { api } from "../api";
import Footer from "../components/Footer";

const BUDGET_OPTIONS = [
  { value: "", label: "Select a range" },
  { value: "<1k", label: "Under $1,000" },
  { value: "1k-5k", label: "$1,000 – $5,000" },
  { value: "5k-20k", label: "$5,000 – $20,000" },
  { value: "20k+", label: "$20,000+" },
];

const EMPTY = { name: "", email: "", budgetRange: "", message: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = "Name must be at least 2 characters.";
  if (!EMAIL_RE.test(form.email.trim())) errors.email = "Enter a valid email address.";
  if (!form.budgetRange) errors.budgetRange = "Select a budget range.";
  if (form.message.trim().length < 10) errors.message = "Tell us a bit more (10+ characters).";
  return errors;
}

export default function Landing() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState("idle"); // idle | submitting | done

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleBlur(field) {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors(validate({ ...form }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validate(form);
    setErrors(clientErrors);
    setTouched({ name: true, email: true, budgetRange: true, message: true });

    if (Object.keys(clientErrors).length > 0) return;

    setStatus("submitting");
    try {
      await api.createLead(form);
      setStatus("done");
      setForm(EMPTY);
      setTouched({});
    } catch (err) {
      setStatus("idle");
      if (err.fieldErrors) {
        // Server found something the client check missed — surface it the
        // same way so the user sees one consistent error format.
        const mapped = {};
        Object.entries(err.fieldErrors).forEach(([k, v]) => (mapped[k] = v));
        setErrors(mapped);
      } else {
        setErrors({ form: err.message || "Something went wrong. Try again." });
      }
    }
  }

  if (status === "done") {
    return (
      <div className="wrap" style={{ paddingTop: 96, paddingBottom: 96 }}>
        <h1 style={{ fontSize: 30 }}>Got it.</h1>
        <p style={{ color: "var(--muted)", maxWidth: 420 }}>
          Your message is in the queue. Someone from the team will follow up
          shortly.
        </p>
        <button className="btn-primary" onClick={() => setStatus("idle")}>
          Send another
        </button>
        <Footer />
      </div>
    );
  }

  return (
    <div>
      <div className="wrap" style={{ paddingTop: 72, paddingBottom: 40 }}>
        <p style={{ textTransform: "uppercase", letterSpacing: "0.14em", fontSize: 12, color: "var(--muted)", fontFamily: "Menlo, monospace" }}>
          LeadDesk Mini
        </p>
        <h1 style={{ fontSize: 40, lineHeight: 1.1, marginTop: 8, marginBottom: 16, maxWidth: 520 }}>
          Tell us what you're building. We'll tell you if we're the right fit.
        </h1>
        <p style={{ color: "var(--muted)", maxWidth: 460, marginBottom: 40 }}>
          Four fields, thirty seconds. No account needed.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              onBlur={() => handleBlur("name")}
              placeholder="Jordan Rivera"
            />
            {touched.name && errors.name && <div className="field-error">{errors.name}</div>}
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              onBlur={() => handleBlur("email")}
              placeholder="jordan@company.com"
            />
            {touched.email && errors.email && <div className="field-error">{errors.email}</div>}
          </div>

          <div className="field">
            <label htmlFor="budget">Budget range</label>
            <select
              id="budget"
              value={form.budgetRange}
              onChange={(e) => update("budgetRange", e.target.value)}
              onBlur={() => handleBlur("budgetRange")}
            >
              {BUDGET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {touched.budgetRange && errors.budgetRange && (
              <div className="field-error">{errors.budgetRange}</div>
            )}
          </div>

          <div className="field">
            <label htmlFor="message">What are you looking to build?</label>
            <textarea
              id="message"
              rows={5}
              value={form.message}
              onChange={(e) => update("message", e.target.value)}
              onBlur={() => handleBlur("message")}
              placeholder="A bit of context helps us route this to the right person."
            />
            {touched.message && errors.message && (
              <div className="field-error">{errors.message}</div>
            )}
          </div>

          {errors.form && <div className="field-error" style={{ marginBottom: 16 }}>{errors.form}</div>}

          <button className="btn-primary" type="submit" disabled={status === "submitting"}>
            {status === "submitting" ? "Sending…" : "Send message"}
          </button>
        </form>
      </div>
      <Footer />
    </div>
  );
}
