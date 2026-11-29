/* AFL Profile theme: theme toggle, mobile nav, filters, lightbox, scroll progress */
(function () {
  'use strict';
  var root = document.documentElement;

  /* Theme toggle */
  var themeBtn = document.querySelector('.theme-toggle');
  function syncThemeLabel() {
    if (!themeBtn) return;
    var isLight = root.getAttribute('data-theme') === 'light';
    themeBtn.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
  }
  if (themeBtn) {
    syncThemeLabel();
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      syncThemeLabel();
    });
  }

  /* Mobile nav */
  var navBtn = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (navBtn && nav) {
    navBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        navBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        navBtn.setAttribute('aria-expanded', 'false');
        navBtn.focus();
      }
    });
  }

  /* Reading / scroll progress */
  var bar = document.getElementById('progress-bar');
  if (bar) {
    var ticking = false;
    var update = function () {
      var h = root.scrollHeight - root.clientHeight;
      bar.style.width = (h > 0 ? Math.min(100, (root.scrollTop / h) * 100) : 0) + '%';
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* Filter chips + optional search (blog topics, work types, gallery categories) */
  document.querySelectorAll('[data-filter-group]').forEach(function (group) {
    var scope = group.parentElement;
    if (scope && scope.classList.contains('work-tools')) scope = scope.parentElement;
    var items = scope.querySelectorAll('[data-filter-items] > [data-tags]');
    var empty = scope.querySelector('[data-filter-empty]');
    var search = scope.querySelector('[data-filter-search]');
    var state = { f: '', q: '' };
    function apply() {
      var shown = 0;
      items.forEach(function (it) {
        var tags = (it.getAttribute('data-tags') || '').split('|');
        var okTag = !state.f || tags.indexOf(state.f) !== -1;
        var okText = !state.q || (it.getAttribute('data-text') || '').indexOf(state.q) !== -1;
        it.hidden = !(okTag && okText);
        if (!it.hidden) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
    }
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-filter]');
      if (!btn) return;
      state.f = btn.getAttribute('data-filter');
      group.querySelectorAll('[data-filter]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      apply();
    });
    if (search) {
      search.addEventListener('input', function () {
        state.q = search.value.trim().toLowerCase();
        apply();
      });
    }
  });

  /* Copy buttons on code blocks */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.copy-btn');
    if (!btn) return;
    var block = btn.closest('.codeblock');
    var code = block && block.querySelector('pre');
    if (!code) return;
    var done = function (ok) {
      btn.textContent = ok ? 'Copied' : 'Press Ctrl+C';
      setTimeout(function () { btn.textContent = 'Copy'; }, 1600);
    };
    try {
      navigator.clipboard.writeText(code.innerText).then(function () { done(true); }, function () { done(false); });
    } catch (err) { done(false); }
  });

  /* Table of contents: highlight the section being read */
  var tocLinks = document.querySelectorAll('.toc-side a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[decodeURIComponent(a.getAttribute('href').slice(1))] = a; });
    var heads = document.querySelectorAll('.work-body h2[id], .work-body h3[id]');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          tocLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
          map[en.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    heads.forEach(function (h) { io.observe(h); });
  }

  /* Gallery lightbox */
  var dlg = document.getElementById('lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
    var img = dlg.querySelector('.lb-img');
    var count = dlg.querySelector('.lb-count');
    var titleEl = dlg.querySelector('.lb-title');
    var descEl = dlg.querySelector('.lb-desc');
    var tagEl = dlg.querySelector('.lb-tag');
    var idx = 0;
    var visible = function () { return links.filter(function (a) { return !a.closest('[hidden]'); }); };
    var show = function (list, i) {
      idx = (i + list.length) % list.length;
      var a = list[idx];
      var thumb = a.querySelector('img');
      img.src = a.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      count.textContent = (idx + 1) + ' / ' + list.length;
      var t = a.getAttribute('data-title') || '';
      var d = a.getAttribute('data-description') || '';
      var g = a.getAttribute('data-tag') || '';
      tagEl.textContent = g;
      tagEl.hidden = !g;
      titleEl.textContent = t;
      descEl.textContent = d;
      dlg.classList.toggle('no-cap', !t && !d && !g);
    };
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var list = visible();
        dlg.showModal();
        show(list, list.indexOf(a));
      });
    });
    dlg.querySelector('.lb-close').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('.lb-prev').addEventListener('click', function () { show(visible(), idx - 1); });
    dlg.querySelector('.lb-next').addEventListener('click', function () { show(visible(), idx + 1); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(visible(), idx - 1); }
      if (e.key === 'ArrowRight') { show(visible(), idx + 1); }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { img.removeAttribute('src'); });
  }
})();
