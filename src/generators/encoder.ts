// ─────────────────────────────────────────────
// qr-unified / src/generators/encoder.ts
// Converts every QRPayload into a raw QR string
// ─────────────────────────────────────────────

import {
  QRType, QRPayload,
  URLPayload, TextPayload, EmailPayload, PhonePayload, SMSPayload,
  VCardPayload, MECardPayload, VEventPayload,
  WiFiPayload, BluetoothPayload,
  UPIPayload, BitcoinPayload, PayPalPayload,
  GeoPayload, MapsPayload,
  AppStorePayload, PlayStorePayload,
  WhatsAppPayload, TelegramPayload,
  TOTPPayload, OTPPayload, RawPayload,
} from "../types";

// ── helpers ──────────────────────────────────
const pad2 = (n: number) => String(n).padStart(2, "0");
const fmtDate = (d: Date) =>
  `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}` +
  `T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`;

const esc = (s: string) => s.replace(/[\\;,":]/g, c => `\\${c}`);
const pct = (s: string) => encodeURIComponent(s);

// ── encoder map ──────────────────────────────
type EncoderFn = (p: QRPayload) => string;

const encoders: Record<QRType, EncoderFn> = {
  [QRType.URL]: (p) => {
    const { url } = p as URLPayload;
    return url.startsWith("http") ? url : `https://${url}`;
  },

  [QRType.TEXT]: (p) => (p as TextPayload).text,

  [QRType.EMAIL]: (p) => {
    const { to, subject, body } = p as EmailPayload;
    const q: string[] = [];
    if (subject) q.push(`subject=${pct(subject)}`);
    if (body)    q.push(`body=${pct(body)}`);
    return `mailto:${to}${q.length ? "?" + q.join("&") : ""}`;
  },

  [QRType.PHONE]: (p) => `tel:${(p as PhonePayload).phone}`,

  [QRType.SMS]: (p) => {
    const { phone, message } = p as SMSPayload;
    return `smsto:${phone}${message ? `:${message}` : ""}`;
  },

  [QRType.VCARD]: (p) => {
    const v = p as VCardPayload;
    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `N:${esc(v.lastName ?? "")};${esc(v.firstName)};;;`,
      `FN:${esc(`${v.firstName} ${v.lastName ?? ""}`.trim())}`,
    ];
    if (v.org)     lines.push(`ORG:${esc(v.org)}`);
    if (v.title)   lines.push(`TITLE:${esc(v.title)}`);
    if (v.phone)   lines.push(`TEL;TYPE=CELL:${v.phone}`);
    if (v.email)   lines.push(`EMAIL:${v.email}`);
    if (v.url)     lines.push(`URL:${v.url}`);
    if (v.address) lines.push(`ADR:;;${esc(v.address)};;;;`);
    if (v.note)    lines.push(`NOTE:${esc(v.note)}`);
    lines.push("END:VCARD");
    return lines.join("\n");
  },

  [QRType.MECARD]: (p) => {
    const m = p as MECardPayload;
    const parts = [`MECARD:N:${m.name}`];
    if (m.phone) parts.push(`TEL:${m.phone}`);
    if (m.email) parts.push(`EMAIL:${m.email}`);
    if (m.url)   parts.push(`URL:${m.url}`);
    if (m.note)  parts.push(`NOTE:${m.note}`);
    return parts.join(";") + ";;";
  },

  [QRType.VEVENT]: (p) => {
    const e = p as VEventPayload;
    const lines = [
      "BEGIN:VEVENT",
      `SUMMARY:${esc(e.summary)}`,
      `DTSTART:${fmtDate(e.start)}`,
      `DTEND:${fmtDate(e.end)}`,
    ];
    if (e.location)    lines.push(`LOCATION:${esc(e.location)}`);
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`);
    lines.push("END:VEVENT");
    return lines.join("\n");
  },

  [QRType.WIFI]: (p) => {
    const w = p as WiFiPayload;
    const esc_wifi = (s: string) => s.replace(/[\\;,":]/g, c => `\\${c}`);
    return (
      `WIFI:T:${w.encryption};S:${esc_wifi(w.ssid)};` +
      `P:${w.password ? esc_wifi(w.password) : ""};` +
      `H:${w.hidden ? "true" : "false"};;`
    );
  },

  [QRType.BLUETOOTH]: (p) => {
    const b = p as BluetoothPayload;
    return `BT:${b.address}${b.name ? `;N:${b.name}` : ""};;`;
  },

  [QRType.UPI]: (p) => {
    const u = p as UPIPayload;
    const q = new URLSearchParams({ pa: u.vpa });
    if (u.name)     q.set("pn", u.name);
    if (u.amount)   q.set("am", String(u.amount));
    if (u.currency) q.set("cu", u.currency);
    if (u.note)     q.set("tn", u.note);
    return `upi://pay?${q.toString()}`;
  },

  [QRType.BITCOIN]: (p) => {
    const b = p as BitcoinPayload;
    const q: string[] = [];
    if (b.amount)  q.push(`amount=${b.amount}`);
    if (b.label)   q.push(`label=${pct(b.label)}`);
    if (b.message) q.push(`message=${pct(b.message)}`);
    return `bitcoin:${b.address}${q.length ? "?" + q.join("&") : ""}`;
  },

  [QRType.PAYPAL]: (p) => {
    const pp = p as PayPalPayload;
    const base = `https://paypal.me/${pp.username}`;
    return pp.amount ? `${base}/${pp.amount}${pp.currency ? pp.currency : ""}` : base;
  },

  [QRType.GEO]: (p) => {
    const g = p as GeoPayload;
    return `geo:${g.lat},${g.lng}${g.altitude !== undefined ? `,${g.altitude}` : ""}`;
  },

  [QRType.GOOGLE_MAPS]: (p) => {
    const g = p as MapsPayload;
    const label = g.label ? pct(g.label) : "";
    return `https://maps.google.com/?q=${g.lat},${g.lng}${label ? `(${label})` : ""}`;
  },

  [QRType.APP_STORE]: (p) =>
    `https://apps.apple.com/app/id${(p as AppStorePayload).appId}`,

  [QRType.PLAY_STORE]: (p) =>
    `https://play.google.com/store/apps/details?id=${(p as PlayStorePayload).packageName}`,

  [QRType.WHATSAPP]: (p) => {
    const w = p as WhatsAppPayload;
    const clean = w.phone.replace(/\D/g, "");
    return w.message
      ? `https://wa.me/${clean}?text=${pct(w.message)}`
      : `https://wa.me/${clean}`;
  },

  [QRType.TELEGRAM]: (p) =>
    `https://t.me/${(p as TelegramPayload).username}`,

  [QRType.TOTP]: (p) => {
    const t = p as TOTPPayload;
    const q = new URLSearchParams({ secret: t.secret });
    if (t.issuer)    q.set("issuer",    t.issuer);
    if (t.algorithm) q.set("algorithm", t.algorithm);
    if (t.digits)    q.set("digits",    String(t.digits));
    if (t.period)    q.set("period",    String(t.period));
    const label = t.issuer ? `${pct(t.issuer)}:${pct(t.account)}` : pct(t.account);
    return `otpauth://totp/${label}?${q.toString()}`;
  },

  [QRType.OTP]: (p) => {
    const o = p as OTPPayload;
    return o.issuer ? `OTP:${o.issuer}:${o.otp}` : `OTP:${o.otp}`;
  },

  [QRType.RAW]: (p) => (p as RawPayload).data,
};

/** Convert a typed payload to the raw QR string */
export function encodePayload(type: QRType, payload: QRPayload): string {
  const fn = encoders[type];
  if (!fn) throw new Error(`No encoder for QRType "${type}"`);
  return fn(payload);
}