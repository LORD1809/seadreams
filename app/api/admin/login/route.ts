import { createAdminSession, verifyPasscode } from "../../../../server/admin-session";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as { passcode?: string };
    if (!verifyPasscode(payload.passcode ?? "")) {
      return Response.json({ error: "That admin passcode is not correct." }, { status: 401 });
    }
    await createAdminSession();
    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Admin access is unavailable.";
    return Response.json({ error: message }, { status: 503 });
  }
}
