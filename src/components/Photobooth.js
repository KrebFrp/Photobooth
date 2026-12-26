import React, { useCallback, useEffect, useRef, useState } from "react";
import CapturePanel from "./CapturePanel";
import DecoratePanel from "./DecoratePanel";
import QrDownloadModal from "./QrDownloadModal";
import {
  FRAME_OPTIONS,
  PALETTE_COLORS,
  STRIP_LAYOUT,
} from "../data/photoboothConfig";
import { brandFrame, hitTestDecorItem, renderStripToCanvas } from "../utils/canvasRenderer";
import { playCountdownBeep, playShutterSound } from "../utils/sound";

function formatTodayDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

function FrameThumbnail({ frame }) {
  const preview = useRef(null);
  useEffect(() => {
    if (!frame.badge) return;
    const img = new Image();
    img.onload = () => {
      const canvas = preview.current;
      if (!canvas) return;
      canvas.getContext("2d").drawImage(brandFrame(img, frame.badge), 0, 0, canvas.width, canvas.height);
    };
    img.src = frame.src;
    return () => { img.onload = null; };
  }, [frame]);

  return frame.badge ? (
    <canvas ref={preview} width="400" height="1000" className="pb-frame-thumb" aria-hidden="true" />
  ) : (
    <img src={frame.src} alt={frame.name} className="pb-frame-thumb" />
  );
}

export default function Photobooth() {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const frameImgRef = useRef(null);
  const timerRef = useRef(null);
  const nextIdRef = useRef(1);

  // Navigation & Frame
  const [selectedFrame, setSelectedFrame] = useState(null);
  const layout = selectedFrame?.layout || STRIP_LAYOUT;
  const { slots, width: slotWidth, height: slotHeight, photoCount: shotCount } = layout;
  const [frameLoadedTick, setFrameLoadedTick] = useState(0);
  const [mode, setMode] = useState("photo"); // "photo" | "decorate"

  // Capture settings & state
  const [photos, setPhotos] = useState([]);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(null);
  const [mirrored, setMirrored] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [countdownSeconds, setCountdownSeconds] = useState(3);
  const [countdown, setCountdown] = useState(null);
  const [isAutoShooting, setIsAutoShooting] = useState(false);
  const [flashActive, setFlashActive] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  // Decoration studio state
  const [activeDecorTab, setActiveDecorTab] = useState("stickers");
  const [decorItems, setDecorItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [doodles, setDoodles] = useState([]);
  const [isDrawingDoodle, setIsDrawingDoodle] = useState(false);
  const [brushConfig, setBrushConfig] = useState({
    brush: "marker",
    color: PALETTE_COLORS[2].value,
    width: 18,
  });

  // Strip extras
  const [filterId, setFilterId] = useState("normal");
  const [overlayEffect, setOverlayEffect] = useState("none");
  const [showDateStamp, setShowDateStamp] = useState(false);
  const [dateText, setDateText] = useState(formatTodayDate);

  // Pointer dragging state
  const [draggingPhotoIdx, setDraggingPhotoIdx] = useState(null);
  const [draggingItemId, setDraggingItemId] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // QR Download modal
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrPreviewDataUrl, setQrPreviewDataUrl] = useState(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimer(), [clearTimer]);

  // Load frame image whenever selectedFrame changes
  useEffect(() => {
    if (!selectedFrame) {
      frameImgRef.current = null;
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.src = selectedFrame.src;
    img.onload = () => {
      if (cancelled) return;
      frameImgRef.current = brandFrame(img, selectedFrame.badge);
      setFrameLoadedTick((t) => t + 1);
    };
    return () => {
      cancelled = true;
    };
  }, [selectedFrame]);

  // Render canvas whenever any visual state updates
  useEffect(() => {
    renderStripToCanvas(canvasRef.current, {
      frameImg: frameImgRef.current,
      layout,
      photos,
      filterId,
      decorItems,
      doodles,
      overlayEffect,
      showDateStamp,
      dateText,
      selectedItemId: mode === "decorate" && activeDecorTab !== "doodle" ? selectedItemId : null,
      selectedSlotIndex: mode === "photo" ? selectedSlotIndex : null,
      showSelection: true,
    });
  }, [
    frameLoadedTick,
    layout,
    photos,
    filterId,
    decorItems,
    doodles,
    overlayEffect,
    showDateStamp,
    dateText,
    selectedItemId,
    selectedSlotIndex,
    mode,
    activeDecorTab,
  ]);

  const addPhoto = useCallback((img) => {
    setPhotos((prev) => {
      if (prev.length >= shotCount) return prev;
      const nextSlot = prev.length;
      // Cover-fit so photo always fills the slot completely
      const scale = Math.max(slotWidth / img.width, slotHeight / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (slotWidth - drawW) / 2;
      const offsetY = (slotHeight - drawH) / 2;

      const updated = [
        ...prev,
        { img, slotIndex: nextSlot, scale, zoom: 1, offsetX, offsetY },
      ];

      if (updated.length === shotCount) {
        setIsAutoShooting(false);
        setSelectedSlotIndex(null);
        setMode("decorate");
      }
      return updated;
    });
  }, [shotCount, slotWidth, slotHeight]);

  const takePhotoNow = useCallback(() => {
    if (!webcamRef.current) return;
    const src = webcamRef.current.getScreenshot();
    if (!src) return;

    playShutterSound(soundEnabled);
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 180);

    const img = new Image();
    img.src = src;
    img.onload = () => addPhoto(img);
  }, [addPhoto, soundEnabled]);

  const startCountdown = useCallback(() => {
    if (countdown !== null || photos.length >= shotCount) return;

    if (countdownSeconds === 0) {
      takePhotoNow();
      return;
    }

    clearTimer();
    let current = countdownSeconds;
    setCountdown(current);
    playCountdownBeep(soundEnabled, false);

    timerRef.current = setInterval(() => {
      current -= 1;
      if (current <= 0) {
        clearTimer();
        setCountdown(null);
        takePhotoNow();
      } else {
        setCountdown(current);
        playCountdownBeep(soundEnabled, current === 1);
      }
    }, 1000);
  }, [shotCount, countdown, countdownSeconds, photos.length, clearTimer, soundEnabled, takePhotoNow]);

  // Chain next shot when auto-shooting
  useEffect(() => {
    if (!isAutoShooting || mode !== "photo" || photos.length >= shotCount || countdown !== null) {
      return;
    }
    const timeout = setTimeout(() => {
      startCountdown();
    }, 650);
    return () => clearTimeout(timeout);
  }, [shotCount, isAutoShooting, mode, photos.length, countdown, startCountdown]);

  const handleStartAutoShoot = () => {
    if (photos.length >= shotCount || countdown !== null) return;
    setIsAutoShooting(true);
    startCountdown();
  };

  const handleCancelAutoShoot = () => {
    clearTimer();
    setCountdown(null);
    setIsAutoShooting(false);
  };

  const handleUploadPhoto = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, Math.max(0, shotCount - photos.length));
    e.target.value = "";
    // Decode in selection order so the first file always fills the first row.
    for (const file of files) {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      try {
        await img.decode();
        addPhoto(img);
      } catch {
        // Skip unreadable files and keep the remaining slots available.
      } finally {
        URL.revokeObjectURL(img.src);
      }
    }
  };

  const handleRedoLast = () => {
    if (!photos.length) return;
    setPhotos((prev) => prev.slice(0, -1));
    setSelectedSlotIndex(null);
  };

  const handleClearAllPhotos = () => {
    handleCancelAutoShoot();
    setPhotos([]);
    setSelectedSlotIndex(null);
  };

  const handleZoomPhoto = (slotIndex, newZoom) => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.slotIndex !== slotIndex) return p;
        const oldW = p.img.width * p.scale * (p.zoom || 1);
        const oldH = p.img.height * p.scale * (p.zoom || 1);
        const newW = p.img.width * p.scale * newZoom;
        const newH = p.img.height * p.scale * newZoom;

        // Keep center stationary while zooming, then clamp to slot bounds
        const rawX = p.offsetX - (newW - oldW) / 2;
        const rawY = p.offsetY - (newH - oldH) / 2;
        return {
          ...p,
          zoom: newZoom,
          offsetX: Math.min(Math.max(rawX, slotWidth - newW), 0),
          offsetY: Math.min(Math.max(rawY, slotHeight - newH), 0),
        };
      })
    );
  };

  const handleBack = () => {
    handleCancelAutoShoot();
    if (mode === "decorate") {
      setMode("photo");
      setSelectedItemId(null);
      return;
    }
    setSelectedFrame(null);
    setPhotos([]);
    setSelectedSlotIndex(null);
    setDecorItems([]);
    setDoodles([]);
    setSelectedItemId(null);
    setOverlayEffect("none");
    setShowDateStamp(false);
    setMode("photo");
  };

  // Decoration Actions
  const handleAddSticker = (src) => {
    const img = new Image();
    img.src = src;
    img.onload = () => {
      const id = nextIdRef.current++;
      const slotIdx = decorItems.length % slots.length;
      const baseSlot = slots[slotIdx];
      const offsetJitter = ((decorItems.length * 37) % 120) - 60;
      const newItem = {
        id,
        type: "sticker",
        img,
        x: baseSlot.x + slotWidth / 2 + offsetJitter,
        y: baseSlot.y + slotHeight / 2,
        size: 190,
        rotation: 0,
        flipX: false,
      };
      setDecorItems((prev) => [...prev, newItem]);
      setSelectedItemId(id);
    };
  };

  const handleAddText = ({ text, fontId, color }) => {
    const id = nextIdRef.current++;
    const slotIdx = decorItems.length % slots.length;
    const baseSlot = slots[slotIdx];
    const newItem = {
      id,
      type: "text",
      text,
      fontId,
      color,
      x: baseSlot.x + slotWidth / 2,
      y: baseSlot.y + slotHeight - 60,
      size: 72,
      rotation: 0,
      outline: true,
    };
    setDecorItems((prev) => [...prev, newItem]);
    setSelectedItemId(id);
  };

  const handleUpdateSelectedItem = (patch) => {
    if (selectedItemId == null) return;
    setDecorItems((prev) =>
      prev.map((item) => (item.id === selectedItemId ? { ...item, ...patch } : item))
    );
  };

  const handleDeleteSelected = useCallback(() => {
    if (selectedItemId == null) return;
    setDecorItems((prev) => prev.filter((item) => item.id !== selectedItemId));
    setSelectedItemId(null);
  }, [selectedItemId]);

  const handleBringForward = () => {
    if (selectedItemId == null) return;
    setDecorItems((prev) => {
      const idx = prev.findIndex((i) => i.id === selectedItemId);
      if (idx === -1 || idx === prev.length - 1) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(idx + 1, 0, moved);
      return next;
    });
  };

  const handleSendBackward = () => {
    if (selectedItemId == null) return;
    setDecorItems((prev) => {
      const idx = prev.findIndex((i) => i.id === selectedItemId);
      if (idx <= 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(idx - 1, 0, moved);
      return next;
    });
  };

  const handleDuplicateSelected = () => {
    const item = decorItems.find((i) => i.id === selectedItemId);
    if (!item) return;
    const id = nextIdRef.current++;
    const copy = {
      ...item,
      id,
      x: Math.min(1100, item.x + 48),
      y: Math.min(2900, item.y + 48),
    };
    setDecorItems((prev) => [...prev, copy]);
    setSelectedItemId(id);
  };

  const handleClearAllDecorations = () => {
    setDecorItems([]);
    setDoodles([]);
    setSelectedItemId(null);
    setOverlayEffect("none");
    setShowDateStamp(false);
  };

  // Keyboard shortcut to delete selected item (skip when typing in input)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedItemId != null &&
        mode === "decorate"
      ) {
        e.preventDefault();
        handleDeleteSelected();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedItemId, mode, handleDeleteSelected]);

  // Canvas pointer helpers
  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y } = getCanvasCoords(e);

    if (mode === "photo") {
      for (let i = photos.length - 1; i >= 0; i -= 1) {
        const p = photos[i];
        const slot = slots.find((candidate) =>
          candidate.photoIndex === p.slotIndex &&
          x >= candidate.x &&
          x <= candidate.x + slotWidth &&
          y >= candidate.y &&
          y <= candidate.y + slotHeight
        );
        if (slot) {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          setSelectedSlotIndex(p.slotIndex);
          setDraggingPhotoIdx(i);
          setDragOffset({
            x: x - p.offsetX,
            y: y - p.offsetY,
          });
          return;
        }
      }
      setSelectedSlotIndex(null);
      return;
    }

    if (mode === "decorate") {
      if (activeDecorTab === "doodle") {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        const id = nextIdRef.current++;
        setIsDrawingDoodle(true);
        setDoodles((prev) => [
          ...prev,
          {
            id,
            brush: brushConfig.brush,
            color: brushConfig.color,
            width: brushConfig.width,
            points: [{ x, y }],
          },
        ]);
        return;
      }

      const ctx = canvas.getContext("2d");
      for (let i = decorItems.length - 1; i >= 0; i -= 1) {
        const item = decorItems[i];
        if (hitTestDecorItem(ctx, item, x, y)) {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          setSelectedItemId(item.id);
          setDraggingItemId(item.id);
          setDragOffset({ x: x - item.x, y: y - item.y });
          return;
        }
      }
      setSelectedItemId(null);
    }
  };

  const handlePointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y } = getCanvasCoords(e);

    if (draggingPhotoIdx !== null && mode === "photo") {
      setPhotos((prev) =>
        prev.map((p, idx) => {
          if (idx !== draggingPhotoIdx) return p;
          const w = p.img.width * p.scale * (p.zoom || 1);
          const h = p.img.height * p.scale * (p.zoom || 1);
          const nextX = Math.min(Math.max(x - dragOffset.x, slotWidth - w), 0);
          const nextY = Math.min(Math.max(y - dragOffset.y, slotHeight - h), 0);
          return { ...p, offsetX: nextX, offsetY: nextY };
        })
      );
      return;
    }

    if (mode === "decorate" && isDrawingDoodle && activeDecorTab === "doodle") {
      setDoodles((prev) => {
        if (!prev.length) return prev;
        const last = prev[prev.length - 1];
        const updatedLast = { ...last, points: [...last.points, { x, y }] };
        return [...prev.slice(0, -1), updatedLast];
      });
      return;
    }

    if (draggingItemId !== null && mode === "decorate") {
      setDecorItems((prev) =>
        prev.map((item) =>
          item.id === draggingItemId
            ? { ...item, x: x - dragOffset.x, y: y - dragOffset.y }
            : item
        )
      );
    }
  };

  const handlePointerUp = () => {
    setDraggingPhotoIdx(null);
    setDraggingItemId(null);
    setIsDrawingDoodle(false);
  };

  // Render clean full-res PNG data URL without selection outlines
  const exportCleanPngDataUrl = () => {
    if (!frameImgRef.current) return null;
    const exportCanvas = document.createElement("canvas");
    renderStripToCanvas(exportCanvas, {
      frameImg: frameImgRef.current,
      layout,
      photos,
      filterId,
      decorItems,
      doodles,
      overlayEffect,
      showDateStamp,
      dateText,
      showSelection: false,
    });
    return exportCanvas.toDataURL("image/png");
  };

  // Download clean full-res PNG
  const downloadPhoto = () => {
    const dataUrl = exportCleanPngDataUrl();
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `KrebBooth-photostrip-${Date.now()}.png`;
    a.click();
  };

  const openQrDownload = () => {
    const dataUrl = exportCleanPngDataUrl();
    if (!dataUrl) return;
    setQrPreviewDataUrl(dataUrl);
    setQrModalOpen(true);
  };

  const handleStartNewSession = () => {
    handleCancelAutoShoot();
    setQrModalOpen(false);
    setQrPreviewDataUrl(null);
    setSelectedFrame(null);
    setPhotos([]);
    setSelectedSlotIndex(null);
    setDecorItems([]);
    setDoodles([]);
    setSelectedItemId(null);
    setOverlayEffect("none");
    setShowDateStamp(false);
    setFilterId("normal");
    setMode("photo");
  };

  const selectedItem = decorItems.find((i) => i.id === selectedItemId) || null;
  const hasAnyDecorations =
    decorItems.length > 0 || doodles.length > 0 || overlayEffect !== "none" || showDateStamp;

  const stepIndex = !selectedFrame ? 1 : mode === "photo" ? 2 : 3;

  return (
    <div className="pb-shell">
      {/* Stepper + Navigation Bar */}
      <div className="pb-topbar">
        <div className="pb-topbar-left">
          {selectedFrame && (
            <button type="button" className="pb-btn pb-btn-secondary" onClick={handleBack}>
              {mode === "decorate" ? "← Photos" : "← Frames"}
            </button>
          )}
        </div>

        <h2 className="pb-stage-title">
          {!selectedFrame
            ? "₊✩‧₊˚ Select a Frame ౨ৎ ˚₊✩‧₊"
            : mode === "photo"
              ? `⋆｡‧˚ʚ Smile for ${shotCount} Shots! ɞ˚‧｡⋆`
              : ". ݁₊ ⊹ . ݁ Decorate Your Strip . ⊹ ₊ ݁."}
        </h2>

        <div className="pb-stepper" aria-label="Photobooth progress">
          {[
            { num: 1, label: "Frame" },
            { num: 2, label: "Snap" },
            { num: 3, label: "Decorate" },
          ].map((s) => (
            <span
              key={s.num}
              className={`pb-step-badge ${stepIndex === s.num ? "active" : ""} ${
                stepIndex > s.num ? "done" : ""
              }`}
            >
              {s.num}. {s.label}
            </span>
          ))}
        </div>
      </div>

      {/* Stage 1: Frame Picker */}
      {!selectedFrame ? (
        <div className="pb-frame-grid">
          {FRAME_OPTIONS.map((frame) => (
            <button
              key={frame.id}
              type="button"
              className="pb-frame-card"
              onClick={() => setSelectedFrame(frame)}
            >
              <FrameThumbnail frame={frame} />
              <div className="pb-frame-meta">
                <span className="pb-frame-name">{frame.name}</span>
                <span className="pb-frame-sub">{frame.subtitle}</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        /* Stage 2 & 3: Workspace + Strip Preview */
        <div className="pb-workspace">
          {mode === "photo" ? (
            <CapturePanel
              layout={layout}
              webcamRef={webcamRef}
              mirrored={mirrored}
              onToggleMirrored={() => setMirrored((m) => !m)}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((s) => !s)}
              countdownSeconds={countdownSeconds}
              onChangeCountdownSeconds={setCountdownSeconds}
              countdown={countdown}
              isAutoShooting={isAutoShooting}
              flashActive={flashActive}
              filterId={filterId}
              onChangeFilter={setFilterId}
              photos={photos}
              selectedSlotIndex={selectedSlotIndex}
              onSelectSlot={setSelectedSlotIndex}
              onZoomPhoto={handleZoomPhoto}
              onCaptureSingle={startCountdown}
              onStartAutoShoot={handleStartAutoShoot}
              onCancelAutoShoot={handleCancelAutoShoot}
              onUploadPhoto={handleUploadPhoto}
              onRedoLast={handleRedoLast}
              onClearAll={handleClearAllPhotos}
              onGoToDecorate={() => {
                setSelectedSlotIndex(null);
                setMode("decorate");
              }}
              cameraError={cameraError}
              onCameraError={() => setCameraError(true)}
              onCameraReady={() => setCameraError(false)}
            />
          ) : (
            <DecoratePanel
              activeTab={activeDecorTab}
              onChangeTab={(tab) => {
                setActiveDecorTab(tab);
                if (tab === "doodle") {
                  setSelectedItemId(null);
                }
              }}
              onAddSticker={handleAddSticker}
              onAddText={handleAddText}
              selectedItem={selectedItem}
              onUpdateSelectedItem={handleUpdateSelectedItem}
              onBringForward={handleBringForward}
              onSendBackward={handleSendBackward}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              brushConfig={brushConfig}
              onChangeBrushConfig={setBrushConfig}
              doodlesCount={doodles.length}
              onUndoDoodle={() => setDoodles((prev) => prev.slice(0, -1))}
              onClearDoodles={() => setDoodles([])}
              filterId={filterId}
              onChangeFilter={setFilterId}
              overlayEffect={overlayEffect}
              onChangeOverlayEffect={setOverlayEffect}
              showDateStamp={showDateStamp}
              onToggleDateStamp={() => setShowDateStamp((s) => !s)}
              dateText={dateText}
              onChangeDateText={setDateText}
              onClearAllDecorations={handleClearAllDecorations}
              hasAnyDecorations={hasAnyDecorations}
            />
          )}

          {/* Strip Preview Column */}
          <div className={selectedFrame.layout ? "pb-preview-col pb-wide" : "pb-preview-col"}>
            <div className="pb-canvas-card">
              <canvas
                ref={canvasRef}
                className={`pb-strip-canvas ${
                  mode === "decorate" && activeDecorTab === "doodle" ? "drawing" : ""
                }`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              />
            </div>

            <p className="pb-canvas-tip">
              {mode === "photo"
                ? "Tip: Drag any photo on the strip to adjust its framing"
                : activeDecorTab === "doodle"
                  ? "Tip: Drag across the strip to draw doodles"
                  : "Tip: Drag stickers or captions to place them anywhere"}
            </p>

            {mode === "decorate" && (
              <div className="pb-export-stack">
                <button
                  type="button"
                  className="pb-btn pb-btn-download"
                  onClick={openQrDownload}
                >
                  📱 Scan QR to Download
                </button>
                <button
                  type="button"
                  className="pb-btn pb-btn-secondary pb-btn-full"
                  onClick={downloadPhoto}
                >
                  ⬇ Save PNG on This PC
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <QrDownloadModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        previewDataUrl={qrPreviewDataUrl}
        frameName={selectedFrame?.name}
        onDownloadLocal={downloadPhoto}
        onStartNewSession={handleStartNewSession}
      />
    </div>
  );
}
