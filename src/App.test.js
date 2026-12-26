import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";
import DecoratePanel from "./components/DecoratePanel";
import QrDownloadModal from "./components/QrDownloadModal";
import { MOMENTS_LAYOUT, STICKER_OPTIONS } from "./data/photoboothConfig";
import { hitTestDecorItem, renderStripToCanvas } from "./utils/canvasRenderer";
import { generateQrMatrix } from "./utils/qrCode";

jest.mock("react-webcam", () => {
  const React = require("react");
  return React.forwardRef((props, ref) => <div data-testid="mock-webcam" />);
});

beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
    clearRect: jest.fn(),
    save: jest.fn(),
    restore: jest.fn(),
    beginPath: jest.fn(),
    rect: jest.fn(),
    clip: jest.fn(),
    drawImage: jest.fn(),
    strokeRect: jest.fn(),
    setLineDash: jest.fn(),
    translate: jest.fn(),
    rotate: jest.fn(),
    scale: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    quadraticCurveTo: jest.fn(),
    bezierCurveTo: jest.fn(),
    closePath: jest.fn(),
    arc: jest.fn(),
    fill: jest.fn(),
    stroke: jest.fn(),
    fillText: jest.fn(),
    strokeText: jest.fn(),
    measureText: jest.fn(() => ({ width: 80 })),
  }));
});

test("renders JiggleDuo Photobooth header and all 5 frames", () => {
  render(<App />);
  expect(screen.getByText(/JiggleDuo Photobooth/i)).toBeInTheDocument();
  expect(screen.getByText("Sweet Berry")).toBeInTheDocument();
  expect(screen.getByText("Hugs & Kisses")).toBeInTheDocument();
  expect(screen.getByText("Love Note")).toBeInTheDocument();
  expect(screen.getByText("Moments")).toBeInTheDocument();
  expect(screen.getByText("Quad Hearts")).toBeInTheDocument();
});

test("selecting a frame opens photo capture controls and allows going back", () => {
  render(<App />);
  fireEvent.click(screen.getByText("Sweet Berry"));

  expect(screen.getByText(/Take Photo \(1\/4\)/i)).toBeInTheDocument();
  expect(screen.getByText(/4-Shot Booth/i)).toBeInTheDocument();
  expect(screen.getByText("Soft Peach")).toBeInTheDocument();

  fireEvent.click(screen.getByText("← Frames"));
  expect(screen.getByText("Sweet Berry")).toBeInTheDocument();
});

test("DecoratePanel displays all 20 stickers and decoration studio tabs", () => {
  const onAddSticker = jest.fn();
  const onAddText = jest.fn();
  const onChangeTab = jest.fn();

  const { rerender } = render(
    <DecoratePanel
      activeTab="stickers"
      onChangeTab={onChangeTab}
      onAddSticker={onAddSticker}
      onAddText={onAddText}
      selectedItem={null}
      onUpdateSelectedItem={jest.fn()}
      onBringForward={jest.fn()}
      onSendBackward={jest.fn()}
      onDuplicateSelected={jest.fn()}
      onDeleteSelected={jest.fn()}
      brushConfig={{ brush: "marker", color: "#ff7aa2", width: 18 }}
      onChangeBrushConfig={jest.fn()}
      doodlesCount={0}
      onUndoDoodle={jest.fn()}
      onClearDoodles={jest.fn()}
      filterId="normal"
      onChangeFilter={jest.fn()}
      overlayEffect="none"
      onChangeOverlayEffect={jest.fn()}
      showDateStamp={false}
      onToggleDateStamp={jest.fn()}
      dateText="2026.12.06"
      onChangeDateText={jest.fn()}
      onClearAllDecorations={jest.fn()}
      hasAnyDecorations={false}
    />
  );

  expect(STICKER_OPTIONS.length).toBe(20);
  fireEvent.click(screen.getByTitle("Add Orange Kitty"));
  expect(onAddSticker).toHaveBeenCalledWith("/assets/stickers/orange-cat.svg");

  rerender(
    <DecoratePanel
      activeTab="text"
      onChangeTab={onChangeTab}
      onAddSticker={onAddSticker}
      onAddText={onAddText}
      selectedItem={null}
      onUpdateSelectedItem={jest.fn()}
      onBringForward={jest.fn()}
      onSendBackward={jest.fn()}
      onDuplicateSelected={jest.fn()}
      onDeleteSelected={jest.fn()}
      brushConfig={{ brush: "marker", color: "#ff7aa2", width: 18 }}
      onChangeBrushConfig={jest.fn()}
      doodlesCount={0}
      onUndoDoodle={jest.fn()}
      onClearDoodles={jest.fn()}
      filterId="normal"
      onChangeFilter={jest.fn()}
      overlayEffect="none"
      onChangeOverlayEffect={jest.fn()}
      showDateStamp={false}
      onToggleDateStamp={jest.fn()}
      dateText="2026.12.06"
      onChangeDateText={jest.fn()}
      onClearAllDecorations={jest.fn()}
      hasAnyDecorations={false}
    />
  );

  fireEvent.click(screen.getByText("+ besties ♥"));
  expect(onAddText).toHaveBeenCalledWith(
    expect.objectContaining({ text: "besties ♥" })
  );
});

test("canvasRenderer renders decorations and hitTestDecorItem respects rotation", () => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const fakeImg = { width: 1200, height: 3000 };
  const sticker = {
    id: 1,
    type: "sticker",
    img: { width: 200, height: 200 },
    x: 600,
    y: 500,
    size: 200,
    rotation: 45,
    flipX: true,
  };
  const caption = {
    id: 2,
    type: "text",
    text: "xoxo",
    fontId: "CantikaCute",
    color: "#ff7aa2",
    x: 600,
    y: 1200,
    size: 72,
    rotation: 0,
  };

  renderStripToCanvas(canvas, {
    frameImg: fakeImg,
    photos: [],
    filterId: "peach",
    decorItems: [sticker, caption],
    doodles: [{ id: 3, brush: "sparkle", color: "#ffd966", width: 18, points: [{ x: 100, y: 100 }] }],
    overlayEffect: "hearts",
    showDateStamp: true,
    dateText: "2026.12.06",
    selectedItemId: 1,
    showSelection: true,
  });

  expect(canvas.width).toBe(1200);
  expect(canvas.height).toBe(3000);
  expect(hitTestDecorItem(ctx, sticker, 600, 500)).toBe(true);
  expect(hitTestDecorItem(ctx, sticker, 100, 100)).toBe(false);
});

test("generateQrMatrix builds valid finder patterns and scales versions for longer URLs", () => {
  const v2Qr = generateQrMatrix("http://10.0.0.2/p/abc");
  expect(v2Qr.version).toBe(2);
  expect(v2Qr.size).toBe(25);

  const shortQr = generateQrMatrix("http://192.168.1.5:4000/p/abc");
  expect(shortQr.version).toBe(3);
  expect(shortQr.size).toBe(29); // Version 3 (29x29) for 31 bytes at EC Level M
  // Top-left 7x7 finder pattern check
  for (let i = 0; i < 7; i += 1) {
    expect(shortQr.modules[0][i]).toBe(true);
    expect(shortQr.modules[6][i]).toBe(true);
    expect(shortQr.modules[i][0]).toBe(true);
    expect(shortQr.modules[i][6]).toBe(true);
  }
  expect(shortQr.modules[1][1]).toBe(false);
  expect(shortQr.modules[3][3]).toBe(true);
  // Dark module at (4*version + 9, 8)
  expect(shortQr.modules[4 * shortQr.version + 9][8]).toBe(true);

  // Verify format info bits match around top-left and bottom-left/top-right in MSB->LSB order
  const s = shortQr.size;
  const topLeftFormat = [
    shortQr.modules[8][0],
    shortQr.modules[8][1],
    shortQr.modules[8][2],
    shortQr.modules[8][3],
    shortQr.modules[8][4],
    shortQr.modules[8][5],
    shortQr.modules[8][7],
    shortQr.modules[8][8],
    shortQr.modules[7][8],
    shortQr.modules[5][8],
    shortQr.modules[4][8],
    shortQr.modules[3][8],
    shortQr.modules[2][8],
    shortQr.modules[1][8],
    shortQr.modules[0][8],
  ];
  const splitFormat = [
    shortQr.modules[s - 1][8],
    shortQr.modules[s - 2][8],
    shortQr.modules[s - 3][8],
    shortQr.modules[s - 4][8],
    shortQr.modules[s - 5][8],
    shortQr.modules[s - 6][8],
    shortQr.modules[s - 7][8],
    shortQr.modules[8][s - 8],
    shortQr.modules[8][s - 7],
    shortQr.modules[8][s - 6],
    shortQr.modules[8][s - 5],
    shortQr.modules[8][s - 4],
    shortQr.modules[8][s - 3],
    shortQr.modules[8][s - 2],
    shortQr.modules[8][s - 1],
  ];
  expect(topLeftFormat).toEqual(splitFormat);
  // EC Level M (00) XOR 0x5412 (bits 14..13 = 1,0) => bit 14 is 1, bit 13 is 0
  expect(topLeftFormat[0]).toBe(true);
  expect(topLeftFormat[1]).toBe(false);

  const longerQr = generateQrMatrix("https://photobooth.example.com/share/very-long-session-token-1234567890");
  expect(longerQr.version).toBeGreaterThanOrEqual(4);
  expect(longerQr.size).toBe(17 + longerQr.version * 4);
});

test("QrDownloadModal uploads strip and renders scannable QR code", async () => {
  const mockFetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      ok: true,
      id: "test1234",
      viewUrl: "http://192.168.1.42:4000/p/test1234",
      downloadUrl: "http://192.168.1.42:4000/download/test1234",
    }),
  });
  global.fetch = mockFetch;

  render(
    <QrDownloadModal
      isOpen={true}
      onClose={jest.fn()}
      previewDataUrl="data:image/png;base64,iVBORw0KGgo="
      frameName="Sweet Berry"
      onDownloadLocal={jest.fn()}
      onStartNewSession={jest.fn()}
    />
  );

  await waitFor(() => {
    expect(
      screen.getByRole("img", { name: /QR code for http:\/\/192\.168\.1\.42:4000\/p\/test1234/i })
    ).toBeInTheDocument();
  });
  expect(screen.getByText("http://192.168.1.42:4000/p/test1234")).toBeInTheDocument();
});

test("Moments places four distinct shots in reading order", () => {
  render(<App />);
  fireEvent.click(screen.getByText("Moments"));
  expect(screen.getByText(/4-Shot Booth/i)).toBeInTheDocument();
  expect(screen.getByText("Take Photo (1/4)")).toBeInTheDocument();

  const ctx = document.createElement("canvas").getContext("2d");
  const canvas = { getContext: () => ctx };
  const photos = [0, 1, 2, 3].map((slotIndex) => ({
    slotIndex, img: { width: 790, height: 930, slotIndex },
    scale: 1, offsetX: 0, offsetY: 0,
  }));
  renderStripToCanvas(canvas, {
    frameImg: { width: 2048, height: 2650 },
    layout: MOMENTS_LAYOUT,
    photos,
  });
  expect(ctx.drawImage.mock.calls.slice(0, 4).map(([img, x, y]) => [img.slotIndex, x, y]))
    .toEqual([[0, 210, 362], [1, 1061, 362], [2, 210, 1356], [3, 1061, 1356]]);
});
