import type {AnyD1Database} from 'drizzle-orm/d1';
export type SeaDreamsRuntimeEnv = {
  FLEET_DEVELOPMENT_ENABLED?: string;
  FLEET_BOOTSTRAP_HASH?: string;
  FLEET_BOOTSTRAP_TOKEN_HASH?: string;
  FLEET_BOOTSTRAP_EXPIRES_AT?: string;
  GOOGLE_CALENDAR_60_ID?: string;
  GOOGLE_CALENDAR_38_ID?: string;
  GOOGLE_CALENDAR_SYNC_ENABLED?: string;
  SHEETS_DIAGNOSTIC_ENABLED?: string;
  SHEETS_DIAGNOSTIC_EXPIRES_AT?: string;
  DB?: AnyD1Database;
  ADMIN_PASSCODE?: string;
  ADMIN_SESSION_SECRET?: string;
  GOOGLE_SHEET_ID?: string;
  GOOGLE_SERVICE_ACCOUNT_JSON?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_CREW_NUMBER?: string;
  WHATSAPP_CUSTOMER_TEMPLATE?: string;
  WHATSAPP_CREW_TEMPLATE?: string;
  WHATSAPP_OWNER_NUMBER?: string;
  WHATSAPP_OWNER_TEMPLATE?: string;
};

declare global {
  var __SEA_DREAMS_RUNTIME_ENV__: SeaDreamsRuntimeEnv | undefined;
}

export function setRuntimeEnv(values: SeaDreamsRuntimeEnv) {
  globalThis.__SEA_DREAMS_RUNTIME_ENV__ = values;
}

export function getRuntimeEnv() {
  return globalThis.__SEA_DREAMS_RUNTIME_ENV__ ?? {};
}
