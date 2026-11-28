/* ============================================================
   EduCompass AI — i18n engine
   ------------------------------------------------------------
   HOW IT WORKS
   • Every visible English string in the templates is a KEY in
     window.EDU_TRANSLATIONS[<lang>] (see translations.js).
   • On load (and whenever the language changes) we walk the DOM,
     and swap any text / placeholder / aria-label / title whose
     English text matches a key. English is restored from a saved copy.
   • A MutationObserver translates text that JavaScript adds later
     (dashboard cards, roadmap titles, …).
   • AI-written content (careers, universities…) is NOT in the
     dictionary — the server asks Gemma to write it in the chosen
     language (see /recommendation?lang=xx in app.py).

   ADD A NEW LANGUAGE
   1. Add one entry to LANGS below (code, native name, dir, font).
   2. Add a block with the same code in translations.js.
   3. Add the language name to LANGUAGE_NAMES in app.py.
   ============================================================ */
(function () {
  'use strict';

  var LANGS = {
    en: { native: "English", en: "English", dir: 'ltr' },
    ur: { native: "اردو", en: "Urdu · Pakistan", dir: 'rtl' },
    hi: { native: "हिन्दी", en: "Hindi · India", dir: 'ltr' },
    bn: { native: "বাংলা", en: "Bengali · Bangladesh", dir: 'ltr' },
    ar: { native: "العربية", en: "Arabic · Saudi Arabia / UAE", dir: 'rtl' },
    fa: { native: "فارسی", en: "Persian · Iran", dir: 'rtl' },
    es: { native: "Español", en: "Spanish · Spain", dir: 'ltr' },
    fr: { native: "Français", en: "French · France", dir: 'ltr' },
    de: { native: "Deutsch", en: "German · Germany", dir: 'ltr' },
    it: { native: "Italiano", en: "Italian · Italy", dir: 'ltr' },
    pt: { native: "Português", en: "Portuguese · Portugal / Brazil", dir: 'ltr' },
    ru: { native: "Русский", en: "Russian · Russia", dir: 'ltr' },
    tr: { native: "Türkçe", en: "Turkish · Türkiye", dir: 'ltr' },
    zh: { native: "中文", en: "Chinese · China", dir: 'ltr' },
    ja: { native: "日本語", en: "Japanese · Japan", dir: 'ltr' },
    ko: { native: "한국어", en: "Korean · South Korea", dir: 'ltr' },
    id: { native: "Bahasa Indonesia", en: "Indonesian · Indonesia", dir: 'ltr' }
  };
  var STORE = 'edu_lang';
  var SKIP_TAGS = { SCRIPT:1, STYLE:1, TEXTAREA:1, NOSCRIPT:1, CODE:1 };
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

  var textOrig = new WeakMap();   // Text node  -> original English
  var attrOrig = new WeakMap();   // Element    -> { attr: original }
  var current = 'en';
  var observer = null;

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function dict() { return (window.EDU_TRANSLATIONS || {})[current] || {}; }

  function getLang() {
    try { var l = localStorage.getItem(STORE); if (l && LANGS[l]) return l; } catch (e) {}
    return 'en';
  }

  /* t('English text') -> translated text (or the English if missing). */
  function t(en) {
    if (current === 'en') return en;
    var v = dict()[norm(en)];
    return v || en;
  }

  function skipNode(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentNode) {
      if (SKIP_TAGS[n.tagName]) return true;
      if (n.hasAttribute && (n.hasAttribute('data-no-i18n') || n.classList.contains('chip') ||
          n.classList.contains('country-option') || n.classList.contains('country-dropdown-panel'))) return true;
    }
    return false;
  }

  function translateText(node) {
    var parent = node.parentNode;
    if (!parent || skipNode(parent)) return;
    var orig = textOrig.get(node);
    var raw = node.nodeValue;
    if (orig === undefined) {
      var k0 = norm(raw);
      if (!k0) return;
      orig = raw;
      textOrig.set(node, orig);
    } else if (norm(raw) !== norm(orig) && !isOurs(node, raw)) {
      // text was changed by app code after we saw it → treat as new original
      orig = raw; textOrig.set(node, orig);
    }
    var key = norm(orig);
    if (current === 'en') { if (node.nodeValue !== orig) node.nodeValue = orig; return; }
    var tr = dict()[key];
    if (tr) {
      var lead = orig.match(/^\s*/)[0], trail = orig.match(/\s*$/)[0];
      node.nodeValue = lead + tr + trail;
      ours.set(node, node.nodeValue);
    } else if (node.nodeValue !== orig) {
      node.nodeValue = orig;
    }
  }
  var ours = new WeakMap();
  function isOurs(node, raw) { return ours.get(node) === raw; }

  function translateAttrs(el) {
    if (skipNode(el)) return;
    var saved = attrOrig.get(el);
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      if (!saved) { saved = {}; attrOrig.set(el, saved); }
      if (!(a in saved)) saved[a] = el.getAttribute(a);
      var key = norm(saved[a]);
      if (!key) return;
      var tr = current === 'en' ? null : dict()[key];
      el.setAttribute(a, tr || saved[a]);
    });
    /* <option> without value: freeze the English text as its value so forms
       keep submitting English (e.g. "Bachelor's") whatever the display language. */
    if (el.tagName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.textContent.trim());
  }

  function walk(root) {
    if (root.nodeType === 3) { translateText(root); return; }
    if (root.nodeType !== 1 || skipNode(root)) return;
    if (root.tagName === 'OPTION') translateAttrs(root);
    translateAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) translateText(n);
      else if (n.nodeType === 1) translateAttrs(n);
    }
  }

  function applyAll() {
    if (observer) observer.disconnect();
    var html = document.documentElement;
    html.lang = current;
    html.dir = LANGS[current].dir;
    html.setAttribute('data-lang', current);
    walk(document.body);
    // <title>
    if (document.title) {
      if (!document.__titleOrig) document.__titleOrig = document.title;
      document.title = current === 'en' ? document.__titleOrig : (dict()[norm(document.__titleOrig)] || document.__titleOrig);
    }
    updateSwitchers();
    startObserver();
  }

  function startObserver() {
    if (!window.MutationObserver) return;
    observer = new MutationObserver(function (muts) {
      observer.disconnect();
      muts.forEach(function (m) {
        if (m.type === 'childList') m.addedNodes.forEach(function (n) { walk(n); });
        else if (m.type === 'characterData') translateText(m.target);
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* ---------- switcher UI ---------- */
  function updateSwitchers() {
    document.querySelectorAll('[data-lang-switch]').forEach(function (box) {
      var cur = box.querySelector('[data-lang-current]');
      if (cur) cur.textContent = LANGS[current].native + (current === 'en' ? '' : ' (' + LANGS[current].en.split(' · ')[0] + ')');
      var menu = box.querySelector('[data-lang-menu]');
      if (menu && !menu.children.length) {
        Object.keys(LANGS).forEach(function (code) {
          var li = document.createElement('li');
          li.setAttribute('role', 'option');
          li.innerHTML = '<button type="button" data-set-lang="' + code + '" class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm text-mint transition hover:bg-royal/25"></button>';
          menu.appendChild(li);
        });
      }
      if (menu) menu.querySelectorAll('[data-set-lang]').forEach(function (b) {
        var c = b.getAttribute('data-set-lang');
        var active = c === current;
        b.textContent = '';
        var name = document.createElement('span'); name.textContent = LANGS[c].native; var sub = document.createElement('small'); sub.textContent = LANGS[c].en; sub.style.cssText='opacity:.65;font-size:11px;margin-inline-start:8px;font-family:Inter,sans-serif'; name.appendChild(sub);
        name.style.fontFamily = (c==='ar'||c==='fa') ? "'Noto Sans Arabic',sans-serif" : c==='zh' ? "'Noto Sans SC',sans-serif" : c==='ja' ? "'Noto Sans JP',sans-serif" : c==='ko' ? "'Noto Sans KR',sans-serif" : c === 'ur' ? "'Noto Nastaliq Urdu',serif" : c === 'hi' ? "'Noto Sans Devanagari',sans-serif" : c === 'bn' ? "'Noto Sans Bengali',sans-serif" : 'inherit';
        b.appendChild(name);
        if (active) { var ck = document.createElement('span'); ck.textContent = '✓'; ck.className = 'text-lime'; b.appendChild(ck); }
        b.classList.toggle('bg-royal/20', active);
      });
    });
  }

  function closeMenus() {
    document.querySelectorAll('[data-lang-menu]').forEach(function (m) { m.hidden = true; });
    document.querySelectorAll('[data-lang-trigger]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }

  document.addEventListener('click', function (e) {
    var trig = e.target.closest('[data-lang-trigger]');
    if (trig) {
      var menu = trig.parentNode.querySelector('[data-lang-menu]');
      var open = menu.hidden;
      closeMenus();
      menu.hidden = !open;
      trig.setAttribute('aria-expanded', String(open));
      return;
    }
    var pick = e.target.closest('[data-set-lang]');
    if (pick) { setLang(pick.getAttribute('data-set-lang')); closeMenus(); return; }
    closeMenus();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(); });

  function setLang(code) {
    if (!LANGS[code] || code === current) return;
    current = code;
    try { localStorage.setItem(STORE, code); } catch (e) {}
    document.cookie = STORE + '=' + code + ';path=/;max-age=31536000;SameSite=Lax';
    applyAll();
    // pages whose content comes from the AI re-fetch it in the new language
    if (document.body.hasAttribute('data-reload-on-lang')) window.location.reload();
    document.dispatchEvent(new CustomEvent('edu:langchange', { detail: { lang: code } }));
  }

  /* public API */
  window.EduI18n = { t: t, setLang: setLang, getLang: function () { return current; }, LANGS: LANGS };

  function init() {
    current = getLang();
    document.cookie = STORE + '=' + current + ';path=/;max-age=31536000;SameSite=Lax';
    applyAll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
