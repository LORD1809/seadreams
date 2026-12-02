import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=fs.readFileSync(new URL('../app/google-analytics.ts',import.meta.url),'utf8');
const script=vm.runInNewContext(source.slice(source.indexOf('= `')+2).replace(/;\s*$/,''));
function setup(path='/',query='') {
 const handlers={},scripts=[];
 const context={window:{},location:{pathname:path,origin:'https://seadreamsyachtsrental.com',href:'https://seadreamsyachtsrental.com'+path+query},URL,document:{referrer:'https://example.org/?private=secret',addEventListener:(name,fn)=>handlers[name]=fn,createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}}};
 vm.runInNewContext(script,context);vm.runInNewContext(script,context);
 return {context,handlers,scripts,events:()=>Array.from(context.window.dataLayer||[]).filter(x=>x[0]==='event')};
}
test('tag initializes once and never initializes on private routes',()=>{
 assert.equal(setup().scripts.length,1);
 for(const p of ['/admin','/admin/fleet','/api/bookings']) assert.equal(setup(p).scripts.length,0);
});
test('contact clicks contain no destination phone, query or message',()=>{
 const s=setup();
 for(const href of ['https://wa.me/971558441809?text=private-secret','tel:+971558441809','https://www.google.com/maps/search/?api=1&query=Dubai'])s.handlers.click({target:{closest:()=>({href})}});
 assert.deepEqual(s.events().map(x=>x[1]),['sd_whatsapp_click','sd_phone_click','sd_directions_click']);
 assert.doesNotMatch(JSON.stringify(s.events()),/private-secret|971558441809|api=1/);
 s.context.location.pathname='/admin/fleet';s.handlers.click({target:{closest:()=>({href:'tel:+971558441809'})}});
 assert.equal(s.events().length,3);
});
test('saved enquiry requires verified success, deduplicates and strips customer data',()=>{
 const s=setup();const emit=detail=>s.handlers['sea-dreams:enquiry-saved']({detail});
 emit({saved:false,bookingId:'ref-1',yachtId:'sea-dreams-60'});
 emit({saved:true,yachtId:'sea-dreams-60'});
 assert.equal(s.events().length,0);
 const d={saved:true,bookingId:'ref-1',yachtId:'sea-dreams-60',tripType:'cruise',guestName:'PRIVATE-NAME',guestPhone:'PRIVATE-PHONE'};
 emit(d);emit(d);
 assert.equal(s.events().filter(x=>x[1]==='sd_enquiry_saved').length,1);
 assert.equal(s.events().filter(x=>x[1]==='sd_whatsapp_click').length,1);
 assert.doesNotMatch(JSON.stringify(s.events()),/ref-1|PRIVATE-NAME|PRIVATE-PHONE/);
});
test('form interaction counts once',()=>{
 const s=setup(),form={};const event={target:{closest:()=>form}};
 s.handlers.focusin(event);s.handlers.focusin(event);
 assert.equal(s.events().filter(x=>x[1]==='sd_form_start').length,1);
});
test('only the reviewed GBP campaign is passed to configuration without raw query values',()=>{
 const s=setup('/fleet','?utm_source=google&utm_medium=organic&utm_campaign=gbp&email=PRIVATE-EMAIL&text=PRIVATE-MESSAGE#PRIVATE-HASH');
 const configs=Array.from(s.context.window.dataLayer).filter(x=>x[0]==='config');
 assert.equal(configs.length,1);
 const c=configs[0][2];
 assert.equal(c.campaign_source,'google');assert.equal(c.campaign_medium,'organic');assert.equal(c.campaign_name,'gbp');
 assert.equal(c.page_location,'https://seadreamsyachtsrental.com/fleet');
 assert.doesNotMatch(JSON.stringify(s.context.window.dataLayer),/PRIVATE-|utm_|private=secret/);
 s.context.location.pathname='/fleet/38-ft-boat';
 s.handlers.focusin({target:{closest:()=>({})}});
 assert.equal(s.events()[0][2].page_path,'/fleet/38-ft-boat');
 assert.equal(Array.from(s.context.window.dataLayer).filter(x=>x[0]==='config').length,1);
});
test('unknown, partial and duplicate campaign values cannot be forwarded',()=>{
 for(const q of ['?utm_source=google','?utm_source=google&utm_medium=organic&utm_campaign=PRIVATE-NAME','?utm_source=PRIVATE-EMAIL&utm_medium=organic&utm_campaign=gbp','?utm_source=google&utm_source=other&utm_medium=organic&utm_campaign=gbp','?utm_source=google&utm_medium=organic&utm_campaign=gbp&utm_campaign=other']) {
  const s=setup('/',q),c=Array.from(s.context.window.dataLayer).find(x=>x[0]==='config')[2];
  assert.equal(c.campaign_name,undefined);assert.equal(c.campaign_source,undefined);
  assert.doesNotMatch(JSON.stringify(s.context.window.dataLayer),/PRIVATE-|utm_/);
 }
 assert.equal(setup('/admin','?utm_source=google&utm_medium=organic&utm_campaign=gbp').scripts.length,0);
});
test('official short Maps links are counted without recording the URL',()=>{
 const s=setup();s.handlers.click({target:{closest:()=>({href:'https://maps.app.goo.gl/3NpWveRNg5AkyYtT6?g_st=ic'})}});
 assert.equal(s.events()[0][1],'sd_directions_click');
 assert.doesNotMatch(JSON.stringify(s.events()),/3NpW|g_st/);
});
const helper=ts.transpileModule(fs.readFileSync(new URL('../app/lib/track-enquiry.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
for (const mode of ['callback','blocked','exception']) test(`handoff resolves safely: ${mode}`,async()=>{
 let timeout, cleared=false;
 const ctx={exports:{},Promise,CustomEvent:class {constructor(name,options){this.detail=options.detail;}},window:{setTimeout:fn=>{timeout=fn;return 1;},clearTimeout:()=>{cleared=true;}},document:{dispatchEvent:event=>{if(mode==='exception')throw Error('blocked');if(mode==='callback')event.detail.done();}}};
 vm.runInNewContext(helper,ctx);
 const pending=ctx.exports.trackSavedEnquiry({saved:true,bookingId:'local-ref',yachtId:'sea-dreams-38',tripType:'fishing'});
 if(mode==='blocked')timeout();
 await pending;
 if(mode!=='blocked')assert.ok(cleared);
});
test('failed or incomplete save does not dispatch analytics',async()=>{
 const ctx={exports:{},Promise,document:{dispatchEvent:()=>assert.fail('unexpected dispatch')}};
 vm.runInNewContext(helper,ctx);
 await ctx.exports.trackSavedEnquiry({saved:false});
 await ctx.exports.trackSavedEnquiry({saved:true});
});
