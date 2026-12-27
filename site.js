/* Site behaviour. Every page is complete without JavaScript, in the colour
   scheme of the system; this script adds the light/dark button and narrows
   the publication list when it is opened for one research theme. A scheme
   chosen with the button lasts for the current visit only: the short script
   in <head> applies it before the first paint, and a new visit follows the
   system again. */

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

/* ---- Publications by theme -------------------------------------------------- */
/* The publication list has no filter of its own. The "Papers in this theme"
   links on the home and research pages open it as publications.html?theme=het
   (or uarch, agile). The list is then narrowed to the papers of that theme,
   and a line above it says so and leads back to the full list. Any other
   address, and a browser without JavaScript, gets the full list. */
(function () {
  'use strict';

  var themes = {
    het: 'heterogeneous parallel architectures',
    uarch: 'high-performance microarchitecture',
    agile: 'agile design and verification'
  };
  var nav = document.getElementById('year-nav');
  var asked = /[?&]theme=([a-z]+)/.exec(location.search);
  if (!nav || !asked || !themes.hasOwnProperty(asked[1])) { return; }

  var pubs = Array.prototype.slice.call(document.querySelectorAll('li.pub'));
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.year-block'));

  var note = document.createElement('p');
  var all = document.createElement('a');
  note.className = 'theme-note';
  note.appendChild(document.createTextNode('Showing papers on ' + themes[asked[1]] + ' only. '));
  all.href = location.pathname;
  all.textContent = 'Show all papers';
  note.appendChild(all);

  /* Narrow the list to one theme, or show all of it when no theme is given.
     A year without a paper of the theme goes, with its link in the year row. */
  function show(theme) {
    pubs.forEach(function (pub) {
      var own = (pub.getAttribute('data-theme') || '').split(' ');
      pub.hidden = !!theme && own.indexOf(theme) === -1;
    });
    blocks.forEach(function (block) {
      var empty = !block.querySelector('li.pub:not([hidden])');
      var link = nav.querySelector('a[href="#' + block.id + '"]');
      block.hidden = empty;
      if (link) { link.hidden = empty; }
    });
    if (theme) {
      nav.parentNode.insertBefore(note, nav);
    } else if (note.parentNode) {
      note.parentNode.removeChild(note);
    }
  }

  function showAll() {
    show(null);
    if (window.history && history.replaceState) {
      history.replaceState(null, '', location.pathname + location.hash);
    }
  }

  /* A link to one paper must show that paper, whatever the theme. */
  function paper() {
    var target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    return target && target.classList.contains('pub') ? target : null;
  }

  if (paper()) { return; }
  show(asked[1]);

  all.addEventListener('click', function (event) {
    event.preventDefault();
    showAll();
  });
  window.addEventListener('hashchange', function () {
    var target = paper();
    if (target && target.hidden) {
      showAll();
      target.scrollIntoView();
    }
  });
}());
