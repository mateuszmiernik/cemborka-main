/*
 * Zgody na pliki cookies + Meta Pixel (CEMBORKA)
 * ------------------------------------------------------------
 * JEDYNE MIEJSCE DO EDYCJI: META_PIXEL_ID poniżej.
 * Pixel ładuje się WYŁĄCZNIE po wyrażeniu zgody marketingowej
 * w banerze cookies — nigdy przed kliknięciem „Akceptuję”.
 * Bez zgody do przeglądarki nie trafia ani fbevents.js, ani _fbp/_fbc.
 *
 * API dla przyszłych zdarzeń (np. ViewContent na stronie produktu):
 *   window.CemborkaConsent.track('ViewContent', { content_ids: ['...'] });
 * Zdarzenie zostanie wysłane tylko, gdy użytkownik wyraził zgodę
 * marketingową i Pixel jest załadowany. W przeciwnym razie jest odrzucane.
 */
(function () {
  'use strict';

  // === META PIXEL: wklej tutaj numeryczne ID z Menedżera zdarzeń Meta ===
  // Np. META_PIXEL_ID = '123456789012345';
  // Dopóki pole jest puste, baner zgód działa normalnie, a Pixel stoi w miejscu.
  var META_PIXEL_ID = '';

  var CONSENT_COOKIE_NAME = 'cemborka_consent';
  // Zwiększ wersję, gdy istotnie zmienisz Politykę prywatności (sekcja 6),
  // a użytkownicy zostaną poproszeni o zgodę od nowa.
  var CONSENT_VERSION = 1;
  var CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 12 miesięcy
  var PIXEL_COOKIE_NAMES = ['_fbp', '_fbc'];

  var pixelLoaded = false;

  function isValidPixelId(id) {
    return typeof id === 'string' && /^\d{5,}$/.test(id.trim());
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
        typeof parsed.ts !== 'number'
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function writeStoredConsent(marketing) {
    var value = encodeURIComponent(
      JSON.stringify({
        v: CONSENT_VERSION,
        necessary: true,
        marketing: marketing === true,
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

  function deleteMetaCookies() {
    var host = window.location.hostname;
    PIXEL_COOKIE_NAMES.forEach(function (name) {
      deleteCookie(name);
      if (host) {
        deleteCookie(name, host);
        deleteCookie(name, '.' + host);
      }
    });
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

    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    var firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      (document.head || document.documentElement).appendChild(script);
    }

    window.fbq('init', META_PIXEL_ID.trim());
    window.fbq('track', 'PageView');
    pixelLoaded = true;
    return true;
  }

  function getConsent() {
    return readStoredConsent();
  }

  function hasMarketingConsent() {
    var consent = readStoredConsent();
    return !!consent && consent.marketing === true;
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
      // Brak wcześniejszej zgody = Marketing domyślnie wyłączony (brak pre-ticku).
      marketingToggle.checked = !!consent && consent.marketing === true;
    }
    if (settingsPanel) settingsPanel.hidden = false;
    if (settingsToggle) settingsToggle.setAttribute('aria-expanded', 'true');
    showBanner();
    if (marketingToggle) {
      marketingToggle.focus({ preventScroll: true });
    }
  }

  function saveChoice(marketing) {
    var wasPixelLoaded = pixelLoaded;
    var granted = marketing === true;

    writeStoredConsent(granted);
    hideBanner();

    if (granted) {
      loadMetaPixel();
    } else {
      revokeMetaPixel();
      if (wasPixelLoaded) {
        // fbevents.js raz załadowany w tej sesji da się usunąć tylko
        // przez przeładowanie strony — po wycofaniu zgody Pixel wraca
        // do trybu „wyłączony” i nie ładuje się ponownie.
        window.location.reload();
      }
    }
  }

  function init() {
    banner = document.getElementById('cookieBanner');
    settingsPanel = document.getElementById('cookieSettings');
    settingsToggle = document.getElementById('cookieSettingsToggle');
    marketingToggle = document.getElementById('cookieMarketingToggle');
    if (!banner) return;

    var acceptButton = document.getElementById('cookieAcceptButton');
    var rejectButton = document.getElementById('cookieRejectButton');
    var settingsSaveButton = document.getElementById('cookieSettingsSaveButton');

    if (acceptButton) {
      acceptButton.addEventListener('click', function () {
        saveChoice(true);
      });
    }
    if (rejectButton) {
      rejectButton.addEventListener('click', function () {
        saveChoice(false);
      });
    }
    if (settingsSaveButton) {
      settingsSaveButton.addEventListener('click', function () {
        saveChoice(!!(marketingToggle && marketingToggle.checked));
      });
    }
    if (settingsToggle && settingsPanel) {
      settingsToggle.addEventListener('click', function () {
        var isOpen = !settingsPanel.hidden;
        settingsPanel.hidden = isOpen;
        settingsToggle.setAttribute('aria-expanded', String(!isOpen));
        if (!isOpen && marketingToggle) {
          marketingToggle.focus({ preventScroll: true });
        }
      });
    }

    var stored = readStoredConsent();
    if (stored) {
      if (stored.marketing) loadMetaPixel();
    } else {
      // Brak zapisanej zgody: pokaż baner, Pixel pozostaje wyłączony.
      showBanner();
    }
  }

  window.CemborkaConsent = {
    getConsent: getConsent,
    hasMarketingConsent: hasMarketingConsent,
    track: track,
    openSettings: openSettings,
    acceptAll: function () {
      saveChoice(true);
    },
    rejectAll: function () {
      saveChoice(false);
    },
    saveChoice: saveChoice,
    isPixelLoaded: function () {
      return pixelLoaded;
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
