// Deliberately independent of booking, repair, D1 and Sheets write modules.
import { SafetyError } from "./access";
const oauth = "https://oauth2.googleapis.com/token";
const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const encode = (value: unknown) => base64(new TextEncoder().encode(JSON.stringify(value)));
export function connectionFailure(error: unknown, stage: string) {
  const message=error instanceof Error?error.message.toLowerCase():'';
  if(message.includes('abortsignal')||message.includes('signal'))return new SafetyError(`${stage}_SIGNAL_INCOMPATIBLE`,502);
  if(message.includes('redirect'))return new SafetyError(`${stage}_REDIRECT_REJECTED`,502);
  if(message.includes('different request')||message.includes('outside of a request'))return new SafetyError(`${stage}_REQUEST_CONTEXT_ERROR`,502);
  if(error instanceof Error&&(error.name==='TimeoutError'||error.name==='AbortError'))return new SafetyError(`${stage}_TIMEOUT`,502);
  return new SafetyError(`${stage}_CONNECTION_FAILED`,502);
}
export function serviceAccountIdentity(json: string) {
  try {let data=JSON.parse(json);if(typeof data==='string')data=JSON.parse(data);return typeof data?.client_email==='string'&&/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.iam\.gserviceaccount\.com$/.test(data.client_email)?data.client_email:null;}catch{return null;}
}
export async function diagnoseSheets(credentialsJson: string, sheetId: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(sheetId)) throw new SafetyError("CONFIGURATION_INVALID");
  let credentials;
  try {credentials=JSON.parse(credentialsJson);if(typeof credentials==='string')credentials=JSON.parse(credentials);}catch{throw new SafetyError('SERVICE_ACCOUNT_JSON_INVALID',502);}
  if (!credentials || typeof credentials!=='object' || typeof credentials.client_email!=='string' || typeof credentials.private_key!=='string' || (credentials.token_uri && credentials.token_uri !== oauth)) throw new SafetyError("CONFIGURATION_INVALID");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${encode({alg: "RS256", typ: "JWT"})}.${encode({iss: credentials.client_email, scope: "https://www.googleapis.com/auth/spreadsheets.readonly", aud: oauth, iat: now, exp: now + 300})}`;
  let bytes;try{bytes=Uint8Array.from(atob(credentials.private_key.replaceAll('\\n','\n').replace(/-----[^-]+-----/g, "").replace(/\s/g, "")), c => c.charCodeAt(0));}catch{throw new SafetyError('SERVICE_ACCOUNT_KEY_ENCODING_INVALID',502);}
  let key;try{key=await crypto.subtle.importKey("pkcs8", bytes, {name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"}, false, ["sign"]);}catch{throw new SafetyError('SERVICE_ACCOUNT_KEY_INVALID',502);}
  let signature;try{signature=await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));}catch{throw new SafetyError('SERVICE_ACCOUNT_SIGNING_FAILED',502);}
  let auth;try{auth = await fetch(oauth, {method: "POST", redirect: "manual", signal: AbortSignal.timeout(10_000), headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${base64(new Uint8Array(signature))}`})});}catch(error){throw connectionFailure(error,'OAUTH');}
  if (!auth.ok) throw new SafetyError("OAUTH_FAILED", 502);
  let token;try{token = (await auth.json() as {access_token?: string}).access_token;}catch{throw new SafetyError('OAUTH_RESPONSE_INVALID',502);}
  if (!token) throw new SafetyError("OAUTH_FAILED", 502);
  const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}`);
  url.searchParams.set("includeGridData", "false");
  url.searchParams.set("fields", "spreadsheetId,properties(timeZone),sheets(properties(sheetId,title))");
  let response;try{response = await fetch(url, {method: "GET", redirect: "manual", signal: AbortSignal.timeout(10_000), headers: {Authorization: `Bearer ${token}`}});}catch{throw new SafetyError('METADATA_CONNECTION_FAILED',502);}
  if (!response.ok) throw new SafetyError("METADATA_READ_FAILED", 502);
  const result = await response.json() as {spreadsheetId?: string; properties?: {timeZone?: string}; sheets?: {properties?: {title?: string}}[]};
  if (result.spreadsheetId !== sheetId || result.properties?.timeZone !== "Asia/Dubai" || !result.sheets?.some(s => s.properties?.title === "Bookings")) throw new SafetyError("METADATA_TARGET_MISMATCH");
  return {authenticated: true, metadataReadable: true, targetVerified: true, readOnly: true, serviceAccountEmail: credentials.client_email, checkedAt: new Date().toISOString()};
}
