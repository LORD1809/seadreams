import {isAdminSession} from '../../../../../server/admin-session';
import {getRuntimeEnv} from '../../../../../server/runtime-env';
import type {FleetDb} from '../../../../../server/fleet/engine';
import {CalendarError,verifyCalendars,syncRuntime,syncStatus} from '../../../../../server/fleet/google-calendar';
async function authorised(request:Request){if(!await isAdminSession())throw new CalendarError('ADMIN_REQUIRED');if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)throw new CalendarError('ORIGIN_REJECTED');const env=getRuntimeEnv();if(!env.DB)throw new CalendarError('D1_UNAVAILABLE');return env;}
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const fail=(e:unknown)=>response({error:e instanceof CalendarError?e.code:'CALENDAR_OPERATION_FAILED'},e instanceof CalendarError&&e.code==='ADMIN_REQUIRED'?401:502);
export async function GET(request:Request){try{const env=await authorised(request);return response(await syncStatus(env.DB as unknown as FleetDb,env));}catch(e){return fail(e);}}
export async function POST(request:Request){try{const env=await authorised(request),text=await request.text();if(text.length>1024)throw new CalendarError('INVALID_REQUEST');let body;try{body=JSON.parse(text);}catch{throw new CalendarError('INVALID_REQUEST');}if(Object.keys(body??{}).length!==1)throw new CalendarError('INVALID_REQUEST');if(body.action==='verify')return response(await verifyCalendars(env));if(body.action==='sync')return response(await syncRuntime(env,5));throw new CalendarError('INVALID_REQUEST');}catch(e){return fail(e);}}
