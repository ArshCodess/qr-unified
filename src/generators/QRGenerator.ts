// ─────────────────────────────────────────────
// qr-unified / src/generators/QRGenerator.ts
// ─────────────────────────────────────────────

import QRCode from "qrcode";
import {
  GenerateOptions, GenerateResult, QRType, QRPayload,
  OutputFormat, ECLevel, QRStyle,
  URLPayload, TextPayload, EmailPayload, PhonePayload, SMSPayload,
  VCardPayload, MECardPayload, VEventPayload,
  WiFiPayload, BluetoothPayload,
  UPIPayload, BitcoinPayload, PayPalPayload,
  GeoPayload, MapsPayload,
  AppStorePayload, PlayStorePayload,
  WhatsAppPayload, TelegramPayload,
  TOTPPayload, OTPPayload, RawPayload,
} from "../types";
import { encodePayload } from "./encoder";

export class QRGenerator {
  private defaultECLevel: ECLevel;
  private defaultStyle: Required<QRStyle>;
  private defaultFormat: OutputFormat;

  constructor(defaults?: {
    ecLevel?: ECLevel;
    style?: QRStyle;
    format?: OutputFormat;
  }) {
    this.defaultECLevel = defaults?.ecLevel ?? "M";
    this.defaultFormat  = defaults?.format  ?? "dataURL";
    this.defaultStyle   = {
      dark:    defaults?.style?.dark    ?? "#000000",
      light:   defaults?.style?.light   ?? "#ffffff",
      width:   defaults?.style?.width   ?? 300,
      margin:  defaults?.style?.margin  ?? 4,
      quality: defaults?.style?.quality ?? 0.92,
    };
  }

  // ── Core generate ─────────────────────────
  async generate(opts: GenerateOptions): Promise<GenerateResult> {
    const format   = opts.format   ?? this.defaultFormat;
    const ecLevel  = opts.ecLevel  ?? this.defaultECLevel;
    const style    = { ...this.defaultStyle, ...opts.style };

    const rawString = encodePayload(opts.type, opts.payload);

    const qrOpts: QRCode.QRCodeToBufferOptions = {
      errorCorrectionLevel: ecLevel,
      width: style.width,
      margin: style.margin,
      color: { dark: style.dark, light: style.light },
    };

    let data: Buffer | string;
    let dataURL: string | undefined;

    switch (format) {
      case "buffer":
      case "png": {
        const buf = await QRCode.toBuffer(rawString, qrOpts);
        data = buf;
        dataURL = `data:image/png;base64,${buf.toString("base64")}`;
        break;
      }
      case "dataURL": {
        const url = await QRCode.toDataURL(rawString, qrOpts as QRCode.QRCodeToDataURLOptions);
        data = url;
        dataURL = url;
        break;
      }
      case "svg": {
        const svg = await QRCode.toString(rawString, {
          ...qrOpts,
          type: "svg",
        } as QRCode.QRCodeToStringOptions);
        data = svg;
        break;
      }
      case "terminal": {
        const term = await QRCode.toString(rawString, {
          ...qrOpts,
          type: "terminal",
        } as QRCode.QRCodeToStringOptions);
        data = term;
        break;
      }
      default:
        throw new Error(`Unsupported format: ${format}`);
    }

    return {
      type: opts.type,
      rawString,
      format,
      data,
      dataURL,
      meta: { width: style.width, ecLevel },
    };
  }

  // ── Convenience methods ───────────────────

  url(url: string, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.URL, payload: { url } as URLPayload, ...opts });
  }

  text(text: string, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.TEXT, payload: { text } as TextPayload, ...opts });
  }

  email(payload: EmailPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.EMAIL, payload, ...opts });
  }

  phone(phone: string, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.PHONE, payload: { phone } as PhonePayload, ...opts });
  }

  sms(payload: SMSPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.SMS, payload, ...opts });
  }

  vcard(payload: VCardPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.VCARD, payload, ...opts });
  }

  mecard(payload: MECardPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.MECARD, payload, ...opts });
  }

  event(payload: VEventPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.VEVENT, payload, ...opts });
  }

  wifi(payload: WiFiPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.WIFI, payload, ...opts });
  }

  bluetooth(payload: BluetoothPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.BLUETOOTH, payload, ...opts });
  }

  upi(payload: UPIPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.UPI, payload, ...opts });
  }

  bitcoin(payload: BitcoinPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.BITCOIN, payload, ...opts });
  }

  paypal(payload: PayPalPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.PAYPAL, payload, ...opts });
  }

  geo(payload: GeoPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.GEO, payload, ...opts });
  }

  maps(payload: MapsPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.GOOGLE_MAPS, payload, ...opts });
  }

  appStore(appId: string, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.APP_STORE, payload: { appId } as AppStorePayload, ...opts });
  }

  playStore(packageName: string, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.PLAY_STORE, payload: { packageName } as PlayStorePayload, ...opts });
  }

  whatsapp(payload: WhatsAppPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.WHATSAPP, payload, ...opts });
  }

  telegram(username: string, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.TELEGRAM, payload: { username } as TelegramPayload, ...opts });
  }

  totp(payload: TOTPPayload, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.TOTP, payload, ...opts });
  }

  otp(otp: string, issuer?: string, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.OTP, payload: { otp, issuer } as OTPPayload, ...opts });
  }

  raw(data: string, opts?: Partial<GenerateOptions>) {
    return this.generate({ type: QRType.RAW, payload: { data } as RawPayload, ...opts });
  }

  // ── Batch generation ──────────────────────
  async batch(items: GenerateOptions[]): Promise<GenerateResult[]> {
    return Promise.all(items.map(item => this.generate(item)));
  }
}