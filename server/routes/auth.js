import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: process.env.COOKIE_SECURE === "true" ? "none" : "lax",
  maxAge: 1000 * 60 * 60 * 8, // 8 hour session
};

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() });

  // Same response whether the email doesn't exist or the password is wrong —
  // don't leak which one it was.
  if (!admin) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = jwt.sign(
    { sub: admin._id.toString(), email: admin.email },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );

  res.cookie("token", token, COOKIE_OPTIONS);
  res.json({ email: admin.email });
});

router.post("/logout", (req, res) => {
  res.clearCookie("token", COOKIE_OPTIONS);
  res.json({ ok: true });
});

// Lets the frontend check "am I still logged in?" on page load without
// storing anything sensitive in localStorage.
router.get("/me", requireAuth, (req, res) => {
  res.json({ email: req.admin.email });
});

export default router;
