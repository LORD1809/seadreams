import { cookies } from "next/headers";
import { runtimeConfig } from "./config";

const COOKIE_NAME = "sd_admin";
const MAX_AGE = 60 * 60 * 24 * 30;

function bytesToBase64Url(bytes: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

async function signature(payload: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return bytesToBase64Url(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)),
  );
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let index = 0; index < a.length; index += 1) {
    result |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return result === 0;
}

export async function createAdminSession() {
  const secret = runtimeConfig().adminSessionSecret;
  if (!secret) throw new Error("Admin access is not configured yet.");
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `sea-dreams:${expires}`;
  const token = `${payload}.${await signature(payload, secret)}`;
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: MAX_AGE,
    path: "/",
  });
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function isAdminSession() {
  const secret = runtimeConfig().adminSessionSecret;
  if (!secret) return false;
  const token = (await cookies()).get(COOKIE_NAME)?.value ?? "";
  const lastDot = token.lastIndexOf(".");
  if (lastDot < 0) return false;
  const payload = token.slice(0, lastDot);
  const supplied = token.slice(lastDot + 1);
  const expires = Number(payload.split(":").at(-1));
  if (!Number.isFinite(expires) || expires < Date.now() / 1000) return false;
  return safeEqual(supplied, await signature(payload, secret));
}

export function verifyPasscode(candidate: string) {
  const expected = runtimeConfig().adminPasscode;
  return Boolean(expected) && safeEqual(candidate, expected);
}
