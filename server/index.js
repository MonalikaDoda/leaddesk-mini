import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import leadsRouter from "./routes/leads.js";
import authRouter from "./routes/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, ".env") });
const app = express();

app.use(express.json());
app.use(cookieParser());

// CORS only matters if the frontend is ever served from a different origin
// (e.g. local dev on :5173 talking to the API on :5000). When Express also
// serves the built frontend below, requests are same-origin and this is a
// no-op — but it's harmless to leave on for local dev.
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true, // required so the httpOnly cookie is sent/accepted
  })
);

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/leads", leadsRouter);
app.use("/api/auth", authRouter);

// Serve the built React app (client/dist) so the whole product is one
// Render service on one origin — no cross-site cookie issues, no second
// hosting account. `npm run build` in /client must run before this, which
// the root package.json's build script (below) handles.
const clientDist = path.join(__dirname, "../client/dist");
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

// Basic error handler so a thrown error returns JSON instead of an HTML
// stack trace to the client.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  });
