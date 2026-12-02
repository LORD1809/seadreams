import assert from "node:assert/strict";
import test from "node:test";
const { default: worker } = await import("../dist/server/index.js");
const env = { ASSETS: { fetch: async () => new Response("Not found", {status:404}) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
for (const path of ["/", "/fleet", "/fleet/60-ft-yacht", "/fleet/38-ft-boat", "/fishing-trips-dubai"]) {
  test(`public SEO renders ${path}`, async () => {
    const r=await worker.fetch(new Request(`https://seadreamsyachtsrental.com${path}`, {headers:{accept:"text/html"}}), env, ctx);
    assert.equal(r.status,200); const html=await r.text();
    assert.doesNotMatch(html, /name="codex-preview"/);
    assert.match(html, /rel="canonical"/);
    assert.ok(html.includes(`https://seadreamsyachtsrental.com${path}`));
    assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
    const scripts=[...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)];
    assert.ok(scripts.length>0); scripts.forEach(s=>JSON.parse(s[1]));
    if(path.includes("38-ft")||path.includes("fishing-trips")){assert.ok(html.includes("id=\"booking\""));assert.ok(html.includes("10 guests"));}
    if(path.includes("60-ft")){assert.ok(html.includes("id=\"booking\""));assert.ok(html.includes("12 guests"));}
    if(path !== "/") {
      assert.ok(html.includes("Dubai Harbour Yacht Club"));
      assert.ok(html.includes("BC14"));
      assert.ok(html.includes("google.com/maps/search"));
    }
    if(path === "/fleet/38-ft-boat") {
      assert.ok(html.includes("275"));
      assert.ok(html.includes("+ 5% VAT itemized at payment"));
      assert.ok(html.includes("1–5 hours"));
      assert.ok(html.includes("Fishing trips run 2–8 hours"));
    }
    if(path === "/fishing-trips-dubai") {
      assert.ok(html.includes("Fishing packages are quoted separately"));
      assert.ok(html.includes("Fishing trips · 2–8 hours"));
      assert.ok(html.includes("Request a fishing quote"));
    }
    if(path === "/fleet/60-ft-yacht") {
      assert.ok(html.includes("420"));
      assert.ok(html.includes("+ 5% VAT itemized at payment"));
    }
  });
}
test("sitemap includes new pages and excludes admin",async()=>{const r=await worker.fetch(new Request("https://seadreamsyachtsrental.com/sitemap.xml"),env,ctx);assert.equal(r.status,200);const xml=await r.text();assert.ok(xml.includes("/fishing-trips-dubai"));assert.ok(xml.includes("/fleet/38-ft-boat"));assert.ok(!xml.includes("/admin"));});
test('SEO release metadata, entity identity and planning links', async () => {
  const html = async path => (await worker.fetch(new Request(`https://seadreamsyachtsrental.com${path}`), env, ctx)).text();
  const home = await html('/');
  assert.ok(home.indexOf('id="guest-reviews-heading"') > home.indexOf('class="finalCta"'));
  assert.ok(home.indexOf('id="guest-reviews-heading"') < home.indexOf('class="siteFooter"'));
  assert.match(home, /Read reviews on Google/);
  assert.ok(home.includes('https://maps.google.com/maps?cid=3704898635208982449'));
  assert.doesNotMatch(home, /"aggregateRating"|"review"\s*:/);
  const business = [...home.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].flatMap(m => JSON.parse(m[1])['@graph'] || []).find(x => x['@type'] === 'LocalBusiness');
  assert.equal(business.address.streetAddress, 'Dubai Harbour Yacht Club, berth BC14');
  assert.equal(business.hasMap, 'https://maps.google.com/maps?cid=3704898635208982449');
  const fleet = await html('/fleet');
  assert.match(fleet, /<title>Compare Private Yachts &amp; Boats Dubai \| Sea Dreams<\/title>/);
  const blog = await html('/blog/private-yacht-rental-dubai-sea-dreams');
  assert.match(blog, /<title>Dubai Yacht &amp; Fishing Trip Guide \| Sea Dreams<\/title>/);
  for (const path of ['/fleet/60-ft-yacht','/fleet/38-ft-boat','/fishing-trips-dubai']) {
    assert.ok(blog.includes(`href="${path}"`));
    assert.ok((await html(path)).includes('href="/blog/private-yacht-rental-dubai-sea-dreams"'));
  }
  const xml = await html('/sitemap.xml');
  assert.ok(!xml.includes('2026-10-17'));
  assert.equal((xml.match(/<lastmod>/g)||[]).length, 6);
});
