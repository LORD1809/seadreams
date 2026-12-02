import type { InferSelectModel } from "drizzle-orm";
import type { bookings } from "../db/schema";
import { runtimeConfig } from "./config";

type Booking = InferSelectModel<typeof bookings>;
type ServiceAccount = { client_email: string; private_key: string; token_uri?: string };

function toBase64Url(value: string | ArrayBuffer) {
  const binary =
    typeof value === "string"
      ? unescape(encodeURIComponent(value))
      : String.fromCharCode(...new Uint8Array(value));
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function pemToBytes(pem: string) {
  const body = pem.replace(/-----[^-]+-----/g, "").replace(/\s/g, "");
  return Uint8Array.from(atob(body), (character) => character.charCodeAt(0));
}

export async function accessToken(credentials: ServiceAccount, scope = "https://www.googleapis.com/auth/spreadsheets") {
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = toBase64Url(JSON.stringify({
    iss: credentials.client_email,
    scope,
    aud: credentials.token_uri ?? "https://oauth2.googleapis.com/token",
    exp: now + 3500,
    iat: now,
  }));
  const unsigned = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToBytes(credentials.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  );
  const assertion = `${unsigned}.${toBase64Url(signed)}`;
  const response = await fetch(credentials.token_uri ?? "https://oauth2.googleapis.com/token", {
    method: "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!response.ok) throw new Error(`Google authentication failed (${response.status}).`);
  const result = (await response.json()) as { access_token?: string };
  if (!result.access_token) throw new Error("Google did not return an access token.");
  return result.access_token;
}

function bookingValues(booking: Booking, row: number) {
  const balance = Math.max(0, booking.totalAed - booking.paidAed);
  const status = booking.status.charAt(0).toUpperCase() + booking.status.slice(1);
  return [[
    booking.bookingId,
    booking.createdAt.slice(0, 10),
    booking.guestName,
    booking.guestPhone,
    booking.charterDate,
    booking.startTime,
    booking.durationHours,
    booking.yacht,
    booking.totalAed,
    booking.commissionAed,
    `=IF(I${row}=\"\",\"\",I${row}-J${row})`,
    booking.paidAed,
    `=IF(I${row}=\"\",\"\",I${row}-L${row})`,
    balance <= 0 && booking.totalAed > 0 ? "Paid" : booking.paidAed > 0 ? "Part Paid" : "Unpaid",
    status,
    booking.guestCount,
    booking.occasion,
    booking.guestEmail,
    booking.notes,
    booking.status === "confirmed" ? "Shared after confirmation" : "Pending confirmation",
    "Marina · JBR · Bluewaters · Ain Dubai",
    "Captain Javed",
    runtimeConfig().crewWhatsApp,
    booking.guestPhone,
    "Synced",
    booking.createdAt,
    booking.confirmedAt ?? "",
    booking.adminNotes,
  ]];
}

export async function syncBookingToGoogleSheet(booking: Booking) {
  const config = runtimeConfig();
  if (!config.googleServiceAccountJson) {
    return { configured: false as const, row: booking.sheetRow ?? null };
  }

  let credentials: ServiceAccount;
  try {
    credentials = JSON.parse(config.googleServiceAccountJson) as ServiceAccount;
  } catch {
    throw new Error("The Google service-account secret is not valid JSON.");
  }
  if (!credentials.client_email || !credentials.private_key) {
    throw new Error("The Google service-account secret is incomplete.");
  }

  const token = await accessToken(credentials);
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${config.googleSheetId}/values`;
  let row = booking.sheetRow;

  if (!row) {
    const lookup = await fetch(`${base}/${encodeURIComponent("Bookings!A4:A1000")}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!lookup.ok) throw new Error(`Could not read the booking tracker (${lookup.status}).`);
    const data = (await lookup.json()) as { values?: string[][] };
    const values = data.values ?? [];
    const existing = values.findIndex((item) => item?.[0] === booking.bookingId);
    row = existing >= 0 ? existing + 4 : values.length + 4;
  }

  const range = `Bookings!A${row}:AB${row}`;
  const update = await fetch(`${base}/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ range, majorDimension: "ROWS", values: bookingValues(booking, row) }),
  });
  if (!update.ok) {
    const detail = await update.text();
    throw new Error(`Could not update the booking tracker (${update.status}): ${detail.slice(0, 140)}`);
  }
  return { configured: true as const, row };
}

export async function clearBookingFromGoogleSheet(booking: Booking) {
  const config = runtimeConfig();
  if (!config.googleServiceAccountJson) {
    return { configured: false as const, row: booking.sheetRow ?? null };
  }

  let credentials: ServiceAccount;
  try {
    credentials = JSON.parse(config.googleServiceAccountJson) as ServiceAccount;
  } catch {
    throw new Error("The Google service-account secret is not valid JSON.");
  }
  if (!credentials.client_email || !credentials.private_key) {
    throw new Error("The Google service-account secret is incomplete.");
  }

  const token = await accessToken(credentials);
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${config.googleSheetId}/values`;
  let row = booking.sheetRow;

  if (!row) {
    const lookup = await fetch(`${base}/${encodeURIComponent("Bookings!A4:A1000")}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!lookup.ok) throw new Error(`Could not read the booking tracker (${lookup.status}).`);
    const data = (await lookup.json()) as { values?: string[][] };
    const values = data.values ?? [];
    const existing = values.findIndex((item) => item?.[0] === booking.bookingId);
    if (existing < 0) return { configured: true as const, row: null };
    row = existing + 4;
  }

  const range = `Bookings!A${row}:AB${row}`;
  const clear = await fetch(`${base}/${encodeURIComponent(range)}:clear`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!clear.ok) {
    const detail = await clear.text();
    throw new Error(`Could not clear the booking tracker (${clear.status}): ${detail.slice(0, 140)}`);
  }
  return { configured: true as const, row };
}
