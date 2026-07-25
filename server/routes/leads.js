import { Router } from "express";
import Lead, { BUDGET_RANGE_VALUES, STATUS_VALUES } from "../models/Lead.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Server-side validation. Never trust the client — the React form validates
// too, but that's just UX; this is the real gate.
function validateLeadInput(body) {
  const errors = {};
  const { name, email, budgetRange, message } = body || {};

  if (!name || typeof name !== "string" || name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters";
  }
  if (!email || typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (!budgetRange || !BUDGET_RANGE_VALUES.includes(budgetRange)) {
    errors.budgetRange = "Select a valid budget range";
  }
  if (!message || typeof message !== "string" || message.trim().length < 10) {
    errors.message = "Message must be at least 10 characters";
  }

  return errors;
}

// PUBLIC — anyone can submit a lead
router.post("/", async (req, res) => {
  const errors = validateLeadInput(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  const { name, email, budgetRange, message } = req.body;

  const lead = await Lead.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    budgetRange,
    message: message.trim(),
  });

  res.status(201).json({ id: lead._id });
});

// ADMIN ONLY — list + search leads
router.get("/", requireAuth, async (req, res) => {
  const { q, status } = req.query;
  const filter = {};

  if (status && STATUS_VALUES.includes(status)) {
    filter.status = status;
  }

  if (q && q.trim()) {
    const term = q.trim();
    filter.$or = [
      { name: { $regex: term, $options: "i" } },
      { email: { $regex: term, $options: "i" } },
    ];
  }

  const leads = await Lead.find(filter).sort({ createdAt: -1 }).lean();
  res.json(leads);
});

// ADMIN ONLY — toggle status
router.patch("/:id/status", requireAuth, async (req, res) => {
  const { status } = req.body || {};

  if (!STATUS_VALUES.includes(status)) {
    return res.status(400).json({ error: "Invalid status value" });
  }

  const lead = await Lead.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  );

  if (!lead) {
    return res.status(404).json({ error: "Lead not found" });
  }

  res.json(lead);
});

export default router;
