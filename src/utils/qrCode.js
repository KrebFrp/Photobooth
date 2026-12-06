// Pure JavaScript ISO/IEC 18004 QR Code Generator (Byte mode, EC Level M, Versions 1-10)

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function getRsGeneratorPoly(ecCount) {
  let poly = [1];
  for (let i = 0; i < ecCount; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function computeRsEc(dataBytes, ecCount) {
  const gen = getRsGeneratorPoly(ecCount);
  const res = new Uint8Array(dataBytes.length + ecCount);
  res.set(dataBytes);
  for (let i = 0; i < dataBytes.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return Array.from(res.slice(dataBytes.length));
}

// EC Level M specs for versions 1-10
const VERSION_SPECS_M = [
  null,
  { version: 1, size: 21, ecPerBlock: 10, blocks: [[1, 16]], align: [] },
  { version: 2, size: 25, ecPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
  { version: 3, size: 29, ecPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
  { version: 4, size: 33, ecPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
  { version: 5, size: 37, ecPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
  { version: 6, size: 41, ecPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
  { version: 7, size: 45, ecPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
  { version: 8, size: 49, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
  { version: 9, size: 53, ecPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
  { version: 10, size: 57, ecPerBlock: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] },
];

function encodeUtf8(str) {
  if (typeof TextEncoder !== "undefined") {
    return Array.from(new TextEncoder().encode(str));
  }
  const utf8 = unescape(encodeURIComponent(str));
  return Array.from(utf8, (ch) => ch.charCodeAt(0));
}

function selectVersion(byteLength) {
  for (let v = 1; v < VERSION_SPECS_M.length; v += 1) {
    const spec = VERSION_SPECS_M[v];
    const totalDataCodewords = spec.blocks.reduce((sum, [cnt, dc]) => sum + cnt * dc, 0);
    const charCountBits = v >= 10 ? 16 : 8;
    const headerBits = 4 + charCountBits;
    if (headerBits + byteLength * 8 <= totalDataCodewords * 8) {
      return spec;
    }
  }
  throw new Error("URL is too long for QR versions 1-10.");
}

function buildCodewords(bytes, spec) {
  const totalDataCodewords = spec.blocks.reduce((sum, [cnt, dc]) => sum + cnt * dc, 0);
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  // Mode: Byte (0100)
  pushBits(0b0100, 4);
  pushBits(bytes.length, spec.version >= 10 ? 16 : 8);
  bytes.forEach((b) => pushBits(b, 8));

  const capacityBits = totalDataCodewords * 8;
  const terminatorLen = Math.min(4, capacityBits - bits.length);
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const dataCodewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b += 1) {
      byte = (byte << 1) | bits[i + b];
    }
    dataCodewords.push(byte);
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCodewords.length < totalDataCodewords) {
    dataCodewords.push(padBytes[padIdx % 2]);
    padIdx += 1;
  }

  // Split into blocks and interleave
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (const [count, dc] of spec.blocks) {
    for (let i = 0; i < count; i += 1) {
      const slice = dataCodewords.slice(offset, offset + dc);
      offset += dc;
      dataBlocks.push(slice);
      ecBlocks.push(computeRsEc(slice, spec.ecPerBlock));
    }
  }

  const interleaved = [];
  const maxDc = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDc; i += 1) {
    for (const block of dataBlocks) {
      if (i < block.length) interleaved.push(block[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (const block of ecBlocks) {
      interleaved.push(block[i]);
    }
  }
  return interleaved;
}

function createEmptyMatrix(size) {
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunction = Array.from({ length: size }, () => new Array(size).fill(false));
  return { modules, isFunction, size };
}

function setFunctionModule(ctx, r, c, val) {
  if (r < 0 || r >= ctx.size || c < 0 || c >= ctx.size) return;
  ctx.modules[r][c] = Boolean(val);
  ctx.isFunction[r][c] = true;
}

function drawFinderPattern(ctx, top, left) {
  for (let r = -1; r <= 7; r += 1) {
    for (let c = -1; c <= 7; c += 1) {
      const rr = top + r;
      const cc = left + c;
      if (rr < 0 || rr >= ctx.size || cc < 0 || cc >= ctx.size) continue;
      const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
      const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      setFunctionModule(ctx, rr, cc, inOuter && (onBorder || inInner));
    }
  }
}

function drawAlignmentPattern(ctx, centerR, centerC) {
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const dist = Math.max(Math.abs(r), Math.abs(c));
      setFunctionModule(ctx, centerR + r, centerC + c, dist !== 1);
    }
  }
}

function getFormatBits(maskPattern) {
  // EC Level M indicator = 00
  const data = maskPattern & 0x07;
  let rem = data << 10;
  for (let i = 4; i >= 0; i -= 1) {
    if ((rem >> (i + 10)) & 1) {
      rem ^= 0x537 << i;
    }
  }
  const raw = (data << 10) | rem;
  return raw ^ 0x5412;
}

function getVersionBits(version) {
  let rem = version << 12;
  for (let i = 5; i >= 0; i -= 1) {
    if ((rem >> (i + 12)) & 1) {
      rem ^= 0x1f25 << i;
    }
  }
  return (version << 12) | rem;
}

function drawFormatAndVersion(ctx, version, maskPattern) {
  const format = getFormatBits(maskPattern);
  const s = ctx.size;

  for (let i = 0; i < 15; i += 1) {
    // Bit 14 (MSB) goes first at (8,0) / (s-1,8); bit 0 (LSB) goes last at (0,8) / (8,s-1)
    const bit = ((format >> (14 - i)) & 1) === 1;
    // Around top-left finder
    if (i < 6) setFunctionModule(ctx, 8, i, bit);
    else if (i === 6) setFunctionModule(ctx, 8, 7, bit);
    else if (i === 7) setFunctionModule(ctx, 8, 8, bit);
    else if (i === 8) setFunctionModule(ctx, 7, 8, bit);
    else setFunctionModule(ctx, 14 - i, 8, bit);

    // Split across bottom-left (bits 14..8 -> rows s-1..s-7) and top-right (bits 7..0 -> cols s-8..s-1)
    if (i < 7) setFunctionModule(ctx, s - 1 - i, 8, bit);
    else setFunctionModule(ctx, 8, s - 15 + i, bit);
  }

  // Dark module
  setFunctionModule(ctx, 4 * version + 9, 8, true);

  if (version >= 7) {
    const vBits = getVersionBits(version);
    for (let i = 0; i < 18; i += 1) {
      const bit = ((vBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = s - 11 + (i % 3);
      setFunctionModule(ctx, a, b, bit);
      setFunctionModule(ctx, b, a, bit);
    }
  }
}

function placeFunctionPatterns(ctx, spec) {
  const s = ctx.size;
  drawFinderPattern(ctx, 0, 0);
  drawFinderPattern(ctx, 0, s - 7);
  drawFinderPattern(ctx, s - 7, 0);

  // Timing patterns
  for (let i = 8; i < s - 8; i += 1) {
    const val = i % 2 === 0;
    setFunctionModule(ctx, 6, i, val);
    setFunctionModule(ctx, i, 6, val);
  }

  // Alignment patterns
  const pos = spec.align;
  for (let i = 0; i < pos.length; i += 1) {
    for (let j = 0; j < pos.length; j += 1) {
      const isCorner =
        (i === 0 && j === 0) ||
        (i === 0 && j === pos.length - 1) ||
        (i === pos.length - 1 && j === 0);
      if (!isCorner) {
        drawAlignmentPattern(ctx, pos[i], pos[j]);
      }
    }
  }

  // Reserve format/version areas before data placement
  drawFormatAndVersion(ctx, spec.version, 0);
}

function placeDataBits(ctx, codewords) {
  const s = ctx.size;
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let right = s - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // skip vertical timing column
    for (let vert = 0; vert < s; vert += 1) {
      const r = upward ? s - 1 - vert : vert;
      for (let j = 0; j < 2; j += 1) {
        const c = right - j;
        if (!ctx.isFunction[r][c]) {
          let dark = false;
          if (bitIdx < totalBits) {
            const byte = codewords[bitIdx >> 3];
            dark = ((byte >> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx += 1;
          }
          ctx.modules[r][c] = dark;
        }
      }
    }
    upward = !upward;
  }
}

function shouldFlipMask(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function applyMask(ctx, mask) {
  for (let r = 0; r < ctx.size; r += 1) {
    for (let c = 0; c < ctx.size; c += 1) {
      if (!ctx.isFunction[r][c] && shouldFlipMask(mask, r, c)) {
        ctx.modules[r][c] = !ctx.modules[r][c];
      }
    }
  }
}

function computePenalty(modules) {
  const s = modules.length;
  let penalty = 0;

  // Rule 1: 5+ consecutive same-color modules in row/col
  for (let r = 0; r < s; r += 1) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < s; c += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  for (let c = 0; c < s; c += 1) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < s; r += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < s - 1; r += 1) {
    for (let c = 0; c < s - 1; c += 1) {
      const color = modules[r][c];
      if (
        modules[r][c + 1] === color &&
        modules[r + 1][c] === color &&
        modules[r + 1][c + 1] === color
      ) {
        penalty += 3;
      }
    }
  }

  // Rule 3: finder-like 1:1:3:1:1 patterns
  const matchPattern = (arr) => {
    const p1 = [true, false, true, true, true, false, true, false, false, false, false];
    const p2 = [false, false, false, false, true, false, true, true, true, false, true];
    let m1 = true;
    let m2 = true;
    for (let i = 0; i < 11; i += 1) {
      if (arr[i] !== p1[i]) m1 = false;
      if (arr[i] !== p2[i]) m2 = false;
    }
    return m1 || m2;
  };

  for (let r = 0; r < s; r += 1) {
    for (let c = 0; c <= s - 11; c += 1) {
      if (matchPattern(modules[r].slice(c, c + 11))) penalty += 40;
    }
  }
  for (let c = 0; c < s; c += 1) {
    for (let r = 0; r <= s - 11; r += 1) {
      const colSlice = [];
      for (let k = 0; k < 11; k += 1) colSlice.push(modules[r + k][c]);
      if (matchPattern(colSlice)) penalty += 40;
    }
  }

  // Rule 4: dark module ratio
  let darkCount = 0;
  for (let r = 0; r < s; r += 1) {
    for (let c = 0; c < s; c += 1) {
      if (modules[r][c]) darkCount += 1;
    }
  }
  const percent = (darkCount * 100) / (s * s);
  const k = Math.floor(Math.abs(percent - 50) / 5);
  penalty += k * 10;

  return penalty;
}

export function generateQrMatrix(text) {
  const bytes = encodeUtf8(text);
  const spec = selectVersion(bytes.length);
  const codewords = buildCodewords(bytes, spec);

  const ctx = createEmptyMatrix(spec.size);
  placeFunctionPatterns(ctx, spec);
  placeDataBits(ctx, codewords);

  let bestMask = 0;
  let bestPenalty = Infinity;

  for (let mask = 0; mask < 8; mask += 1) {
    applyMask(ctx, mask);
    drawFormatAndVersion(ctx, spec.version, mask);
    const penalty = computePenalty(ctx.modules);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
    }
    // Undo mask before trying next
    applyMask(ctx, mask);
  }

  applyMask(ctx, bestMask);
  drawFormatAndVersion(ctx, spec.version, bestMask);

  return {
    version: spec.version,
    size: spec.size,
    mask: bestMask,
    modules: ctx.modules,
  };
}
