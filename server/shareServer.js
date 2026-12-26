const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

const DEFAULT_PORT = Number(process.env.PORT || 4000);
const MAX_BODY_BYTES = 25 * 1024 * 1024;
const MAX_SHARES = 200;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function getLanIp() {
  if (process.env.PUBLIC_HOST) {
    return process.env.PUBLIC_HOST;
  }
  const nets = os.networkInterfaces();
  const candidates = [];

  for (const [ifaceName, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== "IPv4" || addr.internal) continue;
      if (addr.address.startsWith("169.254.")) continue;

      const lower = ifaceName.toLowerCase();
      const isVirtual =
        lower.includes("vethernet") ||
        lower.includes("wsl") ||
        lower.includes("virtual") ||
        lower.includes("vmware") ||
        lower.includes("vbox") ||
        lower.includes("docker") ||
        lower.includes("hyper-v") ||
        lower.includes("radmin") ||
        lower.includes("tailscale") ||
        lower.includes("wireguard") ||
        lower.includes("hamachi") ||
        lower.includes("zerotier") ||
        lower.includes("vpn") ||
        lower.includes("tunnel") ||
        addr.address.startsWith("192.168.56.");

      const isWifiOrEth =
        lower.includes("wi-fi") ||
        lower.includes("wifi") ||
        lower.includes("wlan") ||
        lower.includes("ethernet") ||
        lower.includes("eth") ||
        lower.includes("en0");

      let score = 1;
      if (!isVirtual) score += 10;
      if (isWifiOrEth) score += 5;
      if (addr.address.startsWith("192.168.")) score += 3;
      else if (addr.address.startsWith("10.")) score += 2;

      candidates.push({ address: addr.address, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.length ? candidates[0].address : "127.0.0.1";
}

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, ngrok-skip-browser-warning");
}

function sendJson(res, status, payload) {
  setCorsHeaders(res);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function renderMobileDownloadPage({ id, frameName }) {
  const safeName = String(frameName || "KrebBooth Photo Strip")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="icon" href="/assets/logo/krebbooth.svg" />
  <title>Save Your Photo Strip - KrebBooth</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: "Trebuchet MS", -apple-system, BlinkMacSystemFont, sans-serif;
      color: #6b4236;
      background: linear-gradient(180deg, #fdf2ee 0%, #ffe8ef 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 24px 16px 40px;
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: rgba(255, 252, 248, 0.96);
      border: 2px solid #ead2c8;
      border-radius: 24px;
      padding: 20px;
      box-shadow: 0 14px 36px rgba(140, 91, 74, 0.14);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      text-align: center;
    }
    h1 {
      margin: 0;
      font-size: 1.45rem;
    }
    .subtitle {
      margin: 0;
      font-size: 0.95rem;
      color: #9e7467;
    }
    .strip-img {
      width: 100%;
      max-width: 260px;
      border-radius: 14px;
      box-shadow: 0 10px 26px rgba(140, 91, 74, 0.18);
      border: 2px solid #f0dcd4;
    }
    .download-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: 14px 20px;
      border-radius: 14px;
      background: linear-gradient(135deg, #ff7aa2, #f26d85);
      border: 2px solid #c94e68;
      color: #fff;
      font-size: 1.08rem;
      font-weight: bold;
      text-decoration: none;
      box-shadow: 0 8px 20px rgba(242, 109, 133, 0.28);
    }
    .tip {
      margin: 0;
      font-size: 0.85rem;
      color: #9e7467;
      line-height: 1.4;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>✿ ${safeName} ✿</h1>
    <p class="subtitle">Your KrebBooth photo strip is ready!</p>
    <img src="/img/${id}.png" alt="KrebBooth Photo Strip" class="strip-img" />
    <a href="/download/${id}" download="KrebBooth-photostrip.png" class="download-btn">
      ⬇ Save Photo Strip (PNG)
    </a>
    <p class="tip">
      On iPhone/Safari: tap <strong>Save Photo Strip</strong>, or press &amp; hold the photo above and choose <strong>Save to Photos</strong>.
    </p>
  </div>
</body>
</html>`;
}

function createShareServer(options = {}) {
  const shareDir = options.shareDir || path.join(process.cwd(), ".booth-shares");
  const buildDir = options.buildDir || path.join(process.cwd(), "build");
  const port = options.port ?? DEFAULT_PORT;

  fs.mkdirSync(shareDir, { recursive: true });
  const shares = new Map();

  const cleanupOldShares = () => {
    const now = Date.now();
    for (const [id, entry] of shares.entries()) {
      if (now - entry.createdAt > MAX_AGE_MS) {
        shares.delete(id);
        fs.unlink(entry.filePath, () => {});
      }
    }
    while (shares.size > MAX_SHARES) {
      const oldestKey = shares.keys().next().value;
      const oldest = shares.get(oldestKey);
      shares.delete(oldestKey);
      if (oldest) fs.unlink(oldest.filePath, () => {});
    }
  };

  const resolvePublicBaseUrl = (req, actualPort) => {
    if (process.env.PUBLIC_BASE_URL) {
      return process.env.PUBLIC_BASE_URL.replace(/\/+$/, "");
    }
    const hostHeader = req.headers.host || "";
    const hostNameOnly = hostHeader.split(":")[0].toLowerCase();
    const isLocal =
      !hostNameOnly || hostNameOnly === "localhost" || hostNameOnly === "127.0.0.1";
    const proto = req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
    if (!isLocal) {
      return `${proto}://${hostHeader}`;
    }
    const lanIp = getLanIp();
    return `http://${lanIp}:${actualPort}`;
  };

  const server = http.createServer((req, res) => {
    setCorsHeaders(res);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = reqUrl.pathname;

    // Health check endpoint
    if (req.method === "GET" && pathname === "/health") {
      sendJson(res, 200, { ok: true });
      return;
    }

    // Server info endpoint
    if (req.method === "GET" && pathname === "/api/info") {
      const actualPort = server.address()?.port || port;
      const lanIp = getLanIp();
      sendJson(res, 200, {
        ok: true,
        lanIp,
        port: actualPort,
        baseUrl: resolvePublicBaseUrl(req, actualPort),
      });
      return;
    }

    // Upload strip PNG for QR sharing
    if (req.method === "POST" && pathname === "/api/photos") {
      let bodySize = 0;
      const chunks = [];
      let aborted = false;

      req.on("data", (chunk) => {
        bodySize += chunk.length;
        if (bodySize > MAX_BODY_BYTES) {
          aborted = true;
          sendJson(res, 413, { ok: false, error: "Image is too large." });
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });

      req.on("end", () => {
        if (aborted) return;
        try {
          const raw = Buffer.concat(chunks).toString("utf8");
          const parsed = JSON.parse(raw);
          const dataUrl = parsed.imageDataUrl;
          if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/png;base64,")) {
            sendJson(res, 400, { ok: false, error: "Expected a base64 PNG data URL." });
            return;
          }

          const base64 = dataUrl.slice("data:image/png;base64,".length);
          const buffer = Buffer.from(base64, "base64");
          const id = crypto.randomBytes(6).toString("base64url");
          const filePath = path.join(shareDir, `${id}.png`);
          fs.writeFileSync(filePath, buffer);

          shares.set(id, {
            id,
            filePath,
            frameName: parsed.frameName || "KrebBooth Photo Strip",
            createdAt: Date.now(),
          });
          cleanupOldShares();

          const actualPort = server.address()?.port || port;
          const baseUrl = resolvePublicBaseUrl(req, actualPort);

          sendJson(res, 201, {
            ok: true,
            id,
            viewUrl: `${baseUrl}/p/${id}`,
            downloadUrl: `${baseUrl}/download/${id}`,
            imageUrl: `${baseUrl}/img/${id}.png`,
          });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: "Invalid JSON payload." });
        }
      });
      return;
    }

    // Mobile landing page
    if (req.method === "GET" && pathname.startsWith("/p/")) {
      const id = pathname.slice(3).replace(/[^a-zA-Z0-9_-]/g, "");
      const entry = shares.get(id);
      const filePath = entry ? entry.filePath : path.join(shareDir, `${id}.png`);
      if (!id || !fs.existsSync(filePath)) {
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h1>Photo strip expired or not found.</h1>");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        renderMobileDownloadPage(
          entry || { id, frameName: "KrebBooth Photo Strip" }
        )
      );
      return;
    }

    // Direct PNG image or download attachment
    if (
      req.method === "GET" &&
      (pathname.startsWith("/download/") || pathname.startsWith("/img/"))
    ) {
      const isDownload = pathname.startsWith("/download/");
      const rawId = isDownload
        ? pathname.slice("/download/".length)
        : pathname.slice("/img/".length).replace(/\.png$/, "");
      const id = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
      const entry = shares.get(id);
      const filePath = entry ? entry.filePath : path.join(shareDir, `${id}.png`);

      if (!id || !fs.existsSync(filePath)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }

      const headers = {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
      };
      if (isDownload) {
        headers["Content-Disposition"] = 'attachment; filename="KrebBooth-photostrip.png"';
      }
      res.writeHead(200, headers);
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // Optionally serve built React app if build/ exists
    if (req.method === "GET" && fs.existsSync(buildDir)) {
      const safeRel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const candidate = path.resolve(buildDir, safeRel);
      if (candidate.startsWith(path.resolve(buildDir)) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const ext = path.extname(candidate).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        fs.createReadStream(candidate).pipe(res);
        return;
      }
      const indexHtml = path.join(buildDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        fs.createReadStream(indexHtml).pipe(res);
        return;
      }
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  });

  return server;
}

if (require.main === module) {
  const server = createShareServer({ port: DEFAULT_PORT });
  server.listen(DEFAULT_PORT, "0.0.0.0", () => {
    const lanIp = getLanIp();
    console.log(`KrebBooth QR Share Server listening on:`);
    console.log(`  Local:   http://localhost:${DEFAULT_PORT}`);
    console.log(`  Wi-Fi:   http://${lanIp}:${DEFAULT_PORT}`);
  });
}

module.exports = { createShareServer, getLanIp };
