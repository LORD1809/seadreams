export class SafetyError extends Error {
  constructor(public code: string, public status = 409) { super(code); }
}
export async function authorizeSafety(request: Request, enabled: string | undefined, expires: string | undefined, admin: () => Promise<boolean>) {
  if (enabled !== "1") throw new SafetyError("DISABLED", 404);
  const remaining = Date.parse(expires ?? "") - Date.now();
  if (!Number.isFinite(remaining) || remaining <= 0 || remaining > 15 * 60_000) throw new SafetyError("AUTHORIZATION_EXPIRED", 403);
  if (request.method !== "POST") throw new SafetyError("METHOD_NOT_ALLOWED", 405);
  if (request.headers.get("Origin") !== new URL(request.url).origin) throw new SafetyError("ORIGIN_REJECTED", 403);
  if (!(await admin())) throw new SafetyError("ADMIN_REQUIRED", 401);
}
export async function safetyBody(request: Request) {
  const text = await request.text();
  if (text.length > 8192) throw new SafetyError("REQUEST_TOO_LARGE", 413);
  try { return JSON.parse(text); } catch { throw new SafetyError("INVALID_REQUEST", 400); }
}
export function safetyResponse(error: unknown) {
  return Response.json({error: error instanceof SafetyError ? error.code : "SAFETY_OPERATION_STOPPED"}, {
    status: error instanceof SafetyError ? error.status : 502, headers: {"Cache-Control": "no-store"},
  });
}
