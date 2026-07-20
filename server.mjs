
import "dotenv/config";
import express from "express";
import { runStructuredAudit } from "./src/structured-audit-service.mjs";

const app = express();
const port = Number(process.env.PORT || 8000);

app.disable("x-powered-by");
app.use(express.json({ limit: "80kb" }));
app.use(express.static("."));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    modelConfigured: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL)
  });
});

app.post("/api/audit", async (req, res) => {
  try {
    const result = await runStructuredAudit(req.body);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Audit failed.";
    const status = /required|limit|configured/i.test(message) ? 400 : 502;
    res.status(status).json({ error: message });
  }
});

app.listen(port, () => {
  console.log(`BoundaryLens running at http://localhost:${port}`);
});
