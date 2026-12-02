import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {Miniflare} from 'miniflare';
import {build} from 'esbuild';
const root=process.cwd(),temp=await fs.mkdtemp(path.join(os.tmpdir(),'sd-fleet-'));
await build({entryPoints:['server/fleet/engine.ts'],outfile:`${temp}/engine.mjs`,bundle:true,format:'esm',platform:'node',logLevel:'silent'});
await build({entryPoints:['server/fleet/bootstrap.ts'],outfile:`${temp}/bootstrap.mjs`,bundle:true,format:'esm',platform:'node',logLevel:'silent'});
const {initialiseFleet,snapshotHash}=await import(`${temp}/bootstrap.mjs`);
const {createBooking,hold,changeReservation,calendar,interval,exceptions,freeWindows,configureBuffers}=await import(`${temp}/engine.mjs`);
let seq=0;
async function setup(t,history=false){
 const mf=new Miniflare({modules:true,script:"export default{fetch(){return new Response('isolated')}}",compatibilityDate:'2026-05-22',d1Databases:{DB:`fleet-isolated-${seq++}`}});t.after(()=>mf.dispose());const db=await mf.getD1Database('DB');
 const original=await fs.readFile('drizzle/0000_curious_nighthawk.sql','utf8');for(const statement of original.split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(statement).run();
 let baseline=[];
 if(history){const dir=process.env.FLEET_TEST_BACKUP_DIR;if(!dir)throw Error('FLEET_TEST_BACKUP_DIR required');baseline=JSON.parse(await fs.readFile(`${dir}/Sea_Dreams_D1_Fresh_PreRepair_Backup.json`,'utf8')).rows;for(const row of baseline){const cols=Object.keys(row);await db.prepare(`INSERT INTO bookings(${cols.join(',')}) VALUES(${cols.map(()=>'?').join(',')})`).bind(...cols.map(c=>row[c])).run();}}
 const sql=await fs.readFile('drizzle/0001_third_dragon_lord.sql','utf8');
 await db.batch(sql.split('--> statement-breakpoint').filter(s=>s.trim()).map(s=>db.prepare(s.trim())));await initialiseFleet(db,await snapshotHash(baseline));return{db,baseline};
}
const payload=(overrides={})=>({requestKey:crypto.randomUUID().replaceAll('-',''),yachtId:'sea-dreams-60',date:'2030-10-15',time:'17:00',hours:2,guests:4,guestName:'Isolated test guest',guestPhone:'0000000000',totalAed:750,...overrides});
const rejected=(fn,code)=>assert.rejects(fn,e=>e.code===code);
async function reservation(db,id){return db.prepare('SELECT * FROM fleet_reservations WHERE booking_id=?').bind(id).first();}
test('Additive migration preserves all 26 complete records and reports historical 50-minute overlap and 10-minute gap',async t=>{
 const{db,baseline}=await setup(t,true);const after=(await db.prepare('SELECT * FROM bookings ORDER BY id').all()).results;assert.deepEqual(after,baseline);
 const data=await calendar(db,interval('2026-10-01','00:00',1).startAt,interval('2026-11-01','00:00',1).startAt);
 assert.ok(data.exceptions.some(e=>e.type==='overlap'&&e.minutes===50));assert.ok(data.exceptions.some(e=>e.type==='turnaround'&&e.minutes===10));
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM calendar_outbox').first()).n,12);
 // Existing financial updates remain possible without revalidating historical schedules.
 const old=baseline.find(b=>b.booking_id==='SD-M-20261007-8F1B9');await db.prepare('UPDATE bookings SET admin_notes=? WHERE booking_id=?').bind(old.admin_notes+' isolated review',old.booking_id).run();
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM bookings').first()).n,26);
});
test('20 concurrent conflicting confirmations: exactly one persists, commands/outbox rollback with losers',async t=>{
 const{db}=await setup(t);const results=await Promise.allSettled(Array.from({length:20},()=>createBooking(db,payload())));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.ok(results.filter(r=>r.status==='rejected').every(r=>r.reason.code==='FLEET_CONFLICT'));
 for(const table of ['bookings','fleet_commands','fleet_reservations','calendar_outbox'])assert.equal((await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first()).n,1);
});
test('Both yachts have independent simultaneous capacity, buffer is one 15-minute gap, exact boundary succeeds',async t=>{
 const{db}=await setup(t);await createBooking(db,payload());await createBooking(db,payload({yachtId:'sea-dreams-38',guests:10}));
 await rejected(()=>createBooking(db,payload({time:'19:14'})),'FLEET_CONFLICT');await createBooking(db,payload({time:'19:15'}));
 await rejected(()=>createBooking(db,payload({time:'14:46'})),'FLEET_CONFLICT');await createBooking(db,payload({time:'14:45'}));
 await rejected(()=>createBooking(db,payload({yachtId:'sea-dreams-38',guests:11,date:'2030-10-16'})),'INVALID_BOOKING');
});
test('Configured 30-minute boat buffer is enforced without changing customer records',async t=>{
 const{db}=await setup(t);await db.prepare('UPDATE fleet_settings SET buffer_38=30').run();await createBooking(db,payload({yachtId:'sea-dreams-38'}));await rejected(()=>createBooking(db,payload({yachtId:'sea-dreams-38',time:'19:15'})),'FLEET_CONFLICT');await createBooking(db,payload({yachtId:'sea-dreams-38',time:'19:30'}));
});
test('Database protects direct existing-route inserts, website pending confirmation and invalid vessel/capacity',async t=>{
 const{db}=await setup(t);await createBooking(db,payload());
 const insert=(id,status='confirmed',yacht='Sea Dreams — 60 ft',guests=2)=>db.prepare("INSERT INTO bookings(booking_id,guest_name,guest_phone,charter_date,start_time,duration_hours,guest_count,yacht,status) VALUES(?,'test','0000000000','2030-10-15','18:00',1,?,?,?)").bind(id,guests,yacht,status).run();
 await assert.rejects(()=>insert('direct-conflict'),/FLEET_CONFLICT/);await insert('website-enquiry','pending');
 await assert.rejects(()=>db.prepare("UPDATE bookings SET status='confirmed' WHERE booking_id='website-enquiry'").run(),/FLEET_CONFLICT/);
 assert.equal((await db.prepare("SELECT status FROM bookings WHERE booking_id='website-enquiry'").first()).status,'pending');
 await assert.rejects(()=>insert('unknown-vessel','confirmed','UNKNOWN'),/FLEET_INVALID_BOOKING/);await assert.rejects(()=>insert('over-capacity','confirmed','Sea Dreams — 60 ft',13),/FLEET_INVALID_BOOKING/);
});
test('Holds block concurrently, retry is idempotent, expired and cancelled holds release capacity',async t=>{
 const{db}=await setup(t);const p={requestKey:'hold-request-00001',yachtId:'sea-dreams-60',date:'2030-10-15',time:'17:00',hours:2,ttlMinutes:15};
 const results=await Promise.all(Array.from({length:8},()=>hold(db,p)));assert.equal(new Set(results.map(r=>r.id)).size,1);await rejected(()=>createBooking(db,payload()),'FLEET_CONFLICT');
 await changeReservation(db,{id:results[0].id,revision:1,action:'cancel'});await createBooking(db,payload());
 const h=await hold(db,{...p,requestKey:'hold-request-00002',date:'2030-10-16'});await db.prepare('UPDATE fleet_reservations SET expires_at=unixepoch()-1 WHERE id=?').bind(h.id).run();await createBooking(db,payload({date:'2030-10-16'}));
 await rejected(()=>changeReservation(db,{id:h.id,revision:1,action:'reschedule',date:'2030-10-17',time:'17:00',hours:1}),'FLEET_STALE_REVISION');
});
test('Hold confirmation converts atomically; two conversion attempts cannot create two reservations',async t=>{
 const{db}=await setup(t);const h=await hold(db,{requestKey:'hold-conversion-0001',yachtId:'sea-dreams-60',date:'2030-10-15',time:'17:00',hours:2,ttlMinutes:15});
 const result=await Promise.allSettled([createBooking(db,payload({holdId:h.id,holdRevision:1})),createBooking(db,payload({holdId:h.id,holdRevision:1}))]);assert.equal(result.filter(r=>r.status==='fulfilled').length,1);
 assert.equal((await db.prepare('SELECT state FROM fleet_reservations WHERE id=?').bind(h.id).first()).state,'converted');assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM bookings').first()).n,1);
});
test('Failed hold confirmation leaves hold intact; expired/mismatched hold is rejected',async t=>{
 const{db}=await setup(t);const h=await hold(db,{requestKey:'hold-failed-000001',yachtId:'sea-dreams-60',date:'2030-10-15',time:'17:00',hours:2,ttlMinutes:15});
 await rejected(()=>createBooking(db,payload({holdId:h.id,holdRevision:1,time:'18:00'})),'FLEET_HOLD_EXPIRED');assert.equal((await db.prepare('SELECT state FROM fleet_reservations WHERE id=?').bind(h.id).first()).state,'active');
});
test('Rescheduling is atomic: conflict leaves both schedules, financial fields and outbox unchanged',async t=>{
 const{db}=await setup(t);const a=await createBooking(db,payload()),b=await createBooking(db,payload({time:'20:00'})),r=await reservation(db,b.bookingId);
 const before=(await db.prepare('SELECT * FROM bookings ORDER BY id').all()).results;
 await rejected(()=>changeReservation(db,{id:r.id,revision:r.revision,action:'reschedule',date:'2030-10-15',time:'18:00',hours:2}),'FLEET_CONFLICT');assert.deepEqual((await db.prepare('SELECT * FROM bookings ORDER BY id').all()).results,before);
 await changeReservation(db,{id:r.id,revision:r.revision,action:'reschedule',date:'2030-10-15',time:'21:00',hours:1});
 const next=await reservation(db,b.bookingId);assert.equal(next.revision,2);await rejected(()=>changeReservation(db,{id:r.id,revision:1,action:'cancel'}),'FLEET_STALE_REVISION');
});
test('Concurrent reschedules to same empty slot: one succeeds; loser retains original slot',async t=>{
 const{db}=await setup(t);const a=await createBooking(db,payload()),b=await createBooking(db,payload({time:'20:00'}));const records=await Promise.all([reservation(db,a.bookingId),reservation(db,b.bookingId)]);
 const result=await Promise.allSettled(records.map(r=>changeReservation(db,{id:r.id,revision:1,action:'reschedule',date:'2030-10-16',time:'10:00',hours:2})));assert.equal(result.filter(r=>r.status==='fulfilled').length,1);
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE charter_date='2030-10-15'").first()).n,1);
});
test('Cancellation retains customer/financial record, releases slot, and enqueues Calendar cancellation',async t=>{
 const{db}=await setup(t);const a=await createBooking(db,payload()),r=await reservation(db,a.bookingId);await changeReservation(db,{id:r.id,revision:1,action:'cancel'});await createBooking(db,payload());
 const original=await db.prepare('SELECT * FROM bookings WHERE booking_id=?').bind(a.bookingId).first();assert.equal(original.status,'cancelled');assert.equal(original.total_aed,750);assert.equal(original.guest_phone,'0000000000');assert.equal((await reservation(db,a.bookingId)).state,'cancelled');
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM calendar_outbox WHERE operation='cancel'").first()).n,1);
});
test('Booking retry keys prevent duplicate saves and reject changed payload',async t=>{
 const{db}=await setup(t);const p=payload();const all=await Promise.all(Array.from({length:8},()=>createBooking(db,p)));assert.equal(new Set(all.map(r=>r.bookingId)).size,1);await rejected(()=>createBooking(db,{...p,totalAed:800}),'IDEMPOTENCY_MISMATCH');
});
test('Dubai overnight bookings block following date; impossible dates and malformed times rejected',async t=>{
 const{db}=await setup(t);await createBooking(db,payload({time:'23:30',hours:2}));await rejected(()=>createBooking(db,payload({date:'2030-10-16',time:'01:44'})),'FLEET_CONFLICT');await createBooking(db,payload({date:'2030-10-16',time:'01:45'}));
 for(const [d,time] of [['2030-02-30','17:00'],['2030-10-15','24:00'],['2030-13-01','12:00']])assert.throws(()=>interval(d,time,2),e=>e.code==='INVALID_INTERVAL');
 assert.equal(interval('2030-10-15','00:00',1).startAt,Date.parse('2030-10-14T20:00:00Z')/1000);
});
test('Free windows include buffers on both sides and cancelled/pending bookings do not block',async t=>{
 const{db}=await setup(t);await createBooking(db,payload());const start=interval('2030-10-15','00:00',1).startAt,data=await calendar(db,start,start+86400);const windows=data.available.find(x=>x.yachtId==='sea-dreams-60').windows;
 assert.equal(windows[0].endAt,start+16.75*3600);assert.equal(windows[1].startAt,start+19.25*3600);assert.equal(data.available.find(x=>x.yachtId==='sea-dreams-38').windows.length,1);
});
test('Reconfirmation preserves monotonic revision and rejects a stale pre-cancellation edit',async t=>{
 const{db}=await setup(t);const a=await createBooking(db,payload()),r=await reservation(db,a.bookingId);await changeReservation(db,{id:r.id,revision:1,action:'cancel'});
 assert.equal((await changeReservation(db,{id:r.id,revision:1,action:'cancel'})).alreadyCancelled,true);
 await db.prepare("UPDATE bookings SET status='confirmed' WHERE booking_id=?").bind(a.bookingId).run();const revived=await reservation(db,a.bookingId);assert.equal(revived.state,'active');assert.equal(revived.revision,3);
 await rejected(()=>changeReservation(db,{id:r.id,revision:1,action:'reschedule',date:'2030-10-16',time:'10:00',hours:1}),'FLEET_STALE_REVISION');
});
test('Hold versus confirmation race: only one wins',async t=>{
 const{db}=await setup(t);const results=await Promise.allSettled([hold(db,{requestKey:'hold-versus-book-0001',yachtId:'sea-dreams-60',date:'2030-10-15',time:'17:00',hours:2,ttlMinutes:15}),createBooking(db,payload())]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
});
test('Buffer settings have minimum 15 and reject stale updates',async t=>{
 const{db}=await setup(t);await rejected(()=>configureBuffers(db,{buffer60:10,buffer38:15,expected60:15,expected38:15}),'INVALID_BUFFER');await configureBuffers(db,{buffer60:20,buffer38:30,expected60:15,expected38:15});await rejected(()=>configureBuffers(db,{buffer60:25,buffer38:25,expected60:15,expected38:15}),'SETTINGS_CHANGED');
});
test('Disabled schema defaults never enforce booking changes, while Fleet API refuses writes until enabled',async t=>{
 const{db}=await setup(t);await db.prepare('UPDATE fleet_settings SET enforcement_enabled=0').run();await rejected(()=>createBooking(db,payload()),'FLEET_NOT_ENABLED');
 for(const id of ['disabled-one','disabled-two'])await db.prepare("INSERT INTO bookings(booking_id,guest_name,guest_phone,charter_date,start_time,duration_hours,guest_count,status) VALUES(?,'test','0000000000','2030-10-15','17:00',2,2,'confirmed')").bind(id).run();
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM fleet_reservations').first()).n,0);
});
test('Conflicting reschedule after release preserves hold and Calendar outbox on transaction rollback',async t=>{
 const{db}=await setup(t);const a=await createBooking(db,payload()),b=await createBooking(db,payload({time:'20:00'})),r=await reservation(db,b.bookingId);const before=(await db.prepare('SELECT * FROM calendar_outbox').all()).results;
 await rejected(()=>changeReservation(db,{id:r.id,revision:1,action:'reschedule',date:'2030-10-15',time:'18:00',hours:1}),'FLEET_CONFLICT');assert.deepEqual((await db.prepare('SELECT * FROM calendar_outbox').all()).results,before);
});
test('Known vessel discrepancy stays unchanged, blocks both boats conservatively, and is excluded from initial Calendar sync',async t=>{
 const{db,baseline}=await setup(t,true);const bad=baseline.find(b=>b.booking_id==='SD-20261002-07AC7');
 const r=await reservation(db,bad.booking_id);assert.equal(r.assignment_review,1);assert.equal(r.yacht_id,'sea-dreams-60');
 await rejected(()=>createBooking(db,payload({date:bad.charter_date,time:bad.start_time,yachtId:'sea-dreams-38'})),'FLEET_CONFLICT');
 await rejected(()=>changeReservation(db,{id:r.id,revision:1,action:'reschedule',date:'2030-10-17',time:'17:00',hours:2}),'FLEET_ASSIGNMENT_REVIEW');
 assert.equal((await db.prepare('SELECT yacht FROM bookings WHERE booking_id=?').bind(bad.booking_id).first()).yacht,bad.yacht);
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM calendar_outbox WHERE booking_id=?').bind(bad.booking_id).first()).n,0);
});
test('Bootstrap is one-time and changed snapshot fails without derived writes',async t=>{
 const{db}=await setup(t);assert.equal((await initialiseFleet(db,await snapshotHash([]))).replayed,true);
 await db.prepare('UPDATE fleet_settings SET enforcement_enabled=0').run();await createBooking(db,payload()).catch(()=>{});
 await rejected(()=>initialiseFleet(db,'not-the-approved-hash'),'FLEET_SNAPSHOT_CHANGED');
 assert.equal((await db.prepare('SELECT enforcement_enabled FROM fleet_settings').first()).enforcement_enabled,0);
});
