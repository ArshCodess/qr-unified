// ─────────────────────────────────────────────
// qr-unified / src/types/index.ts
// All shared types, enums, and interfaces
// ─────────────────────────────────────────────

/** Every QR payload type this library supports */
export enum QRType {
  // Plain data
  URL        = "URL",
  TEXT       = "TEXT",
  EMAIL      = "EMAIL",
  PHONE      = "PHONE",
  SMS        = "SMS",

  // Rich contact / calendar
  VCARD      = "VCARD",
  MECARD     = "MECARD",
  VEVENT     = "VEVENT",

  // Connectivity
  WIFI       = "WIFI",
  BLUETOOTH  = "BLUETOOTH",

  // Payments
  UPI        = "UPI",           // India UPI deep-link
  BITCOIN    = "BITCOIN",
  PAYPAL     = "PAYPAL",

  // Location
  GEO        = "GEO",
  GOOGLE_MAPS = "GOOGLE_MAPS",

  // App stores & social
  APP_STORE   = "APP_STORE",
  PLAY_STORE  = "PLAY_STORE",
  WHATSAPP    = "WHATSAPP",
  TELEGRAM    = "TELEGRAM",

  // Identity / auth
  TOTP        = "TOTP",          // Google Authenticator format
  OTP         = "OTP",

  // Raw / custom
  RAW         = "RAW",
}

// ── Error-correction levels ──────────────────
export type ECLevel = "L" | "M" | "Q" | "H";

// ── Output formats ───────────────────────────
export type OutputFormat = "png" | "svg" | "terminal" | "dataURL" | "buffer";

// ── Styling options ──────────────────────────
export interface QRStyle {
  /** Foreground (module) color  — hex / rgb / named  */
  dark?: string;
  /** Background (empty) color  */
  light?: string;
  /** Output width in pixels (PNG) or viewBox units (SVG) */
  width?: number;
  /** Margin in modules around the QR code */
  margin?: number;
  /** Quality 0-1 for PNG output */
  quality?: number;
}

// ── Payload shapes for each QRType ──────────

export interface URLPayload      { url: string }
export interface TextPayload     { text: string }
export interface EmailPayload    { to: string; subject?: string; body?: string }
export interface PhonePayload    { phone: string }
export interface SMSPayload      { phone: string; message?: string }

export interface VCardPayload {
  firstName: string; lastName?: string;
  org?: string; title?: string;
  phone?: string; email?: string;
  url?: string; address?: string;
  note?: string;
}

export interface MECardPayload {
  name: string; phone?: string;
  email?: string; url?: string;
  note?: string;
}

export interface VEventPayload {
  summary: string;
  start: Date; end: Date;
  location?: string; description?: string;
}

export interface WiFiPayload {
  ssid: string; password?: string;
  encryption: "WPA" | "WEP" | "nopass";
  hidden?: boolean;
}

export interface BluetoothPayload { address: string; name?: string }

export interface UPIPayload {
  vpa: string;          // e.g. user@upi
  name?: string;
  amount?: number;
  currency?: string;    // default INR
  note?: string;
}

export interface BitcoinPayload {
  address: string; amount?: number; label?: string; message?: string;
}

export interface PayPalPayload { username: string; amount?: number; currency?: string }

export interface GeoPayload    { lat: number; lng: number; altitude?: number }
export interface MapsPayload   { lat: number; lng: number; label?: string }

export interface AppStorePayload  { appId: string }
export interface PlayStorePayload { packageName: string }

export interface WhatsAppPayload { phone: string; message?: string }
export interface TelegramPayload { username: string }

export interface TOTPPayload {
  secret: string; issuer?: string; account: string;
  algorithm?: "SHA1" | "SHA256" | "SHA512";
  digits?: 6 | 8; period?: 15 | 30 | 60;
}

export interface OTPPayload { otp: string; issuer?: string }
export interface RawPayload { data: string }

/** Union of all payloads */
export type QRPayload =
  | URLPayload | TextPayload | EmailPayload | PhonePayload | SMSPayload
  | VCardPayload | MECardPayload | VEventPayload
  | WiFiPayload | BluetoothPayload
  | UPIPayload | BitcoinPayload | PayPalPayload
  | GeoPayload | MapsPayload
  | AppStorePayload | PlayStorePayload
  | WhatsAppPayload | TelegramPayload
  | TOTPPayload | OTPPayload | RawPayload;

// ── Generation options ───────────────────────
export interface GenerateOptions {
  type: QRType;
  payload: QRPayload;
  format?: OutputFormat;
  ecLevel?: ECLevel;
  style?: QRStyle;
}

export interface GenerateResult {
  type: QRType;
  rawString: string;
  format: OutputFormat;
  /** Buffer for "buffer" / "png", string for others */
  data: Buffer | string;
  /** Data-URL (always populated for convenience) */
  dataURL?: string;
  meta: { width: number; ecLevel: ECLevel; version?: number };
}

// ── Scan options / result ────────────────────
export interface ScanOptions {
  /** Path to image file (PNG / JPG / BMP / GIF) */
  filePath?: string;
  /** Raw pixel buffer (RGBA, row-major) */
  buffer?: { data: Uint8ClampedArray; width: number; height: number };
  /** Base-64 data URL */
  dataURL?: string;
}

export interface ScanResult {
  /** Raw decoded string from the QR */
  rawString: string;
  /** Best-guess QRType */
  detectedType: QRType;
  /** Structured payload if detectable */
  payload?: Partial<QRPayload>;
  /** Bounding-box corner points [x,y] */
  location?: {
    topLeft: [number, number];
    topRight: [number, number];
    bottomRight: [number, number];
    bottomLeft: [number, number];
  };
}