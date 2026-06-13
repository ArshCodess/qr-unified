# qr-unified

> A unified TypeScript/Node.js package for **generating and scanning every QR code type** — URL, WiFi, vCard, UPI, TOTP, Bitcoin, and 20+ more — with a single, consistent API.

---

## Installation

```bash
npm install qr-unified
```

---

## Quick Start

```ts
import { QRGenerator, QRScanner, QRType } from "qr-unified";

const gen    = new QRGenerator();
const scanner = new QRScanner();

// Generate a URL QR as a data-URL (ready for <img src="...">)
const result = await gen.url("https://example.com");
console.log(result.dataURL); // data:image/png;base64,...

// Scan a QR from an image file
const scanned = await scanner.scanFile("./my-qr.png");
console.log(scanned.detectedType); // "URL"
console.log(scanned.payload);      // { url: "https://example.com" }
```

---

## Supported QR Types

| QRType         | Description                        | Convenience method       |
|----------------|------------------------------------|--------------------------|
| `URL`          | Web link                           | `gen.url()`              |
| `TEXT`         | Plain text                         | `gen.text()`             |
| `EMAIL`        | mailto: link                       | `gen.email()`            |
| `PHONE`        | tel: link                          | `gen.phone()`            |
| `SMS`          | SMS deep-link                      | `gen.sms()`              |
| `VCARD`        | Full contact card (vCard 3.0)      | `gen.vcard()`            |
| `MECARD`       | Lightweight contact card           | `gen.mecard()`           |
| `VEVENT`       | Calendar event (iCal)              | `gen.event()`            |
| `WIFI`         | WiFi credentials (WPA/WEP/open)    | `gen.wifi()`             |
| `BLUETOOTH`    | BT device address                  | `gen.bluetooth()`        |
| `UPI`          | India UPI payment link             | `gen.upi()`              |
| `BITCOIN`      | Bitcoin payment URI                | `gen.bitcoin()`          |
| `PAYPAL`       | PayPal.me link                     | `gen.paypal()`           |
| `GEO`          | GPS coordinates                    | `gen.geo()`              |
| `GOOGLE_MAPS`  | Google Maps link                   | `gen.maps()`             |
| `APP_STORE`    | Apple App Store link               | `gen.appStore()`         |
| `PLAY_STORE`   | Google Play Store link             | `gen.playStore()`        |
| `WHATSAPP`     | WhatsApp deep-link                 | `gen.whatsapp()`         |
| `TELEGRAM`     | Telegram profile link              | `gen.telegram()`         |
| `TOTP`         | Google Authenticator secret        | `gen.totp()`             |
| `OTP`          | One-time password                  | `gen.otp()`              |
| `RAW`          | Any custom string                  | `gen.raw()`              |

---

## API Reference

### `QRGenerator`

```ts
const gen = new QRGenerator({
  ecLevel: "M",          // L | M | Q | H  (error correction)
  format: "dataURL",     // png | svg | terminal | dataURL | buffer
  style: {
    dark: "#000000",     // module color
    light: "#ffffff",    // background color
    width: 300,          // size in px
    margin: 4,           // quiet zone modules
  }
});
```

#### `.generate(opts)` — generic method
```ts
const result = await gen.generate({
  type: QRType.WIFI,
  payload: { ssid: "HomeNet", password: "secret", encryption: "WPA" },
  format: "svg",
  ecLevel: "H",
  style: { width: 400, dark: "#1a1a2e" },
});
```

#### `GenerateResult` shape
```ts
{
  type: QRType;          // what was generated
  rawString: string;     // the encoded QR string
  format: OutputFormat;
  data: Buffer | string; // PNG buffer, SVG string, data-URL, etc.
  dataURL?: string;      // always a data:image/png;base64,... when applicable
  meta: { width: number; ecLevel: ECLevel };
}
```

#### Convenience methods (all return `Promise<GenerateResult>`)
```ts
gen.url("https://example.com")
gen.text("Hello, world!")
gen.email({ to: "you@example.com", subject: "Hi", body: "Hello" })
gen.phone("+919876543210")
gen.sms({ phone: "1234567890", message: "Meeting at 3pm" })
gen.vcard({ firstName: "Arsalaan", lastName: "Khan", email: "a@example.com", phone: "+91..." })
gen.wifi({ ssid: "HomeNet", password: "pass", encryption: "WPA" })
gen.upi({ vpa: "yourid@upi", name: "Arsalaan", amount: 100, currency: "INR" })
gen.bitcoin({ address: "1A1zP1...", amount: 0.001 })
gen.geo({ lat: 26.8467, lng: 80.9462 })
gen.totp({ secret: "JBSWY3DP", account: "user@example.com", issuer: "MyApp" })
gen.whatsapp({ phone: "+919999999999", message: "Hello!" })
gen.telegram("username")
```

#### `.batch(items)` — generate many at once
```ts
const results = await gen.batch([
  { type: QRType.URL,  payload: { url: "https://a.com" } },
  { type: QRType.WIFI, payload: { ssid: "Net", password: "pw", encryption: "WPA" } },
]);
```

---

### `QRScanner`

```ts
const scanner = new QRScanner();
```

#### `.scan(opts)` — unified method
```ts
// From file
await scanner.scan({ filePath: "./qr.png" });

// From data-URL
await scanner.scan({ dataURL: "data:image/png;base64,..." });

// From raw RGBA buffer (e.g. canvas.getImageData())
await scanner.scan({ buffer: { data: rgbaArray, width: 400, height: 400 } });
```

#### `.scanFile(path)` / `.scanDataURL(dataURL)` / `.scanBuffer(...)`
Direct method variants for convenience.

#### `.scanFolder(folderPath)` — scan all images in a directory
```ts
const results = await scanner.scanFolder("./qr-codes/");
// returns Array<ScanResult & { file: string }>
```

#### `ScanResult` shape
```ts
{
  rawString: string;           // raw decoded QR text
  detectedType: QRType;        // best-guess type
  payload?: Partial<QRPayload>; // structured fields
  location?: {                 // bounding box
    topLeft: [number, number];
    topRight: [number, number];
    bottomRight: [number, number];
    bottomLeft: [number, number];
  };
}
```

---

### Low-level utilities

```ts
import { encodePayload, detectType, QRType } from "qr-unified";

// Encode a payload to raw string (no image generated)
const raw = encodePayload(QRType.UPI, { vpa: "user@upi", amount: 50 });
// → "upi://pay?pa=user%40upi&am=50"

// Detect type + parse payload from any raw string
const { type, payload } = detectType("BEGIN:VCARD\nFN:Test\nEND:VCARD");
// → type: QRType.VCARD
```

---

## Output Formats

| Format       | `data` type  | Description                            |
|--------------|-------------|----------------------------------------|
| `"dataURL"`  | `string`    | `data:image/png;base64,...` (default)  |
| `"buffer"`   | `Buffer`    | Raw PNG bytes                          |
| `"png"`      | `Buffer`    | Alias for buffer                       |
| `"svg"`      | `string`    | Full SVG markup                        |
| `"terminal"` | `string`    | ASCII art for CLI display              |

---

## Examples

### Express endpoint — serve QR as image
```ts
import express from "express";
import { QRGenerator } from "qr-unified";

const app = express();
const gen = new QRGenerator({ format: "buffer" });

app.get("/qr", async (req, res) => {
  const { url } = req.query as { url: string };
  const result = await gen.url(url, { format: "buffer" });
  res.set("Content-Type", "image/png").send(result.data);
});
```

### Next.js API route
```ts
// pages/api/qr.ts
import { QRGenerator, QRType } from "qr-unified";

const gen = new QRGenerator();

export default async function handler(req, res) {
  const result = await gen.wifi({
    ssid: "GuestWifi",
    password: "Welcome123",
    encryption: "WPA",
  });
  res.json({ dataURL: result.dataURL });
}
```

### Batch generate & save all QRs
```ts
import fs from "fs";
import { QRGenerator, QRType } from "qr-unified";

const gen = new QRGenerator({ format: "buffer" });
const items = [
  { type: QRType.URL,   payload: { url: "https://product1.com" } },
  { type: QRType.URL,   payload: { url: "https://product2.com" } },
];

const results = await gen.batch(items);
results.forEach((r, i) => fs.writeFileSync(`qr_${i}.png`, r.data as Buffer));
```

---

## License

MIT © Arsalaan Khan