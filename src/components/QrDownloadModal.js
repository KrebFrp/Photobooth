import React, { useCallback, useEffect, useMemo, useState } from "react";
import { generateQrMatrix } from "../utils/qrCode";

// Preserve existing booths’ saved share server settings across the rebrand.
const STORAGE_KEY = "jiggleduo_share_server_url";

function getBuiltInServerUrl() {
  if (process.env.REACT_APP_SHARE_SERVER_URL) {
    return process.env.REACT_APP_SHARE_SERVER_URL.replace(/\/+$/, "");
  }
  if (typeof window !== "undefined") {
    const { protocol, hostname, port, origin } = window.location;
    if (port === "3000") {
      return `${protocol}//${hostname}:4000`;
    }
    return origin;
  }
  return "http://localhost:4000";
}

function getDefaultServerUrl() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  return getBuiltInServerUrl();
}

function QrSvg({ value, size = 220 }) {
  const qr = useMemo(() => {
    try {
      return generateQrMatrix(value);
    } catch {
      return null;
    }
  }, [value]);

  if (!qr) return null;

  const quiet = 4;
  const total = qr.size + quiet * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      role="img"
      aria-label={`QR code for ${value}`}
      className="pb-qr-svg"
      shapeRendering="crispEdges"
    >
      <rect x="0" y="0" width={total} height={total} fill="#ffffff" />
      {qr.modules.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width="1"
              height="1"
              fill="#1a110e"
            />
          ) : null
        )
      )}
    </svg>
  );
}

export default function QrDownloadModal({
  isOpen,
  onClose,
  previewDataUrl,
  frameName,
  onDownloadLocal,
  onStartNewSession,
}) {
  const [serverUrl, setServerUrl] = useState(getDefaultServerUrl);
  const [draftServerUrl, setDraftServerUrl] = useState(getDefaultServerUrl);
  const [showSettings, setShowSettings] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | uploading | ready | error
  const [shareResult, setShareResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const uploadStrip = useCallback(
    async (targetServer) => {
      if (!previewDataUrl) return;
      const base = targetServer.replace(/\/+$/, "");
      setStatus("uploading");
      setErrorMsg("");
      setShareResult(null);

      try {
        const headers = { "Content-Type": "application/json" };
        if (base.includes("ngrok")) {
          headers["ngrok-skip-browser-warning"] = "true";
        }
        const res = await fetch(`${base}/api/photos`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            imageDataUrl: previewDataUrl,
            frameName: frameName || "KrebBooth Photo Strip",
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Could not create QR share link.");
        }
        setShareResult(data);
        setStatus("ready");
      } catch (err) {
        setStatus("error");
        setErrorMsg(
          err?.message || "Could not reach the QR Share Server."
        );
      }
    },
    [previewDataUrl, frameName]
  );

  useEffect(() => {
    if (!isOpen || !previewDataUrl) return;
    uploadStrip(serverUrl);
  }, [isOpen, previewDataUrl, serverUrl, uploadStrip]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!shareResult?.viewUrl) return;
    try {
      await navigator.clipboard.writeText(shareResult.viewUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleSaveServerUrl = (e) => {
    e.preventDefault();
    const cleaned = draftServerUrl.trim().replace(/\/+$/, "");
    if (!cleaned) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, cleaned);
    } catch {
      // ignore storage errors
    }
    setServerUrl(cleaned);
    setShowSettings(false);
  };

  const handleResetServerUrl = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    const fallback = getBuiltInServerUrl();
    setDraftServerUrl(fallback);
    setServerUrl(fallback);
    setShowSettings(false);
  };

  const isPublicUrl = Boolean(
    shareResult?.viewUrl &&
      shareResult.viewUrl.startsWith("https://")
  );

  return (
    <div className="pb-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="qr-modal-title">
      <div className="pb-modal-card">
        <button
          type="button"
          className="pb-modal-close"
          onClick={onClose}
          aria-label="Close QR download modal"
        >
          ✕
        </button>

        <h3 id="qr-modal-title" className="pb-modal-title">
          ✿ Scan QR to Save Your Strip ✿
        </h3>

        <div className="pb-qr-layout">
          {previewDataUrl && (
            <img
              src={previewDataUrl}
              alt="Finished KrebBooth strip"
              className="pb-qr-strip-preview"
            />
          )}

          <div className="pb-qr-content">
            {status === "uploading" && (
              <div className="pb-qr-state">
                <div className="pb-spinner" aria-hidden="true" />
                <p>Preparing your QR code...</p>
              </div>
            )}

            {status === "ready" && shareResult && (
              <div className="pb-qr-ready">
                <div className="pb-qr-frame">
                  <QrSvg value={shareResult.viewUrl} size={210} />
                </div>
                <span className={`pb-qr-scope-pill ${isPublicUrl ? "public" : "local"}`}>
                  {isPublicUrl
                    ? "🌐 Public Link (works on Mobile Data & Wi-Fi)"
                    : "📶 Same-Wi-Fi Link (open Settings for Mobile Data)"}
                </span>
                <p className="pb-qr-instructions">
                  Point your phone camera at the QR code above to open and download your PNG photo strip!
                </p>
                <div className="pb-qr-link-box">
                  <span className="pb-qr-url" title={shareResult.viewUrl}>
                    {shareResult.viewUrl}
                  </span>
                  <button type="button" className="pb-mini-btn" onClick={handleCopy}>
                    {copied ? "✓ Copied" : "Copy"}
                  </button>
                </div>
              </div>
            )}

            {status === "error" && (
              <div className="pb-qr-error">
                <p className="pb-qr-error-title">QR Share Server isn’t connected</p>
                <p className="pb-qr-error-desc">
                  To let phones on your Wi-Fi scan &amp; download, run{" "}
                  <code>npm run share-server</code> in your project folder, then tap Retry.
                </p>
                <p className="pb-qr-error-detail">({errorMsg})</p>
                <button
                  type="button"
                  className="pb-btn pb-btn-pink"
                  onClick={() => uploadStrip(serverUrl)}
                >
                  ⟳ Retry QR Connection
                </button>
              </div>
            )}

            <div className="pb-qr-actions">
              <button
                type="button"
                className="pb-btn pb-btn-secondary"
                onClick={onDownloadLocal}
              >
                ⬇ Save on This PC
              </button>
              <button
                type="button"
                className="pb-btn pb-btn-primary"
                onClick={onStartNewSession}
              >
                ✦ Next Customer
              </button>
            </div>

            <button
              type="button"
              className="pb-link-toggle"
              onClick={() => setShowSettings((s) => !s)}
            >
              {showSettings ? "Hide Share Server Settings" : "⚙ Share Server Settings"}
            </button>

            {showSettings && (
              <div className="pb-server-settings">
                <form onSubmit={handleSaveServerUrl} className="pb-server-form">
                  <input
                    type="url"
                    value={draftServerUrl}
                    onChange={(e) => setDraftServerUrl(e.target.value)}
                    placeholder="https://your-tunnel.lhr.life"
                    className="pb-input"
                    aria-label="Share server URL"
                  />
                  <button type="submit" className="pb-btn pb-btn-pink">
                    Save
                  </button>
                  <button
                    type="button"
                    className="pb-btn pb-btn-secondary"
                    onClick={handleResetServerUrl}
                  >
                    Reset
                  </button>
                </form>
                <p className="pb-hint">
                  Paste your public tunnel or deployed server URL (e.g.{" "}
                  <code>https://...lhr.life</code> or <code>https://...trycloudflare.com</code>) so
                  customers can scan on mobile data.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
