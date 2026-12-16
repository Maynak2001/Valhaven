import "server-only";
import zlib from "node:zlib";

// The explored part of the world, as the game stores it: 2048 x 2048 pixels,
// one pixel is 12 metres. Row 0 is the south edge (z = -12288), column 0 the
// west edge. We keep it as a bit mask (1 bit per pixel, 512 KB) and gzip it.
export const SIZE = 2048;
export const PIXEL_M = 12;
export const MASK_BYTES = (SIZE * SIZE) / 8;
// The playable world is a disc of about 10 500 m around the middle.
export const WORLD_PIXELS = Math.round(Math.PI * (10_500 / PIXEL_M) ** 2);

export type Pin = { n: string; x: number; z: number; t: number };

/** The id of the world this site is about (WORLD_UID), or null when not set. */
export const worldUid = () => process.env.WORLD_UID?.trim() || null;

export function unpackMask(gz: Uint8Array | ArrayBuffer): Uint8Array | null {
  try {
    const out = zlib.gunzipSync(gz as Uint8Array, { maxOutputLength: MASK_BYTES });
    return out.length === MASK_BYTES ? new Uint8Array(out.buffer, out.byteOffset, out.length) : null;
  } catch {
    return null;
  }
}

export const packMask = (mask: Uint8Array) => zlib.gzipSync(mask, { level: 9 });

const BITS = new Uint8Array(256).map((_, i) => {
  let n = 0;
  for (let v = i; v; v >>= 1) n += v & 1;
  return n;
});
export function countBits(mask: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < mask.length; i++) n += BITS[mask[i]];
  return n;
}

/** Keeps only pins that are safe and useful to show. Never trusts the sender. */
export function cleanPins(v: unknown): Pin[] | null {
  if (!Array.isArray(v) || v.length > 800) return null;
  const out: Pin[] = [];
  for (const p of v as { n?: unknown; x?: unknown; z?: unknown; t?: unknown }[]) {
    const x = Number(p?.x);
    const z = Number(p?.z);
    const t = Number(p?.t);
    if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 11_000 || Math.abs(z) > 11_000) continue;
    if (!Number.isInteger(t) || t < 0 || t > 40) continue;
    out.push({ n: String(p?.n ?? "").slice(0, 40), x: Math.round(x), z: Math.round(z), t });
  }
  return out;
}

// ---- PNG (indexed colour, so a 2048 x 2048 picture stays tiny) ----------------
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "latin1");
  out.set(data, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(raw: Buffer, plte: number[], trns: number[]): Buffer {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(SIZE, 0);
  head.writeUInt32BE(SIZE, 4);
  head.set([8, 3, 0, 0, 0], 8); // 8 bit, indexed, no interlace
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", head),
    chunk("PLTE", Buffer.from(plte)),
    chunk("tRNS", Buffer.from(trns)),
    chunk("IDAT", zlib.deflateSync(raw, { level: 6 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
}

const bitAt = (mask: Uint8Array, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < SIZE && y < SIZE && ((mask[(y * SIZE + x) >> 3] >> ((y * SIZE + x) & 7)) & 1) === 1;

/**
 * The fog of war: unexplored pixels are dark, explored pixels see-through so the
 * terrain underneath shows, north at the top. Explored pixels next to unexplored
 * ones get a thin gold edge.
 */
export function maskToPng(mask: Uint8Array): Buffer {
  const on = (x: number, y: number) => bitAt(mask, x, y);
  const raw = Buffer.alloc((SIZE + 1) * SIZE); // each row: filter byte + SIZE pixels
  for (let row = 0; row < SIZE; row++) {
    const y = SIZE - 1 - row; // north up
    const base = row * (SIZE + 1);
    for (let x = 0; x < SIZE; x++) {
      if (!on(x, y)) continue;
      raw[base + 1 + x] = on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1) ? 1 : 2;
    }
  }
  return encodePng(raw, [11, 8, 5, 0, 0, 0, 250, 214, 130], [228, 0, 190]); // fog, clear, gold edge
}

/** One colour per crew member, in the order of the list. Page and picture must agree. */
export const CREW_COLORS = ["#e0523a", "#4aa8e0", "#7cc46a", "#c97be0", "#f2c35a", "#4fd1c5", "#f28b82", "#a3a3ff"];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * Tints each explored pixel with the colour of the crew member who explored it.
 * Where several did, their colours alternate pixel by pixel, so all of them stay
 * visible. Everything else is see-through.
 */
export function crewToPng(masks: Uint8Array[]): Buffer {
  const n = Math.min(masks.length, CREW_COLORS.length);
  const raw = Buffer.alloc((SIZE + 1) * SIZE);
  for (let row = 0; row < SIZE; row++) {
    const y = SIZE - 1 - row;
    const base = row * (SIZE + 1);
    for (let x = 0; x < SIZE; x++) {
      let who = 0;
      for (let k = 0; k < n; k++) who += bitAt(masks[k], x, y) ? 1 : 0;
      if (!who) continue;
      // the (x + y) % who -th explorer colours this pixel
      let pick = (x + y) % who;
      for (let k = 0; k < n; k++) {
        if (bitAt(masks[k], x, y) && pick-- === 0) {
          raw[base + 1 + x] = k + 1;
          break;
        }
      }
    }
  }
  return encodePng(
    raw,
    [0, 0, 0, ...CREW_COLORS.slice(0, n).flatMap(rgb)],
    [0, ...CREW_COLORS.slice(0, n).map(() => 150)],
  );
}
