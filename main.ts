// The World Today — Friday, 4 December 2026.
//
// A one-page newspaper front page, drawn entirely from scratch with the
// Node standard library only: a hand-written PNG encoder (zlib deflate
// plus a CRC32 table built at run time), an RGB canvas with rectangles,
// lines, circles and triangles, and a tiny 5x7 pixel font drawn by hand.
// No network, no dependencies, no randomness, no clock: running it twice
// writes byte-identical PNG files.
//
// Run:   MAKEFUN_OUTPUT_DIR=out node main.ts
// Out:   <dir>/entry.png   (1024 x 1024, well under 1 MiB)

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PAGE_W = 1024;
const PAGE_H = 1024;

type RGB = [number, number, number];

const PAPER: RGB = [246, 241, 229]; // warm newsprint
const INK: RGB = [24, 24, 22]; // near-black ink
const RED: RGB = [158, 27, 27]; // headline red
const TAN: RGB = [233, 224, 201]; // pale box fill
const BLUE: RGB = [44, 74, 110]; // deep blue for water

// ---------------------------------------------------------------------------
// A 5x7 pixel font, one letterform at a time. Each glyph is seven rows of
// five bits, "1" for ink and "0" for paper. All copy on the page is set in
// capitals, so the font covers A-Z, 0-9 and the punctuation the page needs.
// ---------------------------------------------------------------------------

const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
};

const GLYPH_W = 5;
const GLYPH_H = 7;
const GLYPH_GAP = 1;

// ---------------------------------------------------------------------------
// Canvas: a plain RGB raster with the drawing tools the page needs.
// Everything clips to the page, so a stray coordinate can never corrupt
// the buffer. All arithmetic is integer except the circle points, which
// come from the same Math routines on every run.
// ---------------------------------------------------------------------------

class Canvas {
  readonly w: number;
  readonly h: number;
  readonly px: Buffer; // 3 bytes per pixel, row-major, no alpha

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = Buffer.alloc(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }

  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.w, x + w);
    const y1 = Math.min(this.h, y + h);
    for (let yy = y0; yy < y1; yy++) {
      let i = (yy * this.w + x0) * 3;
      for (let xx = x0; xx < x1; xx++) {
        this.px[i] = c[0];
        this.px[i + 1] = c[1];
        this.px[i + 2] = c[2];
        i += 3;
      }
    }
  }

  // Hollow rectangle, wall thickness t.
  rect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }

  // Bresenham line, one pixel wide.
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0);
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  // A filled disc of radius r around (cx, cy).
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      for (let x = -half; x <= half; x++) this.set(cx + x, cy + y, c);
    }
  }

  // A line drawn by stamping discs along its path: a thick line.
  lineFat(x0: number, y0: number, x1: number, y1: number, c: RGB, r: number): void {
    const dx = Math.abs(x1 - x0);
    const sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0);
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.disc(x0, y0, r, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  // Circle outline, one pixel wide, plotted point by point.
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = 0; a < 360; a++) {
      const t = (a * Math.PI) / 180;
      this.set(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    }
  }

  // Filled triangle, scanline by scanline.
  triangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGB): void {
    const v = [
      [ax, ay],
      [bx, by],
      [cx, cy],
    ].sort((p, q) => p[1] - q[1]);
    const [x0, y0] = v[0];
    const [x1, y1] = v[1];
    const [x2, y2] = v[2];
    const edge = (xa: number, ya: number, xb: number, yb: number, y: number): number => {
      if (yb === ya) return xa;
      return xa + ((xb - xa) * (y - ya)) / (yb - ya);
    };
    for (let y = y0; y <= y2; y++) {
      let xa: number;
      let xb: number;
      if (y < y1) {
        xa = edge(x0, y0, x2, y2, y);
        xb = edge(x0, y0, x1, y1, y);
      } else {
        xa = edge(x0, y0, x2, y2, y);
        xb = edge(x1, y1, x2, y2, y);
      }
      const lo = Math.ceil(Math.min(xa, xb));
      const hi = Math.floor(Math.max(xa, xb));
      for (let x = lo; x <= hi; x++) this.set(x, y, c);
    }
  }

  // --- text ---------------------------------------------------------------

  textWidth(s: string, scale: number): number {
    return s.length * (GLYPH_W + GLYPH_GAP) * scale - GLYPH_GAP * scale;
  }

  drawGlyph(ch: string, x: number, y: number, scale: number, c: RGB): void {
    const rows = GLYPHS[ch] ?? GLYPHS[" "];
    for (let r = 0; r < GLYPH_H; r++) {
      const row = rows[r];
      for (let col = 0; col < GLYPH_W; col++) {
        if (row[col] === "1") {
          this.fillRect(x + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
  }

  text(s: string, x: number, y: number, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of s) {
      this.drawGlyph(ch, cx, y, scale, c);
      cx += (GLYPH_W + GLYPH_GAP) * scale;
    }
  }

  textCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, Math.round(cx - this.textWidth(s, scale) / 2), y, scale, c);
  }

  // Greedy word wrap: split on spaces, pack as many words per line as fit.
  wrap(s: string, scale: number, maxW: number): string[] {
    const lines: string[] = [];
    let cur = "";
    for (const word of s.split(" ")) {
      const test = cur === "" ? word : cur + " " + word;
      if (cur === "" || this.textWidth(test, scale) <= maxW) {
        cur = test;
      } else {
        lines.push(cur);
        cur = word;
      }
    }
    if (cur !== "") lines.push(cur);
    return lines;
  }

  block(lines: string[], x: number, y: number, scale: number, leading: number, c: RGB): void {
    lines.forEach((ln, i) => this.text(ln, x, y + i * leading, scale, c));
  }
}

// ---------------------------------------------------------------------------
// PNG encoder, written from the format itself: signature, IHDR, one IDAT
// holding zlib-deflated scanlines with filter 0, and IEND. The CRC table
// is built at run time from the standard polynomial, so nothing here is
// copied in as a magic constant.
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(cv: Canvas): Buffer {
  const stride = PAGE_W * 3 + 1;
  const raw = Buffer.alloc(stride * PAGE_H);
  for (let y = 0; y < PAGE_H; y++) {
    const off = y * stride;
    raw[off] = 0; // filter type 0: no filter, keeps the output stable
    cv.px.copy(raw, off + 1, y * PAGE_W * 3, (y + 1) * PAGE_W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(PAGE_W, 0);
  ihdr.writeUInt32BE(PAGE_H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2: truecolour RGB
  ihdr[10] = 0; // compression: deflate
  ihdr[11] = 0; // filter: adaptive, unused here
  ihdr[12] = 0; // interlace: none
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
}

// ---------------------------------------------------------------------------
// Pictograms. Each one draws inside a square of side s at (x, y), in ink
// with a touch of red or blue. They are deliberately simple line-and-shape
// drawings: a newspaper illustration, not a photograph.
// ---------------------------------------------------------------------------

type Icon = (cv: Canvas, x: number, y: number, s: number) => void;

// An explosion: twelve rays around a dark core with a red heart.
const drawBlast: Icon = (cv, x, y, s) => {
  const cx = x + Math.floor(s / 2);
  const cy = y + Math.floor(s / 2);
  const r = Math.floor(s / 2) - 2;
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const len = i % 2 === 0 ? r : Math.round(r * 0.62);
    cv.lineFat(
      Math.round(cx + Math.cos(a) * r * 0.3),
      Math.round(cy + Math.sin(a) * r * 0.3),
      Math.round(cx + Math.cos(a) * len),
      Math.round(cy + Math.sin(a) * len),
      INK,
      2,
    );
  }
  cv.disc(cx, cy, Math.round(r * 0.3), INK);
  cv.disc(cx, cy, Math.round(r * 0.16), RED);
};

// A city skyline at night, lit windows, smoke curling from one roof.
const drawSkyline: Icon = (cv, x, y, s) => {
  const base = y + s - 4;
  cv.fillRect(x, base, s, 4, INK);
  const heights = [0.55, 0.85, 0.65, 1.0, 0.75];
  const bw = Math.floor(s / heights.length);
  heights.forEach((f, i) => {
    const bh = Math.round((s - 12) * f);
    const bx = x + i * bw + 2;
    cv.fillRect(bx, base - bh, bw - 4, bh, INK);
    for (let wy = base - bh + 5; wy < base - 8; wy += 9) {
      for (let wx = bx + 3; wx < bx + bw - 8; wx += 8) {
        cv.fillRect(wx, wy, 3, 4, PAPER);
      }
    }
  });
  cv.circle(x + Math.floor(s * 0.72), y + 8, 5, INK);
  cv.circle(x + Math.floor(s * 0.72) + 9, y + 2, 4, INK);
};

// A warship under way: hull, superstructure, mast with a red flag, waves.
const drawShip: Icon = (cv, x, y, s) => {
  const hy = y + Math.floor(s * 0.55);
  cv.fillRect(x + 8, hy, s - 22, Math.floor(s * 0.14), INK);
  cv.triangle(x + 4, hy, x + s - 4, hy, x + s - 16, hy + Math.floor(s * 0.26), INK);
  cv.fillRect(x + Math.floor(s * 0.38), hy - Math.floor(s * 0.22), Math.floor(s * 0.22), Math.floor(s * 0.22), INK);
  cv.line(x + Math.floor(s * 0.5), hy - Math.floor(s * 0.22), x + Math.floor(s * 0.5), y + 4, INK);
  cv.triangle(x + Math.floor(s * 0.5), y + 4, x + Math.floor(s * 0.5) + 16, y + 10, x + Math.floor(s * 0.5), y + 16, RED);
  for (let i = 0; i < 3; i++) {
    const wy = hy + Math.floor(s * 0.32) + i * 6;
    cv.line(x + 4 + i * 3, wy, x + s - 4 - i * 3, wy, BLUE);
  }
};

// Four falling bars on a baseline: a jobs chart heading down.
const drawBars: Icon = (cv, x, y, s) => {
  const n = 4;
  const bw = Math.floor(s / (n * 2));
  const fracs = [1.0, 0.78, 0.58, 0.38];
  cv.fillRect(x, y + s - 3, s, 3, INK);
  fracs.forEach((f, i) => {
    const bh = Math.round((s - 10) * f);
    cv.fillRect(x + i * 2 * bw + 2, y + s - 3 - bh, bw, bh, i === n - 1 ? RED : INK);
  });
};

// A small aeroplane seen from above: nose, fuselage, swept main wings
// and a tailplane. Drawn top-down so it stays readable at 44 pixels.
const drawPlane: Icon = (cv, x, y, s) => {
  const cx = x + Math.floor(s / 2);
  const cy = y + Math.floor(s / 2);
  // nose
  cv.triangle(cx - 4, y + 8, cx + 4, y + 8, cx, y + 2, INK);
  // fuselage
  cv.fillRect(cx - 4, y + 8, 8, s - 16, INK);
  // main wings, swept back
  cv.triangle(x + 2, cy + 8, cx - 4, cy - 4, cx - 4, cy + 8, INK);
  cv.triangle(x + s - 2, cy + 8, cx + 4, cy - 4, cx + 4, cy + 8, INK);
  // tailplane
  cv.fillRect(cx - 12, y + s - 12, 24, 4, INK);
};

// A medal on ribbons: the prize, and the panel that lost it.
const drawMedal: Icon = (cv, x, y, s) => {
  const cx = x + Math.floor(s / 2);
  const cy = y + Math.floor(s * 0.62);
  cv.triangle(cx - 14, y + 2, cx - 2, y + 2, cx - 8, cy - 6, RED);
  cv.triangle(cx + 2, y + 2, cx + 14, y + 2, cx + 8, cy - 6, RED);
  cv.disc(cx, cy, 14, INK);
  cv.disc(cx, cy, 10, PAPER);
  cv.disc(cx, cy, 6, RED);
};

// A house with a red roof: going home, after 134 years.
const drawHouse: Icon = (cv, x, y, s) => {
  const cx = x + Math.floor(s / 2);
  const base = y + s - 6;
  cv.fillRect(cx + 12, base - 48, 6, 12, INK);
  cv.fillRect(cx - 18, base - 26, 36, 26, INK);
  cv.triangle(cx - 24, base - 26, cx + 24, base - 26, cx, base - 44, RED);
  cv.fillRect(cx - 5, base - 14, 10, 14, PAPER);
  cv.fillRect(cx + 8, base - 20, 8, 8, PAPER);
};

// A little globe for the masthead: a circle, a squashed meridian, an equator.
function drawGlobe(cv: Canvas, cx: number, cy: number, r: number): void {
  cv.circle(cx, cy, r, INK);
  for (let a = 0; a < 360; a += 2) {
    const t = (a * Math.PI) / 180;
    cv.set(Math.round(cx + r * 0.5 * Math.cos(t)), Math.round(cy + r * Math.sin(t)), INK);
  }
  cv.line(cx - r, cy, cx + r, cy, INK);
}

// ---------------------------------------------------------------------------
// The front page itself. Seven stories from Friday 4 December 2026,
// chosen for consequence and breadth: Russia, the Ukraine war, the Middle
// East, the US economy, Venezuela, Norway and France.
// ---------------------------------------------------------------------------

function rule(cv: Canvas, x: number, y: number, w: number, t: number): void {
  cv.fillRect(x, y, w, t, INK);
}

// A half-width story: kicker, a headline wrapped beside a picture box,
// and a deck running the full width below.
function storyHalf(
  cv: Canvas,
  x: number,
  w: number,
  y: number,
  kick: string,
  head: string,
  deck: string,
  icon: Icon,
): void {
  const box = 88;
  const ix = x + w - box;
  cv.rect(ix, y, box, box, INK, 2);
  cv.fillRect(ix + 2, y + 2, box - 4, box - 4, TAN);
  icon(cv, ix + 8, y + 8, box - 16);
  cv.text(kick, x, y + 4, 2, RED);
  cv.block(cv.wrap(head, 3, w - box - 12), x, y + 28, 3, 23, INK);
  cv.block(cv.wrap(deck, 2, w), x, y + 102, 2, 15, INK);
}

// A third-width story: a small picture box, the kicker beside it, then
// headline and deck running the full width of the column.
function storyThird(
  cv: Canvas,
  x: number,
  w: number,
  y: number,
  kick: string,
  head: string,
  deck: string,
  icon: Icon,
): void {
  const box = 56;
  cv.rect(x, y, box, box, INK, 2);
  cv.fillRect(x + 2, y + 2, box - 4, box - 4, TAN);
  icon(cv, x + 6, y + 6, box - 12);
  cv.text(kick, x + box + 12, y + Math.floor(box / 2) - 7, 2, RED);
  cv.block(cv.wrap(head, 3, w), x, y + 68, 3, 23, INK);
  cv.block(cv.wrap(deck, 2, w), x, y + 144, 2, 15, INK);
}

function drawFrontPage(cv: Canvas): void {
  // Frame: a heavy outer rule and a fine inner one.
  cv.rect(14, 14, PAGE_W - 28, PAGE_H - 28, INK, 3);
  cv.rect(22, 22, PAGE_W - 44, PAGE_H - 44, INK, 1);

  // Masthead.
  drawGlobe(cv, 96, 72, 30);
  drawGlobe(cv, 928, 72, 30);
  cv.textCentered("THE WORLD TODAY", PAGE_W / 2, 44, 7, INK);
  rule(cv, 40, 102, PAGE_W - 80, 2);
  rule(cv, 40, 107, PAGE_W - 80, 1);
  cv.textCentered("FRIDAY, 4 DECEMBER 2026", PAGE_W / 2, 118, 3, INK);
  cv.textCentered("SEVEN STORIES FROM AROUND THE WORLD, IN ONE PAGE", PAGE_W / 2, 146, 2, INK);
  rule(cv, 40, 168, PAGE_W - 80, 4);
  rule(cv, 40, 176, PAGE_W - 80, 1);

  // Lead story: the blast at Sarov.
  cv.text("RUSSIA", 40, 188, 2, RED);
  cv.block(["BLAST AT RUSSIA'S", "NUCLEAR ARMS", "CENTRE KILLS FIVE"], 40, 212, 5, 40, INK);
  cv.block(
    cv.wrap(
      "FIRE AT THE SAROV WEAPONS RESEARCH SITE. OFFICIALS SAY NO RADIATION LEAKED AND THERE IS NO THREAT TO THE PUBLIC.",
      2,
      600,
    ),
    40,
    340,
    2,
    16,
    INK,
  );
  cv.rect(660, 190, 324, 200, INK, 2);
  cv.fillRect(662, 192, 320, 196, TAN);
  cv.textCentered("THE BLAST SITE", 822, 198, 2, INK);
  drawBlast(cv, 774, 234, 96);
  cv.textCentered("SAROV, RUSSIA", 822, 352, 2, INK);

  rule(cv, 40, 414, PAGE_W - 80, 2);

  // Row two: the war in Ukraine, and the strike in the Gulf.
  cv.fillRect(512, 426, 1, 168, INK);
  storyHalf(
    cv,
    40,
    456,
    426,
    "UKRAINE WAR",
    "DEADLY STRIKES ROCK KYIV",
    "RUSSIA SUMMONS BRITISH AND FRENCH ENVOYS OVER A 'FAKE' MACRON-BURNHAM CALL TRANSCRIPT.",
    drawSkyline,
  );
  storyHalf(
    cv,
    528,
    456,
    426,
    "MIDDLE EAST",
    "HOUTHI STRIKE KILLS SYRIA'S NAVY CHIEF",
    "FOUR OFFICERS DEAD IN AN ATTACK ON A NAVAL BASE IN SAUDI ARABIA.",
    drawShip,
  );

  rule(cv, 40, 606, PAGE_W - 80, 2);

  // Row three: jobs, a return from exile, and the Nobel panel.
  cv.fillRect(350, 618, 1, 176, INK);
  cv.fillRect(673, 618, 1, 176, INK);
  storyThird(
    cv,
    40,
    298,
    618,
    "UNITED STATES",
    "US SHEDS 6,000 JOBS IN NOVEMBER",
    "NOVEMBER PAYROLLS FALL SHORT OF EXPECTATIONS.",
    drawBars,
  );
  storyThird(
    cv,
    363,
    298,
    618,
    "VENEZUELA",
    "GONZALEZ RETURNS FROM EXILE",
    "BACK HOME AFTER TWO YEARS IN SPAIN.",
    drawPlane,
  );
  storyThird(
    cv,
    686,
    298,
    618,
    "NORWAY",
    "TRUMP CHEERS OUSTING OF NOBEL PANEL CHIEF",
    "A NEW TERM REJECTED - A FIRST IN 125 YEARS.",
    drawMedal,
  );

  rule(cv, 40, 806, PAGE_W - 80, 2);

  // Row four, full width: France brings the remains home.
  cv.text("FRANCE", 40, 822, 2, RED);
  cv.rect(896, 818, 88, 88, INK, 2);
  cv.fillRect(898, 820, 84, 84, TAN);
  drawHouse(cv, 902, 824, 76);
  cv.text("AFTER 134 YEARS, 'HUMAN ZOO' REMAINS GO HOME", 40, 848, 3, INK);
  cv.block(
    cv.wrap(
      "FRANCE RETURNS THE REMAINS OF SIX INDIGENOUS PEOPLE TO FRENCH GUIANA. PRESIDENT MACRON CALLS IT 'AN ACT OF TRUTH'.",
      2,
      840,
    ),
    40,
    880,
    2,
    15,
    INK,
  );

  // Footer.
  rule(cv, 40, 928, PAGE_W - 80, 2);
  cv.textCentered("THE WORLD TODAY - FRIDAY, 4 DECEMBER 2026", PAGE_W / 2, 940, 2, INK);
  cv.textCentered(
    "EVENTS OF 4 DECEMBER 2026, AS REPORTED THAT DAY - AP - REUTERS - SCMP - THE HINDU",
    PAGE_W / 2,
    960,
    2,
    INK,
  );
}

// ---------------------------------------------------------------------------
// Entry point. The output directory comes from MAKEFUN_OUTPUT_DIR when the
// harness sets it, and defaults to /output, where the grader expects it.
// ---------------------------------------------------------------------------

function main(): void {
  const cv = new Canvas(PAGE_W, PAGE_H, PAPER);
  drawFrontPage(cv);
  const png = encodePng(cv);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
