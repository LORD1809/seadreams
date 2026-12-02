import {isAdminSession} from '../../../../server/admin-session';
import {getRuntimeEnv} from '../../../../server/runtime-env';
import {calendar,hold,createBooking,changeReservation,configureBuffers,FleetError,fleetFailure,interval,type FleetDb} from '../../../../server/fleet/engine';
import {initialiseFleet,readUninitialisedCalendar} from '../../../../server/fleet/bootstrap';
async function database(request:Request,mutation=false){
  const env=getRuntimeEnv();if(env.FLEET_DEVELOPMENT_ENABLED!=='1')throw new FleetError('FLEET_DISABLED',404);
  if(!await isAdminSession())throw new FleetError('ADMIN_REQUIRED',401);
  if(mutation&&request.headers.get('Origin')!==new URL(request.url).origin)throw new FleetError('ORIGIN_REJECTED',403);
  if(!env.DB)throw new FleetError('D1_UNAVAILABLE',503);return env.DB as unknown as FleetDb;
}
const response=(value:unknown)=>Response.json(value,{headers:{'Cache-Control':'no-store'}});
function fail(error:unknown){const e=fleetFailure(error);return Response.json({error:e.code},{status:e.status,headers:{'Cache-Control':'no-store'}});}
export async function GET(request:Request){try{const db=await database(request),url=new URL(request.url);const start=interval(url.searchParams.get('from')??'','00:00',1).startAt,end=interval(url.searchParams.get('to')??'','00:00',1).startAt;const setting=await db.prepare('SELECT enforcement_enabled FROM fleet_settings WHERE id=1').first<{enforcement_enabled:number}>();return response(setting?.enforcement_enabled===1?await calendar(db,start,end):await readUninitialisedCalendar(db,start,end));}catch(e){return fail(e);}}
export async function POST(request:Request){try{
  const db=await database(request,true);const raw=await request.text();if(raw.length>8192)throw new FleetError('REQUEST_TOO_LARGE',413);let body;try{body=JSON.parse(raw);}catch{throw new FleetError('INVALID_REQUEST',400);}
  if(!body||typeof body!=='object')throw new FleetError('INVALID_REQUEST',400);
  if(body.action==='initialise'){
    if(Object.keys(body).length!==1)throw new FleetError('INVALID_REQUEST',400);
    const env=getRuntimeEnv(),remaining=Date.parse(env.FLEET_BOOTSTRAP_EXPIRES_AT??'')-Date.now();
    if(!env.FLEET_BOOTSTRAP_HASH||remaining<=0||remaining>15*60000||!Number.isFinite(remaining))throw new FleetError('BOOTSTRAP_NOT_AUTHORISED',403);
    return response(await initialiseFleet(db,env.FLEET_BOOTSTRAP_HASH));
  }
  const schemas:Record<string,string[]>= {buffers:['buffer60','buffer38','expected60','expected38'],hold:['requestKey','yachtId','date','time','hours','ttlMinutes'],book:['requestKey','yachtId','date','time','hours','guests','guestName','guestPhone','totalAed','holdId','holdRevision'],cancel:['id','revision'],reschedule:['id','revision','date','time','hours']};
  if(!Object.hasOwn(schemas,body.action)||Object.keys(body).some(k=>k!=='action'&&!schemas[body.action].includes(k)))throw new FleetError('INVALID_REQUEST',400);
  if(body.action==='hold')return response(await hold(db,body));
  if(body.action==='book')return response(await createBooking(db,body));
  if(body.action==='buffers')return response(await configureBuffers(db,body));
  return response(await changeReservation(db,body));
}catch(e){return fail(e);}}
