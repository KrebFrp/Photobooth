import React, { useState } from "react";
import {
  OVERLAY_EFFECTS,
  PALETTE_COLORS,
  PHOTO_FILTERS,
  STICKER_CATEGORIES,
  STICKER_OPTIONS,
  TEXT_FONTS,
  TEXT_PRESETS,
} from "../data/photoboothConfig";

export default function DecoratePanel({
  activeTab,
  onChangeTab,
  onAddSticker,
  onAddText,
  selectedItem,
  onUpdateSelectedItem,
  onBringForward,
  onSendBackward,
  onDuplicateSelected,
  onDeleteSelected,
  brushConfig,
  onChangeBrushConfig,
  doodlesCount,
  onUndoDoodle,
  onClearDoodles,
  filterId,
  onChangeFilter,
  overlayEffect,
  onChangeOverlayEffect,
  showDateStamp,
  onToggleDateStamp,
  dateText,
  onChangeDateText,
  onClearAllDecorations,
  hasAnyDecorations,
}) {
  const [stickerCategory, setStickerCategory] = useState("all");
  const [draftText, setDraftText] = useState("");
  const [draftFontId, setDraftFontId] = useState(TEXT_FONTS[0].id);
  const [draftColor, setDraftColor] = useState(PALETTE_COLORS[0].value);

  const visibleStickers =
    stickerCategory === "all"
      ? STICKER_OPTIONS
      : STICKER_OPTIONS.filter((s) => s.category === stickerCategory);

  const handleSubmitText = (e) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed) return;
    onAddText({ text: trimmed, fontId: draftFontId, color: draftColor });
    setDraftText("");
  };

  return (
    <div className="pb-panel pb-decorate-panel">
      {/* Studio Tabs */}
      <div className="pb-tabs" role="tablist" aria-label="Decoration tools">
        {[
          { id: "stickers", label: "✿ Stickers" },
          { id: "text", label: "✎ Text" },
          { id: "doodle", label: "〰 Doodle" },
          { id: "extras", label: "✦ Extras" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`pb-tab-btn ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => onChangeTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Stickers Tab */}
      {activeTab === "stickers" && (
        <div className="pb-tab-body">
          <div className="pb-filter-row">
            {STICKER_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`pb-chip-btn ${stickerCategory === cat.id ? "active" : ""}`}
                onClick={() => setStickerCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="pb-sticker-grid">
            {visibleStickers.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                className="pb-sticker-tile"
                onClick={() => onAddSticker(sticker.src)}
                title={`Add ${sticker.label}`}
              >
                <img src={sticker.src} alt={sticker.label} className="pb-sticker-thumb" />
                <span className="pb-sticker-name">{sticker.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Text Tab */}
      {activeTab === "text" && (
        <div className="pb-tab-body">
          <form onSubmit={handleSubmitText} className="pb-text-form">
            <input
              type="text"
              maxLength={32}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Write a cute caption..."
              className="pb-input"
              aria-label="Caption text"
            />
            <button type="submit" className="pb-btn pb-btn-pink" disabled={!draftText.trim()}>
              Add
            </button>
          </form>

          <div className="pb-section">
            <span className="pb-label">Quick Stamps</span>
            <div className="pb-filter-row">
              {TEXT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="pb-chip-btn"
                  onClick={() =>
                    onAddText({ text: preset, fontId: draftFontId, color: draftColor })
                  }
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="pb-section">
            <span className="pb-label">Font Style</span>
            <div className="pb-filter-row">
              {TEXT_FONTS.map((font) => (
                <button
                  key={font.id}
                  type="button"
                  className={`pb-chip-btn ${draftFontId === font.id ? "active" : ""}`}
                  style={{ fontFamily: font.family }}
                  onClick={() => setDraftFontId(font.id)}
                >
                  {font.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pb-section">
            <span className="pb-label">Text Color</span>
            <div className="pb-color-row">
              {PALETTE_COLORS.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  aria-label={col.label}
                  title={col.label}
                  className={`pb-color-swatch ${draftColor === col.value ? "active" : ""}`}
                  style={{ backgroundColor: col.value }}
                  onClick={() => setDraftColor(col.value)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Doodle Pen Tab */}
      {activeTab === "doodle" && (
        <div className="pb-tab-body">
          <div className="pb-doodle-banner">
            Draw directly on the photobooth strip! Switch back to Stickers/Text anytime to move items.
          </div>

          <div className="pb-section">
            <span className="pb-label">Brush Type</span>
            <div className="pb-filter-row">
              {[
                { id: "marker", label: "〰 Marker" },
                { id: "sparkle", label: "✦ Sparkle Pen" },
                { id: "heart", label: "♥ Heart Trail" },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`pb-chip-btn ${brushConfig.brush === b.id ? "active" : ""}`}
                  onClick={() => onChangeBrushConfig({ ...brushConfig, brush: b.id })}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pb-section">
            <span className="pb-label">Brush Color</span>
            <div className="pb-color-row">
              {PALETTE_COLORS.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  aria-label={col.label}
                  title={col.label}
                  className={`pb-color-swatch ${brushConfig.color === col.value ? "active" : ""}`}
                  style={{ backgroundColor: col.value }}
                  onClick={() => onChangeBrushConfig({ ...brushConfig, color: col.value })}
                />
              ))}
            </div>
          </div>

          <div className="pb-section">
            <span className="pb-label">Brush Size</span>
            <div className="pb-segmented">
              {[
                { val: 10, label: "Fine" },
                { val: 18, label: "Medium" },
                { val: 28, label: "Chubby" },
              ].map((s) => (
                <button
                  key={s.val}
                  type="button"
                  className={`pb-seg-btn ${brushConfig.width === s.val ? "active" : ""}`}
                  onClick={() => onChangeBrushConfig({ ...brushConfig, width: s.val })}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pb-row-gap">
            <button
              type="button"
              className="pb-btn pb-btn-secondary"
              onClick={onUndoDoodle}
              disabled={doodlesCount === 0}
            >
              ↶ Undo Stroke
            </button>
            <button
              type="button"
              className="pb-btn pb-btn-ghost"
              onClick={onClearDoodles}
              disabled={doodlesCount === 0}
            >
              Clear Doodles
            </button>
          </div>
        </div>
      )}

      {/* Extras Tab */}
      {activeTab === "extras" && (
        <div className="pb-tab-body">
          <div className="pb-section">
            <span className="pb-label">Photo Filter</span>
            <div className="pb-filter-row">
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

          <div className="pb-section">
            <span className="pb-label">Frame Sparkle Overlay</span>
            <div className="pb-filter-row">
              {OVERLAY_EFFECTS.map((eff) => (
                <button
                  key={eff.id}
                  type="button"
                  className={`pb-chip-btn ${overlayEffect === eff.id ? "active" : ""}`}
                  onClick={() => onChangeOverlayEffect(eff.id)}
                >
                  {eff.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pb-section">
            <div className="pb-row-between">
              <span className="pb-label">Date Stamp</span>
              <button
                type="button"
                className={`pb-chip-btn ${showDateStamp ? "active" : ""}`}
                onClick={onToggleDateStamp}
              >
                {showDateStamp ? "✓ Shown" : "Off"}
              </button>
            </div>
            {showDateStamp && (
              <input
                type="text"
                maxLength={20}
                value={dateText}
                onChange={(e) => onChangeDateText(e.target.value)}
                className="pb-input"
                aria-label="Date stamp text"
              />
            )}
          </div>
        </div>
      )}

      {/* Selected Sticker / Text Inspector */}
      {selectedItem && activeTab !== "doodle" && (
        <div className="pb-inspector">
          <div className="pb-row-between">
            <span className="pb-inspector-title">
              Selected {selectedItem.type === "sticker" ? "Sticker" : "Caption"}
            </span>
            <div className="pb-row-gap-sm">
              {selectedItem.type === "sticker" && (
                <button
                  type="button"
                  className="pb-mini-btn"
                  onClick={() => onUpdateSelectedItem({ flipX: !selectedItem.flipX })}
                  title="Flip horizontally"
                >
                  ⇄ Flip
                </button>
              )}
              <button
                type="button"
                className="pb-mini-btn"
                onClick={onBringForward}
                title="Bring forward"
              >
                ↑
              </button>
              <button
                type="button"
                className="pb-mini-btn"
                onClick={onSendBackward}
                title="Send backward"
              >
                ↓
              </button>
              <button
                type="button"
                className="pb-mini-btn"
                onClick={onDuplicateSelected}
                title="Duplicate"
              >
                ⧉
              </button>
              <button
                type="button"
                className="pb-mini-btn danger"
                onClick={onDeleteSelected}
                title="Delete (or press Delete key)"
              >
                ✕
              </button>
            </div>
          </div>

          {selectedItem.type === "text" && (
            <input
              type="text"
              maxLength={32}
              value={selectedItem.text}
              onChange={(e) => onUpdateSelectedItem({ text: e.target.value })}
              className="pb-input"
              aria-label="Edit selected caption"
            />
          )}

          <div className="pb-slider-row">
            <span className="pb-slider-label">Size</span>
            <input
              type="range"
              min={selectedItem.type === "sticker" ? 70 : 36}
              max={selectedItem.type === "sticker" ? 380 : 150}
              step="4"
              value={selectedItem.size}
              onChange={(e) => onUpdateSelectedItem({ size: Number(e.target.value) })}
              className="pb-slider"
              aria-label="Item size"
            />
            <span className="pb-slider-val">{selectedItem.size}px</span>
          </div>

          <div className="pb-slider-row">
            <span className="pb-slider-label">Rotate</span>
            <input
              type="range"
              min="-180"
              max="180"
              step="5"
              value={selectedItem.rotation || 0}
              onChange={(e) => onUpdateSelectedItem({ rotation: Number(e.target.value) })}
              className="pb-slider"
              aria-label="Item rotation"
            />
            <button
              type="button"
              className="pb-mini-btn"
              onClick={() => onUpdateSelectedItem({ rotation: 0 })}
              title="Reset rotation"
            >
              {selectedItem.rotation || 0}°
            </button>
          </div>
        </div>
      )}

      {hasAnyDecorations && (
        <div className="pb-decorate-footer">
          <button
            type="button"
            className="pb-btn pb-btn-ghost"
            onClick={onClearAllDecorations}
          >
            Reset All Decorations
          </button>
        </div>
      )}
    </div>
  );
}
