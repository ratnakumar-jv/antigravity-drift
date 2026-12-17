import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const docsDir = path.join(__dirname, "docs");

app.disable("x-powered-by");

app.get("/healthz", (_req, res) => {
  res.status(200).json({ ok: true });
});

app.use(
  express.static(docsDir, {
    etag: true,
    maxAge: "5m",
    setHeaders(res, filePath) {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      }
    },
  })
);

app.get("/{*splat}", (_req, res) => {
  res.sendFile(path.join(docsDir, "index.html"));
});

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";

app.listen(port, host, () => {
  console.log(`Antigravity Drift listening on http://localhost:${port}`);
});
