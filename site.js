/* Site behaviour. Every page is complete without JavaScript (in English, in the
   colour scheme of the system); this script adds the language and light/dark
   buttons, and the filters of the publication list. The reader's language and
   colour scheme are applied before the first paint by the short script in
   <head>; here they are only changed and remembered. */

/* ---- Language and colour scheme ------------------------------------------ */
(function () {
  'use strict';

  var root = document.documentElement;
  var store = null;
  try { store = window.localStorage; } catch (e) { /* private mode */ }

  function save(key, value) {
    try { if (store) { store.setItem(key, value); } } catch (e) { /* full or blocked */ }
  }

  function language() { return root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en'; }

  function setLanguage(lang) {
    if (lang === 'zh') {
      root.setAttribute('data-lang', 'zh');
      root.lang = 'zh-Hans';
    } else {
      root.removeAttribute('data-lang');
      root.lang = 'en-GB';
    }
    var title = root.getAttribute('data-title-' + lang);
    if (title) { document.title = title; }
    save('lang', lang);

    /* A ?lang= in the address would undo the choice on the next load. */
    if (/[?&]lang=/.test(location.search) && window.history && history.replaceState) {
      var query = location.search.replace(/([?&])lang=[^&]*(&|$)/, '$1').replace(/[?&]$/, '');
      history.replaceState(null, '', location.pathname + query + location.hash);
    }

    var event;
    if (typeof window.CustomEvent === 'function') {
      event = new CustomEvent('languagechange-site', { detail: lang });
    } else {
      event = document.createEvent('CustomEvent');
      event.initCustomEvent('languagechange-site', false, false, lang);
    }
    document.dispatchEvent(event);
  }

  function dark() {
    var chosen = root.getAttribute('data-theme');
    if (chosen === 'dark' || chosen === 'light') { return chosen === 'dark'; }
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  var langButton = document.getElementById('lang-toggle');
  if (langButton) {
    langButton.hidden = false;
    langButton.addEventListener('click', function () {
      setLanguage(language() === 'zh' ? 'en' : 'zh');
    });
  }

  var themeButton = document.getElementById('theme-toggle');
  if (themeButton) {
    themeButton.hidden = false;
    themeButton.addEventListener('click', function () {
      var next = dark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      save('theme', next);
    });
  }

  window.siteLanguage = language;
}());

/* ---- Publication filters -------------------------------------------------- */
/* The list is complete without JavaScript; this part only reveals the filter
   bar and hides entries that do not match. */
(function () {
  'use strict';

  var bar = document.getElementById('pub-filter');
  if (!bar) { return; }

  var pubs = Array.prototype.slice.call(document.querySelectorAll('li.pub'));
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.year-block'));
  var themeButtons = Array.prototype.slice.call(bar.querySelectorAll('button[data-theme]'));
  var leadButton = bar.querySelector('button[data-lead]');
  var counter = document.getElementById('pub-count');
  var known = themeButtons.map(function (b) { return b.getAttribute('data-theme'); });
  var state = { theme: 'all', lead: false };

  var words = {
    en: {
      papers: function (n) { return n + (n === 1 ? ' paper' : ' papers'); },
      showing: function (n, all) { return 'Showing ' + n + ' of ' + all; }
    },
    zh: {
      papers: function (n) { return n + ' 篇'; },
      showing: function (n, all) { return '显示 ' + n + ' / ' + all + ' 篇'; }
    }
  };

  function apply() {
    var text = words[window.siteLanguage ? window.siteLanguage() : 'en'];
    var shown = 0;
    pubs.forEach(function (pub) {
      var role = pub.getAttribute('data-role');
      var ok = (state.theme === 'all' || pub.getAttribute('data-theme') === state.theme) &&
               (!state.lead || role === 'first' || role === 'last');
      pub.hidden = !ok;
      if (ok) { shown += 1; }
    });

    blocks.forEach(function (block) {
      var n = block.querySelectorAll('li.pub:not([hidden])').length;
      var link = document.querySelector('.year-nav a[href="#' + block.id + '"]');
      var count = block.querySelector('[data-count]');
      block.hidden = n === 0;
      if (link) { link.hidden = n === 0; }
      if (count) { count.textContent = text.papers(n); }
    });

    themeButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme') === state.theme));
    });
    leadButton.setAttribute('aria-pressed', String(state.lead));
    counter.textContent = (state.theme === 'all' && !state.lead)
      ? '' : text.showing(shown, pubs.length);
  }

  function remember() {
    if (!window.history || !history.replaceState) { return; }
    var query = [];
    if (state.theme !== 'all') { query.push('theme=' + state.theme); }
    if (state.lead) { query.push('lead=1'); }
    history.replaceState(null, '', location.pathname + (query.length ? '?' + query.join('&') : '') + location.hash);
  }

  themeButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      state.theme = b.getAttribute('data-theme');
      apply();
      remember();
    });
  });
  leadButton.addEventListener('click', function () {
    state.lead = !state.lead;
    apply();
    remember();
  });
  document.addEventListener('languagechange-site', apply);

  /* Links such as publications.html?theme=het arrive pre-filtered. */
  var theme = /[?&]theme=([a-z]+)/.exec(location.search);
  if (theme && known.indexOf(theme[1]) !== -1) { state.theme = theme[1]; }
  state.lead = /[?&]lead=1/.test(location.search);

  /* A deep link to one paper must stay visible whatever the filter says. */
  function reveal() {
    var target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (!target || !target.classList.contains('pub')) { return false; }
    state.theme = 'all';
    state.lead = false;
    return true;
  }
  window.addEventListener('hashchange', function () {
    if (reveal()) {
      apply();
      remember();
      document.getElementById(location.hash.slice(1)).scrollIntoView();
    }
  });

  reveal();
  bar.hidden = false;
  apply();
}());
