import type {BoatId,FleetDb} from './engine';
import type {SeaDreamsRuntimeEnv} from '../runtime-env';
import {accessToken} from '../google-sheets';

export class CalendarError extends Error {constructor(public code:string){super(code);}}
type Event={id?:string;etag?:string;status?:string;extendedProperties?:{private?:Record<string,string>};[key:string]:unknown};
export interface CalendarPort {get(calendar:string,id:string):Promise<Event|null>;put(calendar:string,id:string,event:Event,etag?:string):Promise<void>;remove(calendar:string,id:string,etag:string):Promise<void>;}
type Mapping={calendar_id:string;event_id:string;revision:number};
type Source={booking_id:string;yacht_id:BoatId;start_at:number;end_at:number;state:string;revision:number;assignment_review:number;status:string;guest_name:string;notes:string;guest_count:number};
export function targets(env:SeaDreamsRuntimeEnv):Record<BoatId,string>{
  const a=env.GOOGLE_CALENDAR_60_ID,b=env.GOOGLE_CALENDAR_38_ID;
  if(!a||!b||a===b||[a,b].some(x=>!/^[-a-zA-Z0-9_]+@group\.calendar\.google\.com$/.test(x)))throw new CalendarError('CALENDAR_CONFIGURATION_INVALID');
  return {'sea-dreams-60':a,'sea-dreams-38':b};
}
async function token(json:string){
  let account;try{account=JSON.parse(json);if(typeof account==='string')account=JSON.parse(account);}catch{throw new CalendarError('SERVICE_ACCOUNT_JSON_INVALID');}
  if(!account||typeof account.client_email!=='string'||typeof account.private_key!=='string'||(account.token_uri&&account.token_uri!=='https://oauth2.googleapis.com/token'))throw new CalendarError('SERVICE_ACCOUNT_CONFIGURATION_INVALID');
  account.private_key=account.private_key.replaceAll('\\n','\n');
  try{return await accessToken(account,'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly');}catch{throw new CalendarError('CALENDAR_OAUTH_FAILED');}
}
export class GoogleCalendarPort implements CalendarPort {
  private credential:Promise<string>|undefined;
  constructor(private json:string){}
  async request(calendar:string,path:string,method='GET',body?:Event,etag?:string){
    this.credential??=token(this.json);
    const url=new URL(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendar)}${path}`);
    if(method!=='GET')url.searchParams.set('sendUpdates','none');
    let r;try{r=await fetch(url,{method,redirect:'manual',signal:AbortSignal.timeout(8000),headers:{Authorization:`Bearer ${await this.credential}`,'Content-Type':'application/json',...(etag?{'If-Match':etag}:{})},...(body?{body:JSON.stringify(body)}:{})});}catch(e){if(e instanceof CalendarError)throw e;throw new CalendarError('CALENDAR_CONNECTION_FAILED');}
    if([404,410].includes(r.status))return null;
    if(!r.ok){let reason='';try{const d=await r.json() as {error?:{errors?:{reason?:string}[]}};reason=d.error?.errors?.[0]?.reason??'';}catch{}
      throw new CalendarError(reason==='accessNotConfigured'?'CALENDAR_API_NOT_ENABLED':`CALENDAR_HTTP_${r.status}`);}
    return r.status===204?{}:await r.json() as Event;
  }
  async get(calendar:string,id:string){const e=await this.request(calendar,`/events/${encodeURIComponent(id)}`);return e?.status==='cancelled'?null:e;}
  async put(calendar:string,id:string,event:Event,etag?:string){const r=await this.request(calendar,etag?`/events/${encodeURIComponent(id)}`:'/events',etag?'PUT':'POST',{...event,id},etag);if(!r)throw new CalendarError('CALENDAR_TARGET_MISSING');}
  async remove(calendar:string,id:string,etag:string){await this.request(calendar,`/events/${encodeURIComponent(id)}`,'DELETE',undefined,etag);}
}
export async function verifyCalendars(env:SeaDreamsRuntimeEnv){
  const ids=targets(env),port=new GoogleCalendarPort(env.GOOGLE_SERVICE_ACCOUNT_JSON??'');
  const result=[];
  for(const [yachtId,id] of Object.entries(ids)){
    const meta=await port.request(id,'?fields=id,summary,timeZone');
    if(!meta||meta.id!==id)throw new CalendarError('CALENDAR_NOT_SHARED');
    if(meta.timeZone!=='Asia/Dubai')throw new CalendarError('CALENDAR_TIMEZONE_MISMATCH');
    result.push({yachtId,readable:true,timezone:meta.timeZone});
  }
  return {authenticated:true,calendars:result,readOnly:true};
}
async function eventId(id:string,revision:number){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${id}:${revision}`));return 'sd'+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');}
const owned=(event:Event,id:string)=>{if(event.extendedProperties?.private?.bookingId!==id||!event.etag)throw new CalendarError('CALENDAR_EVENT_OWNERSHIP_UNVERIFIED');};
export async function syncQueue(db:FleetDb,port:CalendarPort,ids:Record<BoatId,string>,limit=3){
  const candidates=(await db.prepare('SELECT booking_id FROM calendar_outbox WHERE delivered_at IS NULL AND next_attempt_at<=unixepoch() AND COALESCE(lease_until,0)<=unixepoch() GROUP BY booking_id ORDER BY MIN(id) LIMIT ?').bind(Math.min(5,Math.max(1,limit))).all<{booking_id:string}>()).results;
  const result={processed:0,failed:0,errors:[] as string[]};
  for(const {booking_id:id} of candidates){
    const lease=Math.floor(Date.now()/1000)+120;
    const claim=await db.prepare('UPDATE calendar_outbox SET lease_until=?,attempts=attempts+1 WHERE booking_id=? AND delivered_at IS NULL AND NOT EXISTS(SELECT 1 FROM calendar_outbox locked WHERE locked.booking_id=? AND locked.delivered_at IS NULL AND locked.lease_until>unixepoch())').bind(lease,id,id).run();
    if(!claim.meta.changes)continue;
    const checkpoint=await db.prepare('SELECT MAX(id) AS high,MAX(attempts) AS attempts FROM calendar_outbox WHERE booking_id=? AND delivered_at IS NULL AND lease_until=?').bind(id,lease).first<{high:number;attempts:number}>();
    try{
      const source=await db.prepare('SELECT r.*,b.status,b.guest_name,b.guest_count,b.notes FROM fleet_reservations r JOIN bookings b ON b.booking_id=r.booking_id WHERE r.booking_id=?').bind(id).first<Source>();
      if(source?.assignment_review)throw new CalendarError('VESSEL_ASSIGNMENT_REVIEW_REQUIRED');
      let mapping=await db.prepare('SELECT calendar_id,event_id,revision FROM calendar_mappings WHERE booking_id=?').bind(id).first<Mapping>();
      const cancelled=!source||source.state!=='active'||source.status!=='confirmed';
      if(mapping&&(cancelled||mapping.calendar_id!==ids[source!.yacht_id])){
        const old=await port.get(mapping.calendar_id,mapping.event_id);if(old){owned(old,id);await port.remove(mapping.calendar_id,mapping.event_id,old.etag!);}
        if(!cancelled)mapping=null;
      }
      if(!cancelled){
        const target=ids[source!.yacht_id];if(!target)throw new CalendarError('CALENDAR_CONFIGURATION_INVALID');
        const persist=async()=>{await db.prepare('INSERT INTO calendar_mappings(booking_id,calendar_id,event_id,revision) VALUES(?,?,?,0) ON CONFLICT(booking_id) DO UPDATE SET calendar_id=excluded.calendar_id,event_id=excluded.event_id,revision=0,updated_at=CURRENT_TIMESTAMP').bind(id,mapping!.calendar_id,mapping!.event_id).run();};
        if(!mapping){mapping={calendar_id:target,event_id:await eventId(id,source!.revision),revision:0};await persist();}
        let existing=await port.get(target,mapping.event_id);
        if(!existing&&mapping.revision>0){mapping={calendar_id:target,event_id:await eventId(id,source!.revision),revision:0};await persist();existing=await port.get(target,mapping.event_id);}
        if(existing)owned(existing,id);
        const dateTime=(seconds:number)=>new Date((seconds+14400)*1000).toISOString().replace('Z','+04:00');
        const event:Event={summary:`Sea Dreams ${source!.yacht_id==='sea-dreams-60'?'60-ft':'38-ft'} · ${source!.guest_name}`,description:`Booking ${id}\n${source!.guest_count} guests.\nSpecial request: ${(source!.notes?.trim() || "None provided").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")}\nManage changes through the Sea Dreams booking dashboard.`,location:'Dubai Harbour Yacht Club',visibility:'private',start:{dateTime:dateTime(source!.start_at),timeZone:'Asia/Dubai'},end:{dateTime:dateTime(source!.end_at),timeZone:'Asia/Dubai'},reminders:{useDefault:false,overrides:[{method:'popup',minutes:60},{method:'popup',minutes:15}]},extendedProperties:{private:{bookingId:id,revision:String(source!.revision),managedBy:'SeaDreamsD1'}}};
        await port.put(target,mapping.event_id,event,existing?.etag);
        await db.prepare('UPDATE calendar_mappings SET revision=?,updated_at=CURRENT_TIMESTAMP WHERE booking_id=? AND calendar_id=? AND event_id=?').bind(source!.revision,id,target,mapping.event_id).run();
      }
      await db.prepare('UPDATE calendar_outbox SET delivered_at=CURRENT_TIMESTAMP,lease_until=NULL,last_error=\'\' WHERE booking_id=? AND id<=? AND delivered_at IS NULL AND lease_until=?').bind(id,checkpoint!.high,lease).run();result.processed++;
    }catch(e){
      const code=e instanceof CalendarError?e.code:'CALENDAR_SYNC_RETRY_REQUIRED';
      const delay=Math.min(3600,30*2**Math.min(7,checkpoint!.attempts-1));
      await db.prepare('UPDATE calendar_outbox SET lease_until=NULL,next_attempt_at=unixepoch()+?,last_error=? WHERE booking_id=? AND delivered_at IS NULL AND lease_until=?').bind(delay,code,id,lease).run();result.failed++;result.errors.push(code);
    }
  }
  return result;
}
export async function syncRuntime(env:SeaDreamsRuntimeEnv,limit=1){
  if(env.GOOGLE_CALENDAR_SYNC_ENABLED!=='1'||!env.DB)return {disabled:true};
  return syncQueue(env.DB as unknown as FleetDb,new GoogleCalendarPort(env.GOOGLE_SERVICE_ACCOUNT_JSON??''),targets(env),limit);
}
export async function syncStatus(db:FleetDb,env:SeaDreamsRuntimeEnv){
  const pending=await db.prepare('SELECT COUNT(*) AS count FROM calendar_outbox WHERE delivered_at IS NULL').first<{count:number}>();
  const mapped=await db.prepare('SELECT COUNT(*) AS count FROM calendar_mappings WHERE revision>0').first<{count:number}>();
  const errors=(await db.prepare("SELECT DISTINCT last_error FROM calendar_outbox WHERE delivered_at IS NULL AND last_error<>''").all<{last_error:string}>()).results.map(r=>r.last_error);
  return {enabled:env.GOOGLE_CALENDAR_SYNC_ENABLED==='1',pending:pending?.count??0,mapped:mapped?.count??0,errors,timezone:'Asia/Dubai'};
}
