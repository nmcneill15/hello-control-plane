// Hello Control Plane: a tiny, dependency-free web app for testing onboarding.
// It answers on PORT (default 8080) and reports where it is running.

const http = require("node:http");
const os = require("node:os");

const PORT = Number(process.env.PORT) || 8080;
const startedAt = Date.now();
let requests = 0;

// Control Plane sets CPLN_* variables on every workload (org, GVC, location...).
// Show those, but never anything that looks like a credential.
function platformInfo() {
  const info = {};
  for (const key of Object.keys(process.env).sort()) {
    if (!key.startsWith("CPLN_")) continue;
    if (/TOKEN|SECRET|KEY|PASSWORD/i.test(key)) continue;
    info[key] = process.env[key];
  }
  return info;
}

function snapshot() {
  return {
    message: "Hello from Control Plane",
    location: process.env.CPLN_LOCATION || "local",
    replica: os.hostname(),
    requests,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    time: new Date().toISOString(),
    platform: platformInfo(),
  };
}

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(data) {
  const rows = [
    ["Served from", data.location],
    ["Replica", data.replica],
    ["Requests handled", data.requests],
    ["Uptime", `${data.uptimeSeconds}s`],
    ...Object.entries(data.platform),
  ]
    .map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
    .join("");

  const note = Object.keys(data.platform).length
    ? "Refresh to see which location and replica answers."
    : "No CPLN_* variables found, so this copy is running outside Control Plane.";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hello Control Plane</title>
<style>
  :root { color-scheme: light dark; --fg: #111; --muted: #666; --line: #ddd; --bg: #fff; --ok: #0a7d3c; }
  @media (prefers-color-scheme: dark) {
    :root { --fg: #f2f2f2; --muted: #9a9a9a; --line: #333; --bg: #111; --ok: #4ade80; }
  }
  body { margin: 0; background: var(--bg); color: var(--fg);
         font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 640px; margin: 0 auto; padding: 56px 20px; }
  .status { color: var(--ok); font-weight: 600; margin: 0 0 8px; }
  h1 { font-size: 40px; line-height: 1.1; margin: 0 0 32px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 10px 0; border-top: 1px solid var(--line); vertical-align: top; }
  th { color: var(--muted); font-weight: 400; width: 45%; padding-right: 16px; }
  td { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14px; word-break: break-word; }
  p.note { color: var(--muted); margin-top: 24px; }
  a { color: inherit; }
</style>
</head>
<body>
<main>
  <p class="status">&#9679; Running</p>
  <h1>${escapeHtml(data.message)}</h1>
  <table>${rows}</table>
  <p class="note">${escapeHtml(note)} Also: <a href="/api/info">/api/info</a>, <a href="/healthz">/healthz</a>.</p>
</main>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;

  if (path === "/healthz") {
    res.writeHead(200, { "content-type": "text/plain" });
    return res.end("ok\n");
  }

  if (path === "/api/info") {
    requests += 1;
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    return res.end(JSON.stringify(snapshot(), null, 2) + "\n");
  }

  if (path === "/") {
    requests += 1;
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    return res.end(page(snapshot()));
  }

  res.writeHead(404, { "content-type": "text/plain" });
  res.end("not found\n");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`hello-control-plane listening on port ${PORT}`);
});

// Shut down cleanly when the platform stops or replaces the container.
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
