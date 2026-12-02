import { isAdminSession } from "../../../../../server/admin-session";
import { getRuntimeEnv } from "../../../../../server/runtime-env";
import { runtimeConfig } from "../../../../../server/config";
import { authorizeSafety, safetyBody, safetyResponse, SafetyError } from "../../../../../server/safety/access";
import { diagnoseSheets, serviceAccountIdentity } from "../../../../../server/safety/diagnostic";
export async function GET() {
  if(!(await isAdminSession()))return Response.json({error:'ADMIN_REQUIRED'},{status:401,headers:{'Cache-Control':'no-store'}});
  const env=getRuntimeEnv();
  return Response.json({serviceAccountEmail:serviceAccountIdentity(runtimeConfig().googleServiceAccountJson),calendar60:env.GOOGLE_CALENDAR_60_ID??null,calendar38:env.GOOGLE_CALENDAR_38_ID??null,syncEnabled:env.GOOGLE_CALENDAR_SYNC_ENABLED==='1'},{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request: Request) {
  try {
    const env = getRuntimeEnv();
    await authorizeSafety(request, env.SHEETS_DIAGNOSTIC_ENABLED, env.SHEETS_DIAGNOSTIC_EXPIRES_AT, isAdminSession);
    const body = await safetyBody(request);
    if (!body || body.action !== "sheets-metadata" || Object.keys(body).length !== 1) throw new SafetyError("INVALID_REQUEST", 400);
    const config = runtimeConfig();
    return Response.json(await diagnoseSheets(config.googleServiceAccountJson, config.googleSheetId), {headers: {"Cache-Control": "no-store"}});
  } catch (error) { return safetyResponse(error); }
}
