import React from "react";
import Webcam from "react-webcam";
import { PHOTO_FILTERS, VIDEO_CONSTRAINTS } from "../data/photoboothConfig";

export default function CapturePanel({
  layout,
  webcamRef,
  mirrored,
  onToggleMirrored,
  soundEnabled,
  onToggleSound,
  countdownSeconds,
  onChangeCountdownSeconds,
  countdown,
  isAutoShooting,
  flashActive,
  filterId,
  onChangeFilter,
  photos,
  selectedSlotIndex,
  onSelectSlot,
  onZoomPhoto,
  onCaptureSingle,
  onStartAutoShoot,
  onCancelAutoShoot,
  onUploadPhoto,
  onRedoLast,
  onClearAll,
  onGoToDecorate,
  cameraError,
  onCameraError,
  onCameraReady,
}) {
  const activeFilter = PHOTO_FILTERS.find((f) => f.id === filterId) || PHOTO_FILTERS[0];
  const photoCount = photos.length;
  const { photoCount: shotCount, width, height } = layout;
  const canTakeMore = photoCount < shotCount;
  const selectedPhoto = photos.find((p) => p.slotIndex === selectedSlotIndex);

  return (
    <div className="pb-panel pb-capture-panel">
      {/* Progress & quick toggles */}
      <div className="pb-panel-header">
        <div className="pb-slot-pills" aria-label="Photo slots">
          {Array.from({ length: shotCount }, (_, idx) => {
            const filled = photos.some((p) => p.slotIndex === idx);
            const isSelected = selectedSlotIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                className={`pb-slot-pill ${filled ? "filled" : ""} ${isSelected ? "selected" : ""}`}
                onClick={() => onSelectSlot(isSelected ? null : idx)}
                title={filled ? `Select slot ${idx + 1} to pan/zoom` : `Slot ${idx + 1} empty`}
              >
                {filled ? `✓ ${idx + 1}` : idx + 1}
              </button>
            );
          })}
        </div>

        <div className="pb-mini-toggles">
          <button
            type="button"
            className={`pb-chip-btn ${mirrored ? "active" : ""}`}
            onClick={onToggleMirrored}
            title="Mirror camera horizontally"
          >
            ⇄ Mirror
          </button>
          <button
            type="button"
            className={`pb-chip-btn ${soundEnabled ? "active" : ""}`}
            onClick={onToggleSound}
            title="Toggle shutter sound"
          >
            {soundEnabled ? "♪ Sound" : "♪ Muted"}
          </button>
        </div>
      </div>

      {/* Webcam Frame */}
      <div className="pb-webcam-wrap" style={{ aspectRatio: width / height }}>
        {!cameraError ? (
          <Webcam
            audio={false}
            ref={webcamRef}
            forceScreenshotSourceSize
            screenshotFormat="image/png"
            videoConstraints={VIDEO_CONSTRAINTS}
            mirrored={mirrored}
            onUserMedia={onCameraReady}
            onUserMediaError={onCameraError}
            className="pb-webcam"
            style={{ filter: activeFilter.cssFilter }}
          />
        ) : (
          <div className="pb-camera-fallback">
            <span className="pb-fallback-emoji">📷</span>
            <p className="pb-fallback-title">Camera not available</p>
            <p className="pb-fallback-desc">
              No worries! Allow camera access or use <strong>Upload Photo</strong> below to fill your {shotCount} slots.
            </p>
          </div>
        )}

        {countdown !== null && (
          <div className="pb-countdown-overlay" aria-live="polite">
            <span className="pb-countdown-number">{countdown}</span>
            {isAutoShooting && <span className="pb-countdown-sub">Photo {photoCount + 1} of {shotCount}</span>}
          </div>
        )}

        {flashActive && <div className="pb-flash-overlay" />}
      </div>

      {/* Timer & Filters */}
      <div className="pb-control-group">
        <div className="pb-row-between">
          <span className="pb-label">Timer</span>
          <div className="pb-segmented">
            {[
              { val: 0, label: "Off" },
              { val: 3, label: "3s" },
              { val: 5, label: "5s" },
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                disabled={countdown !== null}
                className={`pb-seg-btn ${countdownSeconds === opt.val ? "active" : ""}`}
                onClick={() => onChangeCountdownSeconds(opt.val)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pb-filter-row" role="radiogroup" aria-label="Camera filter">
          {PHOTO_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`pb-chip-btn ${filterId === f.id ? "active" : ""}`}
              onClick={() => onChangeFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selected slot zoom control */}
      {selectedPhoto && (
        <div className="pb-slot-adjust">
          <span className="pb-label">Slot {selectedSlotIndex + 1} Zoom</span>
          <input
            type="range"
            min="1"
            max="2.2"
            step="0.05"
            value={selectedPhoto.zoom || 1}
            onChange={(e) => onZoomPhoto(selectedSlotIndex, parseFloat(e.target.value))}
            className="pb-slider"
            aria-label={`Zoom slot ${selectedSlotIndex + 1}`}
          />
          <span className="pb-hint">Drag photo on strip to pan</span>
        </div>
      )}

      {/* Primary Action Buttons */}
      <div className="pb-actions-wrap">
        {isAutoShooting ? (
          <button type="button" className="pb-btn pb-btn-secondary" onClick={onCancelAutoShoot}>
            Stop Auto-Shoot
          </button>
        ) : (
          <>
            {canTakeMore && (
              <>
                <button
                  type="button"
                  className="pb-btn pb-btn-primary"
                  onClick={onCaptureSingle}
                  disabled={countdown !== null || Boolean(cameraError)}
                >
                  Take Photo ({photoCount + 1}/{shotCount})
                </button>
                <button
                  type="button"
                  className="pb-btn pb-btn-pink"
                  onClick={onStartAutoShoot}
                  disabled={countdown !== null || Boolean(cameraError)}
                  title="Automatically take all remaining shots"
                >
                  ✦ {shotCount}-Shot Booth
                </button>
                <label className="pb-btn pb-btn-secondary pb-upload-label">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={onUploadPhoto}
                    style={{ display: "none" }}
                  />
                </label>
              </>
            )}

            {photoCount > 0 && (
              <button
                type="button"
                className="pb-btn pb-btn-ghost"
                onClick={onRedoLast}
                disabled={countdown !== null}
                title="Remove last photo"
              >
                ⟳ Redo Last
              </button>
            )}

            {photoCount > 0 && (
              <button
                type="button"
                className="pb-btn pb-btn-ghost"
                onClick={onClearAll}
                disabled={countdown !== null}
                title="Clear all photos"
              >
                Clear
              </button>
            )}

            {photoCount === shotCount && (
              <button
                type="button"
                className="pb-btn pb-btn-pink"
                onClick={onGoToDecorate}
              >
                Let’s Decorate →
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
