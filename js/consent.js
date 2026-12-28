/*
 * Zgody na pliki cookies + Meta Pixel + Google Analytics 4 (CEMBORKA)
 * ------------------------------------------------------------
 * JEDYNE MIEJSCA DO EDYCJI: META_PIXEL_ID i GA_MEASUREMENT_ID poniżej.
 * Oba narzędzia ładują się WYŁĄCZNIE po wyrażeniu zgody w banerze cookies
 * (odpowiednio: marketingowej i analitycznej) — nigdy przed kliknięciem
 * „Akceptuję”. Bez zgody do przeglądarki nie trafiają ani fbevents.js/_fbp/_fbc,
 * ani gtag.js/_ga.
 *
 * API dla przyszłych zdarzeń:
 *   window.CemborkaConsent.track('ViewContent', { content_ids: ['...'] });       // Meta Pixel
 *   window.CemborkaConsent.trackAnalytics('view_item', { items: [...] });        // GA4
 * Zdarzenie zostanie wysłane tylko, gdy użytkownik wyraził odpowiednią zgodę
 * i dane narzędzie jest załadowane. W przeciwnym razie jest odrzucane.
 */
(function () {
  'use strict';

  // === META PIXEL: wklej tutaj numeryczne ID z Menedżera zdarzeń Meta ===
  // Np. META_PIXEL_ID = '123456789012345';
  // Dopóki pole jest puste, baner zgód działa normalnie, a Pixel stoi w miejscu.
  var META_PIXEL_ID = '';

  // === GOOGLE ANALYTICS 4: wklej tutaj Measurement ID (format G-XXXXXXXXXX) ===
  // Znajdziesz je w GA4: Admin → Strumienie danych → Strumień WWW → Identyfikator pomiaru.
  // Dopóki pole jest puste, baner zgód działa normalnie, a GA4 stoi w miejscu.
  var GA_MEASUREMENT_ID = '';

  var CONSENT_COOKIE_NAME = 'cemborka_consent';
  // Zwiększ wersję, gdy istotnie zmienisz Politykę prywatności (sekcja 6)
  // albo dodasz nową kategorię cookies, a użytkownicy zostaną poproszeni
  // o zgodę od nowa. (v2: dodana kategoria analityczna Google Analytics.)
  var CONSENT_VERSION = 2;
  var CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 12 miesięcy
  var PIXEL_COOKIE_NAMES = ['_fbp', '_fbc'];

  var pixelLoaded = false;
  var analyticsLoaded = false;

  function isValidPixelId(id) {
    return typeof id === 'string' && /^\d{5,}$/.test(id.trim());
  }

  function isValidGaMeasurementId(id) {
    return typeof id === 'string' && /^G-[A-Z0-9]+$/i.test(id.trim());
  }

  function insertExternalScript(src) {
    var script = document.createElement('script');
    script.async = true;
    script.src = src;
    var firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      (document.head || document.documentElement).appendChild(script);
    }
    return script;
  }

  function readCookie(name) {
    var prefix = name + '=';
    var parts = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (part.indexOf(prefix) === 0) {
        return part.slice(prefix.length);
      }
    }
    return null;
  }

  function getCookieNames() {
    if (!document.cookie) return [];
    return document.cookie
      .split(';')
      .map(function (part) {
        return part.trim().split('=')[0];
      })
      .filter(Boolean);
  }

  function readStoredConsent() {
    var raw = readCookie(CONSENT_COOKIE_NAME);
    if (!raw) return null;
    try {
      var parsed = JSON.parse(decodeURIComponent(raw));
      if (
        !parsed ||
        parsed.v !== CONSENT_VERSION ||
        parsed.necessary !== true ||
        typeof parsed.marketing !== 'boolean' ||
        typeof parsed.analytics !== 'boolean' ||
        typeof parsed.ts !== 'number'
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function writeStoredConsent(choices) {
    var value = encodeURIComponent(
      JSON.stringify({
        v: CONSENT_VERSION,
        necessary: true,
        marketing: choices.marketing === true,
        analytics: choices.analytics === true,
        ts: Date.now(),
      }),
    );
    var cookie =
      CONSENT_COOKIE_NAME +
      '=' +
      value +
      '; Path=/' +
      '; Max-Age=' +
      CONSENT_MAX_AGE_SECONDS +
      '; SameSite=Lax';
    if (window.location.protocol === 'https:') {
      cookie += '; Secure';
    }
    document.cookie = cookie;
  }

  function deleteCookie(name, domain) {
    var cookie =
      name +
      '=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
    if (domain) cookie += '; Domain=' + domain;
    document.cookie = cookie;
  }

  function deleteCookies(names) {
    var host = window.location.hostname;
    names.forEach(function (name) {
      deleteCookie(name);
      if (host) {
        deleteCookie(name, host);
        deleteCookie(name, '.' + host);
      }
    });
  }

  function deleteMetaCookies() {
    deleteCookies(PIXEL_COOKIE_NAMES);
  }

  function deleteGoogleAnalyticsCookies() {
    var names = getCookieNames().filter(function (name) {
      return (
        name === '_ga' ||
        name.indexOf('_ga_') === 0 ||
        name === '_gid' ||
        name.indexOf('_gat') === 0
      );
    });
    deleteCookies(names);
  }

  function loadMetaPixel() {
    if (pixelLoaded) return true;
    if (!isValidPixelId(META_PIXEL_ID)) {
      if (META_PIXEL_ID) {
        console.warn(
          '[CEMBORKA] META_PIXEL_ID w js/consent.js wygląda na nieprawidłowe ID Pixela.',
        );
      }
      return false;
    }

    /* Standardowy kod instalacyjny Meta Pixela (fbevents.js) */
    var n = (window.fbq = function () {
      n.callMethod
        ? n.callMethod.apply(n, arguments)
        : n.queue.push(arguments);
    });
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];

    insertExternalScript('https://connect.facebook.net/en_US/fbevents.js');

    window.fbq('init', META_PIXEL_ID.trim());
    window.fbq('track', 'PageView');
    pixelLoaded = true;
    return true;
  }

  function loadGoogleAnalytics() {
    if (analyticsLoaded) return true;
    if (!isValidGaMeasurementId(GA_MEASUREMENT_ID)) {
      if (GA_MEASUREMENT_ID) {
        console.warn(
          '[CEMBORKA] GA_MEASUREMENT_ID w js/consent.js wygląda na nieprawidłowe Measurement ID GA4 (oczekiwane np. G-XXXXXXXXXX).',
        );
      }
      return false;
    }

    /* Standardowa instalacja gtag.js dla GA4 — ładowana tylko po zgodzie analitycznej */
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };

    insertExternalScript(
      'https://www.googletagmanager.com/gtag/js?id=' +
        encodeURIComponent(GA_MEASUREMENT_ID.trim()),
    );

    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID.trim());
    analyticsLoaded = true;
    return true;
  }

  function getConsent() {
    return readStoredConsent();
  }

  function hasMarketingConsent() {
    var consent = readStoredConsent();
    return !!consent && consent.marketing === true;
  }

  function hasAnalyticsConsent() {
    var consent = readStoredConsent();
    return !!consent && consent.analytics === true;
  }

  function track(eventName, params) {
    if (
      !hasMarketingConsent() ||
      !pixelLoaded ||
      typeof window.fbq !== 'function'
    ) {
      return false;
    }
    try {
      window.fbq('track', eventName, params || {});
      return true;
    } catch {
      return false;
    }
  }

  function trackAnalytics(eventName, params) {
    if (
      !hasAnalyticsConsent() ||
      !analyticsLoaded ||
      typeof window.gtag !== 'function'
    ) {
      return false;
    }
    try {
      window.gtag('event', eventName, params || {});
      return true;
    } catch {
      return false;
    }
  }

  function revokeMetaPixel() {
    if (typeof window.fbq === 'function') {
      try {
        window.fbq('consent', 'revoke');
      } catch {
        /* Pixel już mógł zostać wyładowany — ignorujemy. */
      }
    }
    deleteMetaCookies();
  }

  /* --- Baner zgód --- */

  var banner = null;
  var settingsPanel = null;
  var settingsToggle = null;
  var marketingToggle = null;
  var analyticsToggle = null;

  function showBanner() {
    if (banner) banner.hidden = false;
  }

  function hideBanner() {
    if (banner) banner.hidden = true;
  }

  function openSettings() {
    if (!banner) return;
    var consent = readStoredConsent();
    if (marketingToggle) {
      // Brak wcześniejszej zgody = kategorie domyślnie wyłączone (brak pre-ticku).
      marketingToggle.checked = !!consent && consent.marketing === true;
    }
    if (analyticsToggle) {
      analyticsToggle.checked = !!consent && consent.analytics === true;
    }
    if (settingsPanel) settingsPanel.hidden = false;
    if (settingsToggle) settingsToggle.setAttribute('aria-expanded', 'true');
    showBanner();
    if (analyticsToggle) {
      analyticsToggle.focus({ preventScroll: true });
    }
  }

  function normalizeChoices(input) {
    if (input === true) return { marketing: true, analytics: true };
    if (input === false) return { marketing: false, analytics: false };
    return {
      marketing: !!input && input.marketing === true,
      analytics: !!input && input.analytics === true,
    };
  }

  function saveChoice(input) {
    var choices = normalizeChoices(input);
    var wasPixelLoaded = pixelLoaded;
    var wasAnalyticsLoaded = analyticsLoaded;
    var needsReload = false;

    writeStoredConsent(choices);
    hideBanner();

    if (choices.marketing) {
      loadMetaPixel();
    } else {
      revokeMetaPixel();
      if (wasPixelLoaded) needsReload = true;
    }

    if (choices.analytics) {
      loadGoogleAnalytics();
    } else {
      deleteGoogleAnalyticsCookies();
      if (wasAnalyticsLoaded) needsReload = true;
    }

    if (needsReload) {
      // fbevents.js / gtag.js raz załadowane w tej sesji da się usunąć tylko
      // przez przeładowanie strony — po wycofaniu zgody narzędzia wracają
      // do trybu „wyłączone” i nie ładują się ponownie.
      window.location.reload();
    }
  }

  function init() {
    banner = document.getElementById('cookieBanner');
    settingsPanel = document.getElementById('cookieSettings');
    settingsToggle = document.getElementById('cookieSettingsToggle');
    marketingToggle = document.getElementById('cookieMarketingToggle');
    analyticsToggle = document.getElementById('cookieAnalyticsToggle');
    if (!banner) return;

    var acceptButton = document.getElementById('cookieAcceptButton');
    var rejectButton = document.getElementById('cookieRejectButton');
    var settingsSaveButton = document.getElementById('cookieSettingsSaveButton');

    if (acceptButton) {
      acceptButton.addEventListener('click', function () {
        saveChoice({ marketing: true, analytics: true });
      });
    }
    if (rejectButton) {
      rejectButton.addEventListener('click', function () {
        saveChoice({ marketing: false, analytics: false });
      });
    }
    if (settingsSaveButton) {
      settingsSaveButton.addEventListener('click', function () {
        saveChoice({
          marketing: !!(marketingToggle && marketingToggle.checked),
          analytics: !!(analyticsToggle && analyticsToggle.checked),
        });
      });
    }
    if (settingsToggle && settingsPanel) {
      settingsToggle.addEventListener('click', function () {
        var isOpen = !settingsPanel.hidden;
        settingsPanel.hidden = isOpen;
        settingsToggle.setAttribute('aria-expanded', String(!isOpen));
        if (!isOpen && analyticsToggle) {
          analyticsToggle.focus({ preventScroll: true });
        }
      });
    }

    var stored = readStoredConsent();
    if (stored) {
      if (stored.marketing) loadMetaPixel();
      if (stored.analytics) loadGoogleAnalytics();
    } else {
      // Brak zapisanej zgody: pokaż baner, narzędzia pozostają wyłączone.
      showBanner();
    }
  }

  window.CemborkaConsent = {
    getConsent: getConsent,
    hasMarketingConsent: hasMarketingConsent,
    hasAnalyticsConsent: hasAnalyticsConsent,
    track: track,
    trackAnalytics: trackAnalytics,
    openSettings: openSettings,
    acceptAll: function () {
      saveChoice({ marketing: true, analytics: true });
    },
    rejectAll: function () {
      saveChoice({ marketing: false, analytics: false });
    },
    saveChoice: saveChoice,
    isPixelLoaded: function () {
      return pixelLoaded;
    },
    isAnalyticsLoaded: function () {
      return analyticsLoaded;
    },
  };

  // Linki/przyciski „Ustawienia cookies” (menu hamburger + Polityka prywatności):
  // działają też dla elementów dodanych później przez js/script.js.
  document.addEventListener('click', function (event) {
    var trigger =
      event.target instanceof Element
        ? event.target.closest('[data-cookie-settings]')
        : null;
    if (!trigger) return;
    event.preventDefault();
    openSettings();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
