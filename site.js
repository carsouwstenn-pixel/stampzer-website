// ===== Stampzer · op elke pagina (ook de homepage): mobiel menu + cookietoestemming =====
// Leest config.js (window.STAMPZER_CONFIG), dat eerder laadt.
// Menu en footer zelf komen uit tools/chrome.mjs.

// ---- Mobiel menu ----
(function () {
  var nav = document.getElementById('nav');
  var knop = nav && nav.querySelector('.nav__burger');
  if (!knop) return;

  function zet(open) {
    nav.classList.toggle('open', open);
    knop.setAttribute('aria-expanded', open ? 'true' : 'false');
    knop.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
  }

  knop.addEventListener('click', function () { zet(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('.nav__links a')) zet(false); });
  document.addEventListener('click', function (e) {
    if (nav.classList.contains('open') && !nav.contains(e.target)) zet(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { zet(false); knop.focus(); }
  });
  // Terug naar breed scherm: menu dicht, zodat het niet open blijft staan.
  var breed = window.matchMedia('(min-width: 921px)');
  var opBreed = function () { if (breed.matches) zet(false); };
  if (breed.addEventListener) breed.addEventListener('change', opBreed);
  else if (breed.addListener) breed.addListener(opBreed);
})();

// ---- Cookietoestemming + Microsoft Clarity ----
// AVG: analytische cookies (Clarity) laden pas NA expliciete toestemming.
(function () {
  var KEY = 'stampzer_consent';

  function loadClarity() {
    var id = window.STAMPZER_CONFIG && window.STAMPZER_CONFIG.clarityProjectId;
    if (!id || window.clarity) return;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", id);
  }

  function getConsent() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function showBanner() {
    if (document.querySelector('.cookie')) return;
    var bar = document.createElement('div');
    bar.className = 'cookie';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Cookievoorkeuren');
    bar.innerHTML =
      '<div class="cookie__inner">' +
        '<div class="cookie__text">' +
          '<strong>Cookies</strong>' +
          '<p>We gebruiken alleen analytische cookies (Microsoft Clarity) om de site te verbeteren. Die plaatsen we pas als je daar toestemming voor geeft. Meer weten? Lees ons <a href="/privacy/">privacybeleid</a>.</p>' +
        '</div>' +
        '<div class="cookie__actions">' +
          '<button type="button" class="cookie__btn cookie__btn--deny" data-cookie="deny">Weigeren</button>' +
          '<button type="button" class="cookie__btn cookie__btn--accept" data-cookie="accept">Accepteren</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bar);
    requestAnimationFrame(function () { bar.classList.add('is-in'); });
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cookie]');
      if (!btn) return;
      var accept = btn.getAttribute('data-cookie') === 'accept';
      setConsent(accept ? 'granted' : 'denied');
      if (accept) loadClarity();
      bar.classList.remove('is-in');
      setTimeout(function () { bar.remove(); }, 450);
    });
  }

  // "Cookie-instellingen" in de footer (data-cookie-settings) opent de keuze opnieuw: intrekken kan altijd.
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-cookie-settings]');
    if (!t) return;
    e.preventDefault();
    try { localStorage.removeItem(KEY); } catch (err) {}
    showBanner();
  });

  var consent = getConsent();
  if (consent === 'granted') loadClarity();
  else if (consent !== 'denied') showBanner();
})();

// ---- Zwevende WhatsApp-knop: laagdrempelig, persoonlijk contact op elke pagina ----
(function () {
  if (document.querySelector('.wa-float')) return;
  var st = document.createElement('style');
  st.textContent =
    '.wa-float{position:fixed;right:18px;bottom:18px;z-index:95;display:inline-flex;align-items:center;gap:9px;' +
    'background:#25d366;color:#fff;border-radius:999px;padding:12px 18px 12px 15px;text-decoration:none;' +
    'font-family:"Inter",system-ui,-apple-system,sans-serif;font-weight:600;font-size:.95rem;line-height:1;' +
    'box-shadow:0 12px 28px -8px rgba(0,0,0,.38);transition:transform .15s ease,box-shadow .15s ease}' +
    '.wa-float:hover{transform:translateY(-2px);box-shadow:0 18px 34px -10px rgba(0,0,0,.45);color:#fff}' +
    '.wa-float:focus-visible{outline:3px solid rgba(37,211,102,.5);outline-offset:3px}' +
    '.wa-float svg{flex:0 0 auto;display:block}' +
    '@media(max-width:560px){.wa-float{padding:13px;right:14px;bottom:14px}.wa-float__label{display:none}}';
  document.head.appendChild(st);

  var tekst = encodeURIComponent("Hoi Stenn! Ik heb een vraag over Stampzer voor mijn zaak.");
  var a = document.createElement('a');
  a.className = 'wa-float';
  a.href = 'https://wa.me/31642984663?text=' + tekst;
  a.target = '_blank';
  a.rel = 'noopener';
  a.setAttribute('aria-label', 'Stuur Stenn een WhatsApp-bericht');
  a.innerHTML =
    '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">' +
    '<path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.517 5.26l-.999 3.648 3.971-1.607zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.496.099-.198.05-.372-.025-.521-.074-.149-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>' +
    '<span class="wa-float__label">App ons</span>';
  document.body.appendChild(a);
})();
