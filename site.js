/* Site behaviour. Every page is complete without JavaScript, in the colour
   scheme of the system; this script adds the light/dark button and the
   filters of the publication list. A scheme chosen with the button lasts for
   the current visit only: the short script in <head> applies it before the
   first paint, and a new visit follows the system again. */

/* ---- Light and dark -------------------------------------------------------- */
(function () {
  'use strict';

  var root = document.documentElement;
  var button = document.getElementById('theme-toggle');
  if (!button) { return; }

  var query = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function system() { return query && query.matches ? 'dark' : 'light'; }

  function current() {
    var chosen = root.getAttribute('data-theme');
    return (chosen === 'dark' || chosen === 'light') ? chosen : system();
  }

  /* A choice that matches the system is no choice at all: the page goes back
     to following the system. Any other choice is kept for this visit. */
  function choose(scheme) {
    var follow = scheme === system();
    if (follow) { root.removeAttribute('data-theme'); } else { root.setAttribute('data-theme', scheme); }
    try {
      if (follow) { window.sessionStorage.removeItem('theme'); } else { window.sessionStorage.setItem('theme', scheme); }
    } catch (e) { /* storage blocked */ }
  }

  button.hidden = false;
  button.addEventListener('click', function () {
    choose(current() === 'dark' ? 'light' : 'dark');
  });

  /* When the system changes to the scheme that was chosen, follow it again. */
  if (query) {
    var onChange = function () {
      if (root.getAttribute('data-theme') === system()) { choose(system()); }
    };
    if (query.addEventListener) { query.addEventListener('change', onChange); } else if (query.addListener) { query.addListener(onChange); }
  }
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
  var counter = document.getElementById('pub-count');
  var known = themeButtons.map(function (b) { return b.getAttribute('data-theme'); });
  var state = { theme: 'all' };

  /* The Chinese pages (zh/) share this script and count in Chinese. */
  var zh = /^zh\b/i.test(document.documentElement.lang || '');

  function plural(n) { return zh ? n + ' 篇' : n + (n === 1 ? ' paper' : ' papers'); }

  function showing(shown, total) {
    return zh ? '显示 ' + shown + ' 篇，共 ' + total + ' 篇' : 'Showing ' + shown + ' of ' + total;
  }

  function apply() {
    var shown = 0;
    pubs.forEach(function (pub) {
      var themes = (pub.getAttribute('data-theme') || '').split(' ');
      var ok = state.theme === 'all' || themes.indexOf(state.theme) !== -1;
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
    counter.textContent = state.theme === 'all' ? '' : showing(shown, pubs.length);
  }

  function remember() {
    if (!window.history || !history.replaceState) { return; }
    var query = state.theme === 'all' ? '' : '?theme=' + state.theme;
    history.replaceState(null, '', location.pathname + query + location.hash);
  }

  themeButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      state.theme = b.getAttribute('data-theme');
      apply();
      remember();
    });
  });

  /* Links such as publications.html?theme=het arrive pre-filtered. */
  var theme = /[?&]theme=([a-z]+)/.exec(location.search);
  if (theme && known.indexOf(theme[1]) !== -1) { state.theme = theme[1]; }

  /* A deep link to one paper must stay visible whatever the filter says. */
  function reveal() {
    var target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (!target || !target.classList.contains('pub')) { return false; }
    state.theme = 'all';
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
