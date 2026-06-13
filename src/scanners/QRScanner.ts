// ─────────────────────────────────────────────
// qr-unified / src/scanners/QRScanner.ts
// Reads QR codes from images (files, buffers, dataURLs)
// ─────────────────────────────────────────────

import jsQR from "jsqr";
import Jimp from "jimp";
import * as fs from "fs";
import * as path from "path";
import { ScanOptions, ScanResult, QRType } from "../types";
import { detectType } from "./detector";

export class QRScanner {
  // ── Unified scan entry-point ──────────────
  async scan(opts: ScanOptions): Promise<ScanResult> {
    if (opts.filePath) {
      return this.scanFile(opts.filePath);
    }
    if (opts.dataURL) {
      return this.scanDataURL(opts.dataURL);
    }
    if (opts.buffer) {
      return this.scanBuffer(opts.buffer.data, opts.buffer.width, opts.buffer.height);
    }
    throw new Error("QRScanner.scan: provide filePath, dataURL, or buffer");
  }

  // ── Scan from a file path ─────────────────
  async scanFile(filePath: string): Promise<ScanResult> {
    const abs = path.resolve(filePath);
    if (!fs.existsSync(abs)) throw new Error(`File not found: ${abs}`);
    const img = await Jimp.read(abs);
    return this._decodeJimp(img);
  }

  // ── Scan from a base64 data-URL ───────────
  async scanDataURL(dataURL: string): Promise<ScanResult> {
    const base64 = dataURL.replace(/^data:image\/\w+;base64,/, "");
    const buf = Buffer.from(base64, "base64");
    const img = await Jimp.read(buf);
    return this._decodeJimp(img);
  }

  // ── Scan from raw RGBA buffer ─────────────
  async scanBuffer(
    data: Uint8ClampedArray,
    width: number,
    height: number
  ): Promise<ScanResult> {
    return this._decode(data, width, height);
  }

  // ── Multi-scan: scan all images in a folder ─
  async scanFolder(folderPath: string): Promise<Array<ScanResult & { file: string }>> {
    const abs = path.resolve(folderPath);
    const files = fs.readdirSync(abs).filter(f => /\.(png|jpg|jpeg|bmp|gif)$/i.test(f));
    const results: Array<ScanResult & { file: string }> = [];
    for (const file of files) {
      try {
        const result = await this.scanFile(path.join(abs, file));
        results.push({ ...result, file });
      } catch {
        // skip unreadable files
      }
    }
    return results;
  }

  // ── Internal: jimp image → jsQR ──────────
  private async _decodeJimp(img: Jimp): Promise<ScanResult> {
    const { width, height } = img.bitmap;
    // Jimp stores RGBA, jsQR expects Uint8ClampedArray in RGBA order
    const rgba = new Uint8ClampedArray(img.bitmap.data.buffer);
    return this._decode(rgba, width, height);
  }

  private _decode(
    data: Uint8ClampedArray,
    width: number,
    height: number
  ): ScanResult {
    const code = jsQR(data, width, height, {
      inversionAttempts: "dontInvert",
    });

    if (!code) {
      // Try with inversion
      const code2 = jsQR(data, width, height, {
        inversionAttempts: "onlyInvert",
      });
      if (!code2) throw new Error("No QR code detected in the image");
      return this._buildResult(code2);
    }

    return this._buildResult(code);
  }

  private _buildResult(code: ReturnType<typeof jsQR> & object): ScanResult {
    if (!code) throw new Error("No QR code detected");

    const raw = (code as { data: string }).data;
    const loc = (code as { location: { topLeftCorner: { x: number; y: number }; topRightCorner: { x: number; y: number }; bottomRightCorner: { x: number; y: number }; bottomLeftCorner: { x: number; y: number } } }).location;
    const { type, payload } = detectType(raw);

    return {
      rawString: raw,
      detectedType: type,
      payload,
      location: loc
        ? {
            topLeft:     [loc.topLeftCorner.x,     loc.topLeftCorner.y],
            topRight:    [loc.topRightCorner.x,    loc.topRightCorner.y],
            bottomRight: [loc.bottomRightCorner.x, loc.bottomRightCorner.y],
            bottomLeft:  [loc.bottomLeftCorner.x,  loc.bottomLeftCorner.y],
          }
        : undefined,
    };
  }
}