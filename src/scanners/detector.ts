// ─────────────────────────────────────────────
// qr-unified / src/scanners/detector.ts
// Classifies a raw QR string and extracts payload
// ─────────────────────────────────────────────

import { QRType, QRPayload } from "../types";

interface DetectionResult {
  type: QRType;
  payload: Partial<QRPayload>;
}

// ── helpers ───────────────────────────────────
const lower = (s: string) => s.toLowerCase();

export function detectType(raw: string): DetectionResult {
  const s = raw.trim();
  const sl = lower(s);

  // ── TOTP / OTP ──────────────────────────────
  if (sl.startsWith("otpauth://totp/")) {
    try {
      const url = new URL(s);
      const secret = url.searchParams.get("secret") ?? "";
      const issuer  = url.searchParams.get("issuer") ?? undefined;
      const [, labelPart] = decodeURIComponent(url.pathname).split("/totp/");
      const account = labelPart?.includes(":") ? labelPart.split(":")[1] : labelPart ?? "";
      return { type: QRType.TOTP, payload: { secret, issuer, account } };
    } catch { /* fall through */ }
  }

  if (sl.startsWith("otpauth://")) {
    return { type: QRType.OTP, payload: { otp: s } };
  }

  // ── VCARD ──────────────────────────────────
  if (sl.startsWith("begin:vcard")) {
    const get = (key: string) => {
      const m = s.match(new RegExp(`^${key}[^:]*:(.*)$`, "mi"));
      return m ? m[1].trim() : undefined;
    };
    const fn = get("FN") ?? "";
    const [last, first] = (get("N") ?? "").split(";");
    return {
      type: QRType.VCARD,
      payload: {
        firstName: first ?? fn, lastName: last,
        email: get("EMAIL"), phone: get("TEL"),
        org: get("ORG"), url: get("URL"),
      },
    };
  }

  // ── MECARD ─────────────────────────────────
  if (sl.startsWith("mecard:")) {
    const body = s.slice(7);
    const get = (key: string) => {
      const m = body.match(new RegExp(`${key}:([^;]+)`));
      return m ? m[1] : undefined;
    };
    return {
      type: QRType.MECARD,
      payload: { name: get("N") ?? "", phone: get("TEL"), email: get("EMAIL") },
    };
  }

  // ── VEVENT ─────────────────────────────────
  if (sl.startsWith("begin:vevent")) {
    const get = (key: string) => {
      const m = s.match(new RegExp(`^${key}:(.*)$`, "mi"));
      return m ? m[1].trim() : undefined;
    };
    const parseDate = (d?: string) => d ? new Date(
      d.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?/, "$1-$2-$3T$4:$5:$6Z")
    ) : new Date();
    return {
      type: QRType.VEVENT,
      payload: {
        summary: get("SUMMARY") ?? "",
        start: parseDate(get("DTSTART")),
        end:   parseDate(get("DTEND")),
        location:    get("LOCATION"),
        description: get("DESCRIPTION"),
      },
    };
  }

  // ── WIFI ────────────────────────────────────
  if (sl.startsWith("wifi:")) {
    const get = (key: string) => {
      const m = s.match(new RegExp(`(?:^|;)${key}:([^;]*)`, "i"));
      return m ? m[1] : undefined;
    };
    return {
      type: QRType.WIFI,
      payload: {
        ssid: get("S") ?? "",
        password: get("P"),
        encryption: (get("T") ?? "nopass") as "WPA" | "WEP" | "nopass",
        hidden: get("H") === "true",
      },
    };
  }

  // ── UPI ─────────────────────────────────────
  if (sl.startsWith("upi://")) {
    try {
      const url = new URL(s);
      return {
        type: QRType.UPI,
        payload: {
          vpa:      url.searchParams.get("pa") ?? "",
          name:     url.searchParams.get("pn") ?? undefined,
          amount:   url.searchParams.get("am") ? Number(url.searchParams.get("am")) : undefined,
          currency: url.searchParams.get("cu") ?? undefined,
          note:     url.searchParams.get("tn") ?? undefined,
        },
      };
    } catch { /* fall through */ }
  }

  // ── BITCOIN ─────────────────────────────────
  if (sl.startsWith("bitcoin:")) {
    const [addrPart, qstr] = s.slice(8).split("?");
    const params = new URLSearchParams(qstr ?? "");
    return {
      type: QRType.BITCOIN,
      payload: {
        address: addrPart,
        amount:  params.get("amount") ? Number(params.get("amount")) : undefined,
        label:   params.get("label")  ?? undefined,
        message: params.get("message") ?? undefined,
      },
    };
  }

  // ── GEO ─────────────────────────────────────
  if (sl.startsWith("geo:")) {
    const [latLng] = s.slice(4).split("?");
    const [lat, lng, alt] = latLng.split(",").map(Number);
    return { type: QRType.GEO, payload: { lat, lng, altitude: alt } };
  }

  // ── mailto ──────────────────────────────────
  if (sl.startsWith("mailto:")) {
    try {
      const [to, qstr] = s.slice(7).split("?");
      const params = new URLSearchParams(qstr ?? "");
      return {
        type: QRType.EMAIL,
        payload: {
          to,
          subject: params.get("subject") ?? undefined,
          body:    params.get("body")    ?? undefined,
        },
      };
    } catch { /* fall through */ }
  }

  // ── tel ─────────────────────────────────────
  if (sl.startsWith("tel:")) {
    return { type: QRType.PHONE, payload: { phone: s.slice(4) } };
  }

  // ── SMS / SMSTO ─────────────────────────────
  if (sl.startsWith("smsto:") || sl.startsWith("sms:")) {
    const body = s.replace(/^smsto:|^sms:/i, "");
    const [phone, ...msgParts] = body.split(":");
    return { type: QRType.SMS, payload: { phone, message: msgParts.join(":") || undefined } };
  }

  // ── WhatsApp ────────────────────────────────
  if (sl.includes("wa.me/")) {
    const m = s.match(/wa\.me\/(\d+)/);
    const q = s.includes("?text=") ? decodeURIComponent(s.split("?text=")[1]) : undefined;
    return { type: QRType.WHATSAPP, payload: { phone: m ? m[1] : "", message: q } };
  }

  // ── Telegram ────────────────────────────────
  if (sl.match(/t\.me\/([^/?]+)/)) {
    const m = s.match(/t\.me\/([^/?]+)/);
    return { type: QRType.TELEGRAM, payload: { username: m ? m[1] : "" } };
  }

  // ── Google Maps ─────────────────────────────
  if (sl.includes("maps.google.com") || sl.includes("goo.gl/maps")) {
    const m = s.match(/[?&]q=([-\d.]+),([-\d.]+)/);
    return {
      type: QRType.GOOGLE_MAPS,
      payload: m ? { lat: Number(m[1]), lng: Number(m[2]) } : {},
    };
  }

  // ── App Store ───────────────────────────────
  if (sl.includes("apps.apple.com")) {
    const m = s.match(/\/id(\d+)/);
    return { type: QRType.APP_STORE, payload: { appId: m ? m[1] : "" } };
  }

  // ── Play Store ──────────────────────────────
  if (sl.includes("play.google.com/store")) {
    const m = s.match(/[?&]id=([^&]+)/);
    return { type: QRType.PLAY_STORE, payload: { packageName: m ? m[1] : "" } };
  }

  // ── PayPal ──────────────────────────────────
  if (sl.includes("paypal.me/")) {
    const m = s.match(/paypal\.me\/([^/?]+)\/?([^?]*)?/);
    return {
      type: QRType.PAYPAL,
      payload: { username: m ? m[1] : "", amount: m && m[2] ? Number(m[2]) : undefined },
    };
  }

  // ── Generic URL ─────────────────────────────
  if (sl.startsWith("http://") || sl.startsWith("https://")) {
    return { type: QRType.URL, payload: { url: s } };
  }

  // ── Fallback: raw text ───────────────────────
  return { type: QRType.TEXT, payload: { text: s } };
}