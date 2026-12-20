/* Site behaviour. Every page is complete without JavaScript, in the colour
   scheme of the system; this script adds the light/dark button and the
   filters of the publication list. A remembered colour scheme is applied
   before the first paint by the short script in <head>; here it is only
   changed and remembered. */

/* ---- Light and dark -------------------------------------------------------- */
(function () {
  'use strict';

  var root = document.documentElement;
  var button = document.getElementById('theme-toggle');
  if (!button) { return; }

  function dark() {
    var chosen = root.getAttribute('data-theme');
    if (chosen === 'dark' || chosen === 'light') { return chosen === 'dark'; }
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  button.hidden = false;
  button.addEventListener('click', function () {
    var next = dark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { window.localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
  });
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

  function plural(n) { return n + (n === 1 ? ' paper' : ' papers'); }

  function apply() {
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
      if (count) { count.textContent = plural(n); }
    });

    themeButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme') === state.theme));
    });
    leadButton.setAttribute('aria-pressed', String(state.lead));
    counter.textContent = (state.theme === 'all' && !state.lead)
      ? '' : 'Showing ' + shown + ' of ' + pubs.length;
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
