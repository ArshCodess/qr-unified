// ─────────────────────────────────────────────
// qr-unified / tests/index.test.ts
// ─────────────────────────────────────────────

import { QRGenerator, QRScanner, QRType, encodePayload, detectType } from "../src";

const gen  = new QRGenerator();
const scan = new QRScanner();

// ── Encoder tests ─────────────────────────────
describe("encodePayload", () => {
  test("URL — adds https if missing", () => {
    expect(encodePayload(QRType.URL, { url: "example.com" })).toBe("https://example.com");
  });

  test("URL — keeps existing scheme", () => {
    expect(encodePayload(QRType.URL, { url: "http://example.com" })).toBe("http://example.com");
  });

  test("EMAIL — full", () => {
    const r = encodePayload(QRType.EMAIL, { to: "a@b.com", subject: "Hi", body: "Hello" });
    expect(r).toContain("mailto:a@b.com");
    expect(r).toContain("subject=Hi");
    expect(r).toContain("body=Hello");
  });

  test("PHONE", () => {
    expect(encodePayload(QRType.PHONE, { phone: "+919876543210" })).toBe("tel:+919876543210");
  });

  test("SMS with message", () => {
    expect(encodePayload(QRType.SMS, { phone: "1234", message: "test" })).toBe("smsto:1234:test");
  });

  test("WIFI WPA", () => {
    const r = encodePayload(QRType.WIFI, { ssid: "MyNet", password: "pass123", encryption: "WPA" });
    expect(r).toContain("T:WPA");
    expect(r).toContain("S:MyNet");
    expect(r).toContain("P:pass123");
  });

  test("UPI", () => {
    const r = encodePayload(QRType.UPI, { vpa: "arsalaan@upi", name: "Arsalaan", amount: 100 });
    expect(r).toContain("upi://pay");
    expect(r).toContain("pa=arsalaan%40upi");
    expect(r).toContain("am=100");
  });

  test("BITCOIN", () => {
    const r = encodePayload(QRType.BITCOIN, { address: "1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf", amount: 0.001 });
    expect(r).toContain("bitcoin:1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf");
    expect(r).toContain("amount=0.001");
  });

  test("GEO", () => {
    const r = encodePayload(QRType.GEO, { lat: 26.8467, lng: 80.9462 });
    expect(r).toBe("geo:26.8467,80.9462");
  });

  test("VCARD has BEGIN and END", () => {
    const r = encodePayload(QRType.VCARD, { firstName: "Arsalaan", lastName: "Khan", phone: "+91900000000" });
    expect(r).toContain("BEGIN:VCARD");
    expect(r).toContain("END:VCARD");
    expect(r).toContain("Arsalaan");
  });

  test("TOTP format", () => {
    const r = encodePayload(QRType.TOTP, { secret: "JBSWY3DPEHPK3PXP", account: "user@example.com", issuer: "MyApp" });
    expect(r).toContain("otpauth://totp/");
    expect(r).toContain("secret=JBSWY3DPEHPK3PXP");
  });

  test("WHATSAPP", () => {
    const r = encodePayload(QRType.WHATSAPP, { phone: "+911234567890", message: "Hello" });
    expect(r).toContain("wa.me/");
    expect(r).toContain("Hello");
  });
});

// ── Detector tests ────────────────────────────
describe("detectType", () => {
  test("URL", ()   => expect(detectType("https://example.com").type).toBe(QRType.URL));
  test("EMAIL", () => expect(detectType("mailto:a@b.com").type).toBe(QRType.EMAIL));
  test("PHONE", () => expect(detectType("tel:+919876543210").type).toBe(QRType.PHONE));
  test("SMS",   () => expect(detectType("smsto:1234:hello").type).toBe(QRType.SMS));
  test("WIFI",  () => expect(detectType("WIFI:T:WPA;S:Net;P:pass;;").type).toBe(QRType.WIFI));
  test("GEO",   () => expect(detectType("geo:26.84,80.94").type).toBe(QRType.GEO));
  test("BITCOIN",() => expect(detectType("bitcoin:1A1zP1").type).toBe(QRType.BITCOIN));
  test("UPI",   () => expect(detectType("upi://pay?pa=x@upi").type).toBe(QRType.UPI));
  test("WHATSAPP", () => expect(detectType("https://wa.me/919999999999").type).toBe(QRType.WHATSAPP));
  test("TELEGRAM", () => expect(detectType("https://t.me/arsalaan").type).toBe(QRType.TELEGRAM));
  test("TEXT fallback", () => expect(detectType("just some text").type).toBe(QRType.TEXT));
  test("VCARD", () => expect(detectType("BEGIN:VCARD\nFN:Test\nEND:VCARD").type).toBe(QRType.VCARD));
  test("TOTP",  () => expect(detectType("otpauth://totp/user?secret=ABC").type).toBe(QRType.TOTP));
});

// ── Generator output tests ────────────────────
describe("QRGenerator", () => {
  test("url() returns dataURL string", async () => {
    const r = await gen.url("https://example.com");
    expect(r.dataURL).toMatch(/^data:image\/png;base64,/);
    expect(r.type).toBe(QRType.URL);
  });

  test("wifi() returns correct rawString", async () => {
    const r = await gen.wifi({ ssid: "TestNet", password: "abc123", encryption: "WPA" });
    expect(r.rawString).toContain("S:TestNet");
  });

  test("svg format returns SVG markup", async () => {
    const r = await gen.url("https://example.com", { format: "svg" });
    expect(r.data.toString()).toContain("<svg");
  });

  test("buffer format returns Buffer", async () => {
    const r = await gen.url("https://example.com", { format: "buffer" });
    expect(Buffer.isBuffer(r.data)).toBe(true);
  });

  test("batch generates multiple QRs", async () => {
    const results = await gen.batch([
      { type: QRType.URL, payload: { url: "https://a.com" } },
      { type: QRType.TEXT, payload: { text: "hello" } },
    ]);
    expect(results).toHaveLength(2);
  });

  test("upi() encodes correctly", async () => {
    const r = await gen.upi({ vpa: "test@upi", amount: 50 });
    expect(r.rawString).toContain("upi://pay");
  });

  test("custom style is applied", async () => {
    const customGen = new QRGenerator({ style: { dark: "#FF0000", width: 200 } });
    const r = await customGen.url("https://example.com", { format: "buffer" });
    expect(Buffer.isBuffer(r.data)).toBe(true);
    expect(r.meta.width).toBe(200);
  });
});

// ── Round-trip test (generate → detect string) ─
describe("Round-trip encode → detect", () => {
  const cases: Array<[QRType, Parameters<typeof encodePayload>[1]]> = [
    [QRType.URL,      { url: "https://example.com" }],
    [QRType.EMAIL,    { to: "a@b.com", subject: "Hi" }],
    [QRType.PHONE,    { phone: "+911234567890" }],
    [QRType.WIFI,     { ssid: "Net", password: "pw", encryption: "WPA" }],
    [QRType.UPI,      { vpa: "user@upi" }],
    [QRType.BITCOIN,  { address: "1A1zP1" }],
    [QRType.GEO,      { lat: 28.6, lng: 77.2 }],
    [QRType.WHATSAPP, { phone: "9199999999" }],
  ];

  test.each(cases)("%s round-trip", (type, payload) => {
    const raw = encodePayload(type, payload);
    const detected = detectType(raw);
    expect(detected.type).toBe(type);
  });
});