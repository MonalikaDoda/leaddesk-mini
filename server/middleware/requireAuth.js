import jwt from "jsonwebtoken";

// Protects admin-only routes. Expects the JWT in an httpOnly cookie
// (set by /api/auth/login) rather than trusting a header the client
// could forge.
export default function requireAuth(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = { id: payload.sub, email: payload.email };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Session invalid or expired" });
  }
}
