// DPDP C6 (Gift360 DPDP consent developer spec, section 2): analytics and
// advertising SDKs (GA4, Microsoft Clarity) load only after the user grants
// C6. Before a choice, or after a withdrawal, nothing is requested — QA test 4:
// declining C6 means no analytics/advertising call is made.
(function () {
  var consent = null;
  try {
    consent = JSON.parse(localStorage.getItem("g360.consent.C6") || "null");
  } catch (e) {
    consent = null;
  }
  var granted = !!(consent && consent.action === "GRANTED");
  var loaded = false;

  function enable() {
    if (loaded) return;
    loaded = true;

    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = gtag;
    gtag("js", new Date());
    gtag("config", "G-5R8D8NMYCQ", { send_page_view: false });

    var gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=G-5R8D8NMYCQ";
    document.head.appendChild(gaScript);

    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () {
        (c[a].q = c[a].q || []).push(arguments);
      };
      t = l.createElement(r);
      t.async = 1;
      t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", "zj4bevjsp2");
  }

  // Called by the cookie banner the moment C6 is granted.
  window.g360EnableTracking = enable;

  if (granted) enable();
})();
