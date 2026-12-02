// Shared head bootstrap: public pages only, without query strings or fragments.
export const googleAnalyticsBootstrap = `(function () {
  if (/^\\/(admin|api)(\\/|$)/.test(location.pathname) || window.__seaDreamsAnalytics) return;
  window.__seaDreamsAnalytics = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  var referrer = '';
  try { var ref = new URL(document.referrer); referrer = ref.origin + ref.pathname; } catch (_) {}
  var config = {
    page_location: location.origin + location.pathname,
    page_referrer: referrer
  };
  // Recognize only the reviewed GBP tuple. Never forward arbitrary URL values,
  // search terms, customer identifiers or WhatsApp message text to Analytics.
  try {
    var params = new URL(location.href).searchParams;
    if (params.getAll('utm_source').length === 1 && params.get('utm_source') === 'google' &&
        params.getAll('utm_medium').length === 1 && params.get('utm_medium') === 'organic' &&
        params.getAll('utm_campaign').length === 1 && params.get('utm_campaign') === 'gbp') {
      config.campaign_source = 'google';
      config.campaign_medium = 'organic';
      config.campaign_name = 'gbp';
    }
  } catch (_) {}
  window.gtag('config', 'G-F1HTZ66HWD', config);
  function track(name, extra) {
    if (/^\\/(admin|api)(\\/|$)/.test(location.pathname)) return;
    var page = location.pathname;
    var routes = ['/', '/fleet', '/fleet/60-ft-yacht', '/fleet/38-ft-boat', '/fishing-trips-dubai', '/blog/private-yacht-rental-dubai-sea-dreams'];
    if (routes.indexOf(page) < 0) return;
    window.gtag('event', name, Object.assign({ page_location: location.origin + page, page_path: page, transport_type: 'beacon' }, extra || {}));
  }
  var started = new WeakSet();
  var saved = new Set();
  document.addEventListener('focusin', function (event) {
    var form = event.target.closest && event.target.closest('form.bookingForm');
    if (!form || started.has(form)) return;
    started.add(form);
    track('sd_form_start');
  });
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    try {
      var url = new URL(link.href, location.origin);
      if (url.hostname === 'wa.me' || url.hostname === 'api.whatsapp.com') track('sd_whatsapp_click');
      else if (url.protocol === 'tel:') track('sd_phone_click');
      else if (url.hostname === 'maps.google.com' || url.hostname === 'maps.app.goo.gl' || (url.hostname === 'www.google.com' && url.pathname.indexOf('/maps') === 0)) track('sd_directions_click');
    } catch (_) {}
  });
  document.addEventListener('sea-dreams:enquiry-saved', function (event) {
    var info = event.detail || {};
    if (info.saved !== true || typeof info.bookingId !== 'string' || !info.bookingId || saved.has(info.bookingId)) return;
    if (['sea-dreams-60', 'sea-dreams-38'].indexOf(info.yachtId) < 0) return;
    saved.add(info.bookingId);
    track('sd_enquiry_saved', {
      yacht: info.yachtId,
      trip_type: info.tripType === 'fishing' ? 'fishing' : 'cruise',
      event_callback: typeof info.done === 'function' ? info.done : function () {},
      event_timeout: 350
    });
    // The saved-enquiry handoff opens WhatsApp programmatically, not via a link.
    track('sd_whatsapp_click', { handoff: 'saved_enquiry' });
  });
  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-F1HTZ66HWD';
  document.head.appendChild(script);
})();`;
