// ─────────────────────────────────────────────
// qr-unified / src/index.ts  — public API
// ─────────────────────────────────────────────

export * from "./types";
export { encodePayload }   from "./generators/encoder";
export { QRGenerator }     from "./generators/QRGenerator";
export { QRScanner }       from "./scanners/QRScanner";
export { detectType }      from "./scanners/detector";

// ── Convenience factory ───────────────────────
import { QRGenerator } from "./generators/QRGenerator";
import { QRScanner }   from "./scanners/QRScanner";

/** Pre-built generator with sane defaults */
export const qr = new QRGenerator();
/** Pre-built scanner */
export const scanner = new QRScanner();

// ── Version ────────────────────────────────────
export const VERSION = "1.0.0";