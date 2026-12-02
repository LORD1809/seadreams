import { getRuntimeEnv } from "./runtime-env";

export function runtimeConfig() {
  const values = getRuntimeEnv();
  return {
    adminPasscode: values.ADMIN_PASSCODE ?? "",
    adminSessionSecret: values.ADMIN_SESSION_SECRET ?? values.ADMIN_PASSCODE ?? "",
    googleSheetId:
      values.GOOGLE_SHEET_ID ?? "10D0ETsqUT4gtu3NI7qBzUmQG2D09XdJvfbGCc6uQq4g",
    googleServiceAccountJson: values.GOOGLE_SERVICE_ACCOUNT_JSON ?? "",
    whatsappAccessToken: values.WHATSAPP_ACCESS_TOKEN ?? "",
    whatsappPhoneNumberId: values.WHATSAPP_PHONE_NUMBER_ID ?? "",
    crewWhatsApp: values.WHATSAPP_CREW_NUMBER ?? "971544179206",
    ownerWhatsApp: values.WHATSAPP_OWNER_NUMBER ?? "971558441809",
    customerTemplate: values.WHATSAPP_CUSTOMER_TEMPLATE ?? "",
    crewTemplate: values.WHATSAPP_CREW_TEMPLATE ?? "",
    ownerTemplate: values.WHATSAPP_OWNER_TEMPLATE ?? "sea_dreams_new_booking",
  };
}
