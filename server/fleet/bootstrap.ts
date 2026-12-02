import {FleetError,BOATS,interval,exceptions,freeWindows,type FleetDb,type CalendarEvent} from './engine';
import {FLEET_TRIGGERS} from './triggers';
export async function snapshotHash(value:unknown){
  const stable=(v:unknown):string=>Array.isArray(v)?`[${v.map(stable).join(',')}]`:v&&typeof v==='object'?`{${Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>JSON.stringify(k)+':'+stable(x)).join(',')}}`:JSON.stringify(v);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(stable(value)));return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function initialiseFleet(db:FleetDb,expectedHash:string){
  const existing=await db.prepare('SELECT enforcement_enabled FROM fleet_settings WHERE id=1').first<{enforcement_enabled:number}>();
  if(existing?.enforcement_enabled===1)return{initialised:true,replayed:true};
  const records=(await db.prepare('SELECT * FROM bookings ORDER BY id').all<Record<string,string|number|null>>()).results;
  if(await snapshotHash(records)!==expectedHash)throw new FleetError('FLEET_SNAPSHOT_CHANGED');
  for(const r of records.filter(r=>r.status==='confirmed')){if(!BOATS.some(b=>b.databaseName===r.yacht))throw new FleetError('UNKNOWN_VESSEL');interval(String(r.charter_date),String(r.start_time),Number(r.duration_hours));}
  const statements=[db.prepare(`SELECT CASE WHEN (SELECT COUNT(*) FROM bookings)=? AND (SELECT COUNT(*) FROM fleet_reservations)=0 THEN 1 ELSE json('INVALID_FLEET_SNAPSHOT') END`).bind(records.length)];
  for(const record of records){const keys=Object.keys(record);if(keys.some(k=>!/^[_a-z]+$/.test(k)))throw new FleetError('INVALID_SCHEMA');statements.push(db.prepare(`SELECT CASE WHEN EXISTS(SELECT 1 FROM bookings WHERE ${keys.map(k=>`"${k}" IS ?`).join(' AND ')}) THEN 1 ELSE json('INVALID_FLEET_SNAPSHOT') END`).bind(...keys.map(k=>record[k])));}
  const existingTriggers=await db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name LIKE 'fleet_%'").all();
  if(existingTriggers.results.length)throw new FleetError('UNEXPECTED_FLEET_TRIGGERS');
  statements.push(...FLEET_TRIGGERS.map(sql=>db.prepare(sql)));
  statements.push(db.prepare('INSERT OR IGNORE INTO fleet_settings(id) VALUES(1)'));
  statements.push(db.prepare("INSERT INTO fleet_reservations(id,booking_id,yacht_id,start_at,end_at,kind,assignment_review) SELECT 'booking:'||booking_id,booking_id,CASE yacht WHEN 'Sea Dreams — 60 ft' THEN 'sea-dreams-60' WHEN 'Sea Dreams — 38 ft' THEN 'sea-dreams-38' END,unixepoch(charter_date||'T'||start_time||':00+04:00'),unixepoch(charter_date||'T'||start_time||':00+04:00')+CAST(duration_hours*3600 AS INTEGER),'confirmed',CASE booking_id WHEN 'SD-20261002-07AC7' THEN 1 ELSE 0 END FROM bookings WHERE status='confirmed'"));
  statements.push(db.prepare('UPDATE fleet_settings SET enforcement_enabled=1 WHERE id=1'));
  statements.push(db.prepare("INSERT INTO calendar_outbox(booking_id,operation,payload) SELECT booking_id,'upsert',json_object('bookingId',booking_id,'yachtId',yacht_id,'startAt',start_at,'endAt',end_at,'timezone','Asia/Dubai','revision',revision) FROM fleet_reservations WHERE kind='confirmed' AND assignment_review=0"));
  try{await db.batch(statements);}catch{throw new FleetError('FLEET_INITIALISATION_STOPPED');}
  return{initialised:true,replayed:false,sourceRecords:records.length,confirmed:records.filter(r=>r.status==='confirmed').length};
}
export async function readUninitialisedCalendar(db:FleetDb,start:number,end:number){
  if(end<=start||end-start>42*86400)throw new FleetError('INVALID_RANGE',400);
  const rows=(await db.prepare("SELECT booking_id,yacht,guest_name,charter_date,start_time,duration_hours FROM bookings WHERE status='confirmed' ORDER BY id").all<{booking_id:string;yacht:string;guest_name:string;charter_date:string;start_time:string;duration_hours:number}>()).results;
  const events:CalendarEvent[]=rows.flatMap(r=>{const yacht=BOATS.find(b=>b.databaseName===r.yacht);if(!yacht)throw new FleetError('UNKNOWN_VESSEL');const span=interval(r.charter_date,r.start_time,r.duration_hours);return span.startAt<end+900&&span.endAt>start-900?[{id:'booking:'+r.booking_id,bookingId:r.booking_id,yachtId:yacht.id,...span,kind:'confirmed',revision:0,expiresAt:null,label:r.guest_name,assignmentReview:r.booking_id==='SD-20261002-07AC7'}]:[];});
  const buffers={'sea-dreams-60':15,'sea-dreams-38':15} as const;
  return{initialisationRequired:true,timezone:'Asia/Dubai',startAt:start,endAt:end,buffers,boats:BOATS,events,exceptions:exceptions(events,buffers),available:BOATS.map(b=>({yachtId:b.id,windows:freeWindows(events,b.id,start,end,15)}))};
}
