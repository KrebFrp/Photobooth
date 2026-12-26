import { PHOTO_FILTERS, STRIP_LAYOUT, TEXT_FONTS } from "../data/photoboothConfig";

const SPARKLE_OVERLAY_POINTS = [
  { x: 64, y: 120, s: 22, c: "#ffd966" },
  { x: 1136, y: 260, s: 26, c: "#fffaf2" },
  { x: 56, y: 740, s: 18, c: "#fffaf2" },
  { x: 1142, y: 920, s: 24, c: "#ffd966" },
  { x: 68, y: 1460, s: 24, c: "#ffd966" },
  { x: 1130, y: 1620, s: 20, c: "#fffaf2" },
  { x: 60, y: 2140, s: 22, c: "#fffaf2" },
  { x: 1140, y: 2380, s: 26, c: "#ffd966" },
  { x: 1120, y: 2780, s: 20, c: "#fffaf2" },
  { x: 85, y: 2740, s: 22, c: "#ffd966" },
];

const HEART_OVERLAY_POINTS = [
  { x: 62, y: 190, s: 24, r: -0.25, c: "#ff8fb1" },
  { x: 1138, y: 410, s: 26, r: 0.2, c: "#f26d85" },
  { x: 58, y: 980, s: 22, r: 0.18, c: "#ffb3cb" },
  { x: 1142, y: 1180, s: 24, r: -0.22, c: "#ff8fb1" },
  { x: 62, y: 1760, s: 26, r: -0.15, c: "#f26d85" },
  { x: 1136, y: 2040, s: 22, r: 0.24, c: "#ffb3cb" },
  { x: 66, y: 2420, s: 24, r: 0.2, c: "#ff8fb1" },
  { x: 1128, y: 2660, s: 24, r: -0.18, c: "#f26d85" },
];

const DOT_OVERLAY_POINTS = [
  { x: 54, y: 90, r: 10, c: "#ffd966" },
  { x: 1148, y: 150, r: 12, c: "#ff9ebb" },
  { x: 68, y: 520, r: 9, c: "#a8d582" },
  { x: 1134, y: 690, r: 11, c: "#e5b8f4" },
  { x: 52, y: 1120, r: 12, c: "#ff9ebb" },
  { x: 1146, y: 1340, r: 10, c: "#ffd966" },
  { x: 64, y: 1680, r: 11, c: "#9fd8cb" },
  { x: 1136, y: 1920, r: 12, c: "#ff9ebb" },
  { x: 58, y: 2260, r: 10, c: "#e5b8f4" },
  { x: 1142, y: 2520, r: 11, c: "#a8d582" },
  { x: 80, y: 2860, r: 10, c: "#ffd966" },
];

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawFourPointStar(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(0, 0, size, 0);
  ctx.quadraticCurveTo(0, 0, 0, size);
  ctx.quadraticCurveTo(0, 0, -size, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTinyHeart(ctx, x, y, size, rotation, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  const s = size * 0.6;
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.bezierCurveTo(-s * 1.4, s * 0.2, -s * 1.2, -s * 0.9, 0, -s * 0.25);
  ctx.bezierCurveTo(s * 1.2, -s * 0.9, s * 1.4, s * 0.2, 0, s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function getItemDimensions(ctx, item) {
  if (item.type === "sticker") {
    return { width: item.size, height: item.size };
  }
  const fontMeta = TEXT_FONTS.find((f) => f.id === item.fontId) || TEXT_FONTS[0];
  ctx.save();
  ctx.font = `bold ${item.size}px ${fontMeta.family}`;
  const metrics = ctx.measureText(item.text || " ");
  ctx.restore();
  const width = Math.max(80, metrics.width + 28);
  const height = item.size * 1.25;
  return { width, height };
}

export function hitTestDecorItem(ctx, item, px, py) {
  const { width, height } = getItemDimensions(ctx, item);
  const rad = -((item.rotation || 0) * Math.PI) / 180;
  const dx = px - item.x;
  const dy = py - item.y;
  const localX = dx * Math.cos(rad) - dy * Math.sin(rad);
  const localY = dx * Math.sin(rad) + dy * Math.cos(rad);
  const pad = 18;
  return (
    Math.abs(localX) <= width / 2 + pad &&
    Math.abs(localY) <= height / 2 + pad
  );
}

// Composite the badge once at load time, before any user decorations.
export function brandFrame(img, badge) {
  if (!badge) return img;
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const { x, y } = badge;
  drawRoundedRect(ctx, x, y, 346, 90, 45);
  ctx.fillStyle = "#a65266";
  ctx.fill();
  ctx.fillStyle = "#fffaf5";
  ctx.font = 'bold 55px "Trebuchet MS", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KrebBooth", x + 173, y + 47, 304);
  return canvas;
}

export function renderStripToCanvas(
  canvas,
  {
    frameImg,
    layout = STRIP_LAYOUT,
    photos,
    filterId = "normal",
    decorItems = [],
    doodles = [],
    overlayEffect = "none",
    showDateStamp = false,
    dateText = "",
    selectedItemId = null,
    selectedSlotIndex = null,
    showSelection = true,
  }
) {
  if (!canvas || !frameImg) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const frameWidth = frameImg.width || 1200;
  const frameHeight = frameImg.height || 3000;

  if (canvas.width !== frameWidth || canvas.height !== frameHeight) {
    canvas.width = frameWidth;
    canvas.height = frameHeight;
  }

  ctx.clearRect(0, 0, frameWidth, frameHeight);

  const activeFilter = PHOTO_FILTERS.find((f) => f.id === filterId);
  const filterCss = activeFilter ? activeFilter.cssFilter : "none";
  const supportsFilter = "filter" in ctx;

  // 1. Photos inside clipped slots
  const { width, height, slots } = layout;
  slots.forEach((slot) => {
    const p = photos.find((photo) => photo.slotIndex === slot.photoIndex);
    if (!p?.img) return;
    const effectiveScale = p.scale * (p.zoom || 1);
    const drawW = p.img.width * effectiveScale;
    const drawH = p.img.height * effectiveScale;
    const dx = slot.x + p.offsetX;
    const dy = slot.y + p.offsetY;

    ctx.save();
    ctx.beginPath();
    ctx.rect(slot.x, slot.y, width, height);
    ctx.clip();
    if (supportsFilter) {
      ctx.filter = filterCss;
    }
    ctx.drawImage(p.img, dx, dy, drawW, drawH);
    ctx.restore();
  });

  if (supportsFilter) {
    ctx.filter = "none";
  }

  // 2. Frame overlay
  ctx.drawImage(frameImg, 0, 0, frameWidth, frameHeight);

  // Subtle slot highlight during photo editing
  if (showSelection && selectedSlotIndex !== null) {
    ctx.save();
    ctx.strokeStyle = "#ff7aa2";
    ctx.lineWidth = 8;
    ctx.setLineDash([18, 12]);
    slots.forEach((slot) => {
      if (slot.photoIndex === selectedSlotIndex) {
        ctx.strokeRect(slot.x + 4, slot.y + 4, width - 8, height - 8);
      }
    });
    ctx.restore();
  }

  // 3. Optional border overlay effect
  ctx.save();
  ctx.scale(frameWidth / 1200, frameHeight / 3000);
  if (overlayEffect === "sparkles") {
    SPARKLE_OVERLAY_POINTS.forEach((pt) => drawFourPointStar(ctx, pt.x, pt.y, pt.s, pt.c));
  } else if (overlayEffect === "hearts") {
    HEART_OVERLAY_POINTS.forEach((pt) => drawTinyHeart(ctx, pt.x, pt.y, pt.s, pt.r, pt.c));
  } else if (overlayEffect === "dots") {
    DOT_OVERLAY_POINTS.forEach((pt) => {
      ctx.save();
      ctx.fillStyle = pt.c;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  ctx.restore();

  // 4. Optional date stamp
  if (showDateStamp && dateText) {
    ctx.save();
    ctx.font = "bold 38px CantikaCute, cursive, sans-serif";
    const textW = ctx.measureText(dateText).width;
    const pillW = textW + 44;
    const pillH = 54;
    const pillX = 48;
    const pillY = 18;
    ctx.fillStyle = "rgba(255, 250, 242, 0.88)";
    ctx.strokeStyle = "#8c5b4a";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 27);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#8c5b4a";
    ctx.textBaseline = "middle";
    ctx.fillText(dateText, pillX + 22, pillY + pillH / 2 + 2);
    ctx.restore();
  }

  // 5. Freehand doodles
  doodles.forEach((stroke) => {
    if (!stroke.points || stroke.points.length === 0) return;
    if (stroke.brush === "marker") {
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i += 1) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      if (stroke.points.length === 1) {
        ctx.lineTo(stroke.points[0].x + 0.5, stroke.points[0].y + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      // Sparkle or Heart stamp trail spaced nicely
      let lastPt = null;
      const minDist = stroke.width * 2.1;
      stroke.points.forEach((pt, idx) => {
        if (
          !lastPt ||
          Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y) >= minDist ||
          idx === 0
        ) {
          if (stroke.brush === "sparkle") {
            drawFourPointStar(ctx, pt.x, pt.y, stroke.width * 1.15, stroke.color);
          } else if (stroke.brush === "heart") {
            drawTinyHeart(ctx, pt.x, pt.y, stroke.width * 1.35, 0, stroke.color);
          }
          lastPt = pt;
        }
      });
    }
  });

  // 6. Stickers & custom text items
  decorItems.forEach((item) => {
    const { width, height } = getItemDimensions(ctx, item);

    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(((item.rotation || 0) * Math.PI) / 180);

    if (item.type === "sticker" && item.img) {
      ctx.save();
      if (item.flipX) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(item.img, -width / 2, -height / 2, width, height);
      ctx.restore();
    } else if (item.type === "text") {
      const fontMeta = TEXT_FONTS.find((f) => f.id === item.fontId) || TEXT_FONTS[0];
      ctx.font = `bold ${item.size}px ${fontMeta.family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (item.outline !== false) {
        ctx.lineWidth = Math.max(6, Math.round(item.size * 0.14));
        ctx.lineJoin = "round";
        ctx.strokeStyle = item.color === "#fffaf2" ? "#6b4236" : "#fffaf2";
        ctx.strokeText(item.text, 0, 0);
      }
      ctx.fillStyle = item.color || "#6b4236";
      ctx.fillText(item.text, 0, 0);
    }

    if (showSelection && item.id === selectedItemId) {
      ctx.strokeStyle = "#ff5c8d";
      ctx.lineWidth = 6;
      ctx.setLineDash([16, 10]);
      ctx.strokeRect(-width / 2 - 8, -height / 2 - 8, width + 16, height + 16);
      ctx.setLineDash([]);

      // Corner indicator dots
      const corners = [
        [-width / 2 - 8, -height / 2 - 8],
        [width / 2 + 8, -height / 2 - 8],
        [-width / 2 - 8, height / 2 + 8],
        [width / 2 + 8, height / 2 + 8],
      ];
      corners.forEach(([cx, cy]) => {
        ctx.fillStyle = "#fffaf2";
        ctx.strokeStyle = "#ff5c8d";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    ctx.restore();
  });
}
