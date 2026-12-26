export const SLOT_WIDTH = 953;
export const SLOT_HEIGHT = 599;

export const SLOTS = [
  { x: 123, y: 78 },
  { x: 123, y: 697 },
  { x: 123, y: 1286 },
  { x: 123, y: 1885 },
];

export const STRIP_LAYOUT = {
  width: SLOT_WIDTH,
  height: SLOT_HEIGHT,
  slots: SLOTS.map((slot, photoIndex) => ({ ...slot, photoIndex })),
  photoCount: SLOTS.length,
};

export const MOMENTS_LAYOUT = {
  width: 790,
  height: 930,
  photoCount: 4,
  slots: [
    { x: 210, y: 362, photoIndex: 0 },
    { x: 1061, y: 362, photoIndex: 1 },
    { x: 210, y: 1356, photoIndex: 2 },
    { x: 1061, y: 1356, photoIndex: 3 },
  ],
};

export const VIDEO_CONSTRAINTS = {
  width: 953,
  height: 599,
  facingMode: "user",
};

export const FRAME_OPTIONS = [
  {
    id: "moments",
    name: "Moments",
    subtitle: "Youth Night · 4 shots",
    src: "/assets/frames/moments.png",
    layout: MOMENTS_LAYOUT,
  },
  {
    id: "sweet",
    badge: { x: 24, y: 2888 },
    name: "Sweet Berry",
    subtitle: "Strawberries & Daisy",
    src: "/assets/frames/heart-frame.png",
  },
  {
    id: "hugs",
    badge: { x: 847, y: 2908 },
    name: "Hugs & Kisses",
    subtitle: "Bows & Tulips",
    src: "/assets/frames/heart-frame-2.png",
  },
  {
    id: "lovenote",
    badge: { x: 848, y: 2907 },
    name: "Love Note",
    subtitle: "Duo Kitties & Heart",
    src: "/assets/frames/heart-frame-3.png",
  },
  {
    id: "quadhearts",
    name: "Quad Hearts",
    subtitle: "Four Heart Cutouts",
    src: "/assets/frames/heart-frame-4.png",
  },
];

export const STICKER_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "kitties", label: "Kitties" },
  { id: "sweets", label: "Sweets & Cute" },
  { id: "nature", label: "Nature & Sky" },
  { id: "stamps", label: "Stamps" },
];

export const STICKER_OPTIONS = [
  { id: "orange-cat", label: "Orange Kitty", category: "kitties", src: "/assets/stickers/orange-cat.svg" },
  { id: "black-cat", label: "Black Kitty", category: "kitties", src: "/assets/stickers/black-cat.svg" },
  { id: "cat-paw", label: "Kitty Paw", category: "kitties", src: "/assets/stickers/cat-paw.svg" },
  { id: "pink-bow", label: "Ribbon Bow", category: "sweets", src: "/assets/stickers/pink-bow.svg" },
  { id: "blush-heart", label: "Blush Heart", category: "sweets", src: "/assets/stickers/blush-heart.svg" },
  { id: "strawberry", label: "Strawberry", category: "sweets", src: "/assets/stickers/strawberry.svg" },
  { id: "cherry", label: "Twin Cherries", category: "sweets", src: "/assets/stickers/cherry.svg" },
  { id: "shortcake", label: "Shortcake", category: "sweets", src: "/assets/stickers/shortcake.svg" },
  { id: "love-letter", label: "Love Letter", category: "sweets", src: "/assets/stickers/love-letter.svg" },
  { id: "sparkles", label: "Gold Sparkles", category: "nature", src: "/assets/stickers/sparkles.png" },
  { id: "leaf", label: "Sprout Leaf", category: "nature", src: "/assets/stickers/leaf.png" },
  { id: "daisy", label: "Daisy", category: "nature", src: "/assets/stickers/daisy.svg" },
  { id: "tulip", label: "Tulip Duo", category: "nature", src: "/assets/stickers/tulip.svg" },
  { id: "clover", label: "Lucky Clover", category: "nature", src: "/assets/stickers/clover.svg" },
  { id: "butterfly", label: "Butterfly", category: "nature", src: "/assets/stickers/butterfly.svg" },
  { id: "rainbow-cloud", label: "Rainbow Cloud", category: "nature", src: "/assets/stickers/rainbow-cloud.svg" },
  { id: "shooting-star", label: "Shooting Star", category: "nature", src: "/assets/stickers/shooting-star.svg" },
  { id: "music-note", label: "Music Notes", category: "stamps", src: "/assets/stickers/music-note.svg" },
  { id: "stamp-xoxo", label: "XOXO Stamp", category: "stamps", src: "/assets/stickers/stamp-xoxo.svg" },
  { id: "stamp-cute", label: "Cute! Stamp", category: "stamps", src: "/assets/stickers/stamp-cute.svg" },
];

export const PHOTO_FILTERS = [
  { id: "normal", label: "Natural", cssFilter: "none" },
  { id: "peach", label: "Soft Peach", cssFilter: "brightness(1.06) saturate(1.12) sepia(0.12) hue-rotate(-6deg)" },
  { id: "pink", label: "Blossom", cssFilter: "brightness(1.07) contrast(0.96) saturate(1.15) hue-rotate(-14deg)" },
  { id: "dreamy", label: "Airy Glow", cssFilter: "brightness(1.12) contrast(0.92) saturate(1.05)" },
  { id: "vintage", label: "Warm Film", cssFilter: "contrast(1.06) saturate(0.88) sepia(0.26) brightness(1.02)" },
  { id: "bw", label: "B&W Cute", cssFilter: "grayscale(1) contrast(1.08) brightness(1.04)" },
];

export const PALETTE_COLORS = [
  { id: "cocoa", label: "Cocoa", value: "#6b4236" },
  { id: "berry", label: "Berry", value: "#e56b6f" },
  { id: "blush", label: "Blush Pink", value: "#ff7aa2" },
  { id: "cream", label: "Cream", value: "#fffaf2" },
  { id: "butter", label: "Butter", value: "#f6c85f" },
  { id: "matcha", label: "Matcha", value: "#8ab86d" },
  { id: "lavender", label: "Lavender", value: "#b98ee8" },
];

export const TEXT_FONTS = [
  { id: "CantikaCute", label: "Handwriting", family: "CantikaCute, cursive, sans-serif" },
  { id: "rounded", label: "Cute Rounded", family: "'Comic Sans MS', 'Trebuchet MS', cursive, sans-serif" },
  { id: "serif", label: "Sweet Serif", family: "Georgia, serif" },
];

export const TEXT_PRESETS = ["besties ♥", "xoxo", "memories", "sweet day", "KrebBooth"];

export const OVERLAY_EFFECTS = [
  { id: "none", label: "None" },
  { id: "sparkles", label: "Sparkle Dust" },
  { id: "hearts", label: "Floating Hearts" },
  { id: "dots", label: "Pastel Confetti" },
];
