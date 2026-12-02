export type FleetDb = {
  prepare(sql:string): {bind(...values:(string|number|null)[]):ReturnType<FleetDb['prepare']>; all<T=Record<string,unknown>>():Promise<{results:T[]}>; first<T=Record<string,unknown>>():Promise<T|null>; run():Promise<{meta:{changes:number}}>};
  batch(statements:ReturnType<FleetDb['prepare']>[]):Promise<unknown[]>;
};
export const BOATS = [{id:'sea-dreams-60',name:'60-ft luxury yacht',guests:12,databaseName:'Sea Dreams — 60 ft'},{id:'sea-dreams-38',name:'38-ft fishing & cruise boat',guests:10,databaseName:'Sea Dreams — 38 ft'}] as const;
export type BoatId = typeof BOATS[number]['id'];
export class FleetError extends Error {constructor(public code:string,public status=409){super(code);}}
export function interval(date:string,time:string,hours:number) {
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time)||!Number.isFinite(hours)||hours<0.5||hours>24||!Number.isInteger(hours*60))throw new FleetError('INVALID_INTERVAL',400);
  const ms=Date.parse(`${date}T${time}:00+04:00`);
  if(!Number.isFinite(ms)||new Date(ms+14400000).toISOString().slice(0,16)!==`${date}T${time}`)throw new FleetError('INVALID_INTERVAL',400);
  return {startAt:ms/1000,endAt:ms/1000+hours*3600};
}
export function boat(id:string){const b=BOATS.find(x=>x.id===id);if(!b)throw new FleetError('INVALID_YACHT',400);return b;}
export function fleetFailure(e:unknown){
  if(e instanceof FleetError)return e;
  let cursor:unknown=e;let message='';
  for(let i=0;i<5&&cursor instanceof Error;i++){message+=' '+cursor.message;cursor=cursor.cause;}
  for(const code of ['FLEET_CONFLICT','FLEET_INVALID_INTERVAL','FLEET_INVALID_BOOKING','FLEET_STALE_REVISION','FLEET_HOLD_EXPIRED','FLEET_ASSIGNMENT_REVIEW'])if(message.includes(code))return new FleetError(code,code.includes('INVALID')?400:409);
  return new FleetError('FLEET_UNAVAILABLE',503);
}
export async function assertEnabled(db:FleetDb){const row=await db.prepare('SELECT enforcement_enabled FROM fleet_settings WHERE id=1').first<{enforcement_enabled:number}>();if(row?.enforcement_enabled!==1)throw new FleetError('FLEET_NOT_ENABLED',503);}
export async function configureBuffers(db:FleetDb,p:{buffer60:number;buffer38:number;expected60:number;expected38:number}){
  await assertEnabled(db);if([p.buffer60,p.buffer38].some(x=>!Number.isInteger(x)||x<15||x>120))throw new FleetError('INVALID_BUFFER',400);
  const changed=await db.prepare('UPDATE fleet_settings SET buffer_60=?,buffer_38=? WHERE id=1 AND buffer_60=? AND buffer_38=?').bind(p.buffer60,p.buffer38,p.expected60,p.expected38).run();
  if(changed.meta.changes===0)throw new FleetError('SETTINGS_CHANGED');return{updated:true};
}
export type Reservation={id:string;booking_id:string|null;yacht_id:BoatId;start_at:number;end_at:number;kind:'confirmed'|'hold';state:string;expires_at:number|null;revision:number;label?:string;assignment_review?:number};
export type CalendarEvent={id:string;bookingId:string|null;yachtId:BoatId;startAt:number;endAt:number;kind:string;revision:number;expiresAt:number|null;label:string;assignmentReview?:boolean};
export function exceptions(events:CalendarEvent[],buffers:Record<BoatId,number>){
  const active=events.filter(e=>e.kind==='confirmed').sort((a,b)=>a.startAt-b.startAt);const flags:{type:'overlap'|'turnaround';yachtId:BoatId;first:string;second:string;minutes:number}[]=[];
  for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
    const a=active[i],b=active[j];if(a.yachtId!==b.yachtId)continue;
    const overlap=Math.min(a.endAt,b.endAt)-Math.max(a.startAt,b.startAt);
    if(overlap>0)flags.push({type:'overlap',yachtId:a.yachtId,first:a.id,second:b.id,minutes:overlap/60});
    else if(b.startAt-a.endAt<buffers[a.yachtId]*60)flags.push({type:'turnaround',yachtId:a.yachtId,first:a.id,second:b.id,minutes:(b.startAt-a.endAt)/60});
  }
  return flags;
}
export function freeWindows(events:CalendarEvent[],yachtId:BoatId,start:number,end:number,buffer:number){
  const occupied=events.filter(e=>(e.yachtId===yachtId||e.assignmentReview)&&(e.kind==='confirmed'||e.kind==='hold')).map(e=>({start:Math.max(start,e.startAt-buffer*60),end:Math.min(end,e.endAt+buffer*60)})).filter(e=>e.end>e.start).sort((a,b)=>a.start-b.start);
  const free:{startAt:number;endAt:number}[]=[];let cursor=start;
  for(const e of occupied){if(e.start>cursor)free.push({startAt:cursor,endAt:e.start});cursor=Math.max(cursor,e.end);}
  if(cursor<end)free.push({startAt:cursor,endAt:end});return free;
}
export async function calendar(db:FleetDb,start:number,end:number){
  await assertEnabled(db);
  if(!Number.isInteger(start)||!Number.isInteger(end)||end<=start||end-start>42*86400)throw new FleetError('INVALID_RANGE',400);
  const settings=await db.prepare('SELECT buffer_60,buffer_38 FROM fleet_settings WHERE id=1').first<{buffer_60:number;buffer_38:number}>();
  const buffers:Record<BoatId,number>={'sea-dreams-60':settings!.buffer_60,'sea-dreams-38':settings!.buffer_38};
  const pad=Math.max(...Object.values(buffers))*60;
  const rows=(await db.prepare("SELECT r.*,COALESCE(b.guest_name,'Temporary hold') AS label FROM fleet_reservations r LEFT JOIN bookings b ON r.booking_id=b.booking_id WHERE r.start_at<? AND r.end_at>? AND r.state='active' AND (r.kind='confirmed' OR r.expires_at>unixepoch()) ORDER BY r.start_at").bind(end+pad,start-pad).all<Reservation>()).results;
  const events:CalendarEvent[]=rows.map(r=>({id:r.id,bookingId:r.booking_id,yachtId:r.yacht_id,startAt:r.start_at,endAt:r.end_at,kind:r.kind,revision:r.revision,expiresAt:r.expires_at,label:r.label!,assignmentReview:Boolean(r.assignment_review)}));
  return{timezone:'Asia/Dubai',startAt:start,endAt:end,buffers,boats:BOATS,events,exceptions:exceptions(events,buffers),assignmentReviews:events.filter(e=>e.assignmentReview).map(e=>e.bookingId),available:BOATS.map(b=>({yachtId:b.id,windows:freeWindows(events,b.id,start,end,buffers[b.id])}))};
}
const clean=(v:unknown,max:number)=>typeof v==='string'?v.trim().slice(0,max):'';
async function fingerprint(v:unknown){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)));return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');}
function requestKey(v:unknown){if(typeof v!=='string'||!/^[A-Za-z0-9_-]{16,100}$/.test(v))throw new FleetError('REQUEST_KEY_REQUIRED',400);return v;}
export async function hold(db:FleetDb,p:{requestKey:string;yachtId:string;date:string;time:string;hours:number;ttlMinutes:number}){
  await assertEnabled(db);boat(p.yachtId);const span=interval(p.date,p.time,p.hours),key=requestKey(p.requestKey);
  if(!Number.isInteger(p.ttlMinutes)||p.ttlMinutes<1||p.ttlMinutes>30)throw new FleetError('INVALID_HOLD_DURATION',400);
  if(span.startAt<=Date.now()/1000)throw new FleetError('PAST_HOLD',400);
  const hash=await fingerprint({yachtId:p.yachtId,...span,ttl:p.ttlMinutes});
  const existing=await db.prepare('SELECT * FROM fleet_reservations WHERE request_key=?').bind(key).first<Reservation&{fingerprint:string}>();
  if(existing){if(existing.fingerprint!==hash)throw new FleetError('IDEMPOTENCY_MISMATCH');return existing;}
  const id=`hold:${crypto.randomUUID()}`;
  try{await db.prepare("INSERT INTO fleet_reservations(id,yacht_id,start_at,end_at,kind,expires_at,request_key,fingerprint) VALUES(?,?,?,?,'hold',unixepoch()+?,?,?)").bind(id,p.yachtId,span.startAt,span.endAt,p.ttlMinutes*60,key,hash).run();}
  catch(e){const prior=await db.prepare('SELECT * FROM fleet_reservations WHERE request_key=?').bind(key).first<Reservation&{fingerprint:string}>();if(prior&&prior.fingerprint===hash)return prior;throw fleetFailure(e);}
  return db.prepare('SELECT * FROM fleet_reservations WHERE id=?').bind(id).first<Reservation>();
}
export type NewBooking={requestKey:string;yachtId:string;date:string;time:string;hours:number;guests:number;guestName:string;guestPhone:string;totalAed:number;holdId?:string;holdRevision?:number};
export async function createBooking(db:FleetDb,p:NewBooking){
  await assertEnabled(db);const vessel=boat(p.yachtId),span=interval(p.date,p.time,p.hours),key=requestKey(p.requestKey);
  const name=clean(p.guestName,100),phone=clean(p.guestPhone,24);
  if(name.length<2||phone.replace(/\D/g,'').length<8||!Number.isInteger(p.guests)||p.guests<1||p.guests>vessel.guests||!Number.isFinite(p.totalAed)||p.totalAed<0)throw new FleetError('INVALID_BOOKING',400);
  const normalized={yacht:vessel.id,...span,guests:p.guests,name,phone,total:p.totalAed,holdId:p.holdId??null,holdRevision:p.holdRevision??null};const hash=await fingerprint(normalized);
  const prior=await db.prepare('SELECT * FROM fleet_commands WHERE request_key=?').bind(key).first<{fingerprint:string;booking_id:string}>();
  if(prior){if(prior.fingerprint!==hash)throw new FleetError('IDEMPOTENCY_MISMATCH');return{bookingId:prior.booking_id,replayed:true};}
  const id=`SD-F-${new Date(span.startAt*1000+14400000).toISOString().slice(0,10).replaceAll('-','')}-${crypto.randomUUID().replaceAll('-','').toUpperCase()}`;
  const statements=[db.prepare('INSERT INTO fleet_commands(request_key,fingerprint,booking_id,hold_id,hold_revision,yacht_id,start_at,end_at) VALUES(?,?,?,?,?,?,?,?)').bind(key,hash,id,p.holdId??null,p.holdRevision??null,vessel.id,span.startAt,span.endAt)];
  if(p.holdId){
    statements.push(db.prepare("UPDATE fleet_reservations SET state='converted',revision=revision+1 WHERE id=? AND revision=?").bind(p.holdId,p.holdRevision??null));
  }
  statements.push(db.prepare("INSERT INTO bookings(booking_id,guest_name,guest_phone,charter_date,start_time,duration_hours,guest_count,yacht,status,total_aed,occasion,confirmed_at) VALUES(?,?,?,?,?,?,?,?,'confirmed',?,'Admin Fleet Calendar',CURRENT_TIMESTAMP)").bind(id,name,phone,p.date,p.time,p.hours,p.guests,vessel.databaseName,p.totalAed));
  try{await db.batch(statements);}catch(e){const replay=await db.prepare('SELECT * FROM fleet_commands WHERE request_key=?').bind(key).first<{fingerprint:string;booking_id:string}>();if(replay&&replay.fingerprint===hash)return{bookingId:replay.booking_id,replayed:true};throw fleetFailure(e);}
  return {bookingId:id,replayed:false};
}
export async function changeReservation(db:FleetDb,p:{id:string;revision:number;action:'cancel'|'reschedule';date?:string;time?:string;hours?:number}){
  await assertEnabled(db);if(!Number.isInteger(p.revision)||p.revision<1)throw new FleetError('INVALID_REVISION',400);
  const row=await db.prepare('SELECT * FROM fleet_reservations WHERE id=?').bind(p.id).first<Reservation>();if(!row)throw new FleetError('NOT_FOUND',404);
  if(p.action==='cancel'&&row.state==='cancelled')return{changed:false,alreadyCancelled:true};
  const span=p.action==='reschedule'?interval(p.date??'',p.time??'',p.hours??0):null;
  if(row.kind==='hold'&&span&&span.startAt<=Date.now()/1000)throw new FleetError('PAST_HOLD',400);
  const condition=" AND EXISTS(SELECT 1 FROM fleet_reservations WHERE id=? AND revision=? AND state='active' AND (kind='confirmed' OR expires_at>unixepoch()))";
  let mutation;
  if(row.kind==='hold')mutation=p.action==='cancel'?db.prepare("UPDATE fleet_reservations SET state='cancelled',revision=revision+1 WHERE id=?"+condition).bind(p.id,p.id,p.revision):db.prepare('UPDATE fleet_reservations SET start_at=?,end_at=?,revision=revision+1 WHERE id=?'+condition).bind(span!.startAt,span!.endAt,p.id,p.id,p.revision);
  else mutation=p.action==='cancel'?db.prepare("UPDATE bookings SET status='cancelled',sheet_sync='queued',updated_at=CURRENT_TIMESTAMP WHERE booking_id=?"+condition).bind(row.booking_id,p.id,p.revision):db.prepare("UPDATE bookings SET charter_date=?,start_time=?,duration_hours=?,sheet_sync='queued',updated_at=CURRENT_TIMESTAMP WHERE booking_id=?"+condition).bind(p.date!,p.time!,p.hours!,row.booking_id,p.id,p.revision);
  // D1 includes trigger writes in meta.changes; zero alone means the CAS did not match.
  try{const result=await mutation.run();if(result.meta.changes===0)throw new FleetError('FLEET_STALE_REVISION');}catch(e){throw fleetFailure(e);}
  return{changed:true};
}
