/* Work posts: render math (KaTeX) and diagrams (Mermaid) when the page uses them. */
(function () {
  'use strict';
  function renderMath() {
    if (!window.katex) return;
    document.querySelectorAll('[data-math]').forEach(function (el) {
      try { window.katex.render(el.textContent, el, { displayMode: true, throwOnError: false }); } catch (e) {}
    });
    document.querySelectorAll('[data-math-inline]').forEach(function (el) {
      try { window.katex.render(el.textContent, el, { displayMode: false, throwOnError: false }); } catch (e) {}
    });
  }
  function renderDiagrams() {
    if (!window.mermaid || !document.querySelector('pre.mermaid')) return;
    var light = document.documentElement.getAttribute('data-theme') === 'light';
    window.mermaid.initialize({ startOnLoad: false, theme: light ? 'default' : 'dark', fontFamily: 'Inter, system-ui, sans-serif' });
    window.mermaid.run({ querySelector: 'pre.mermaid' });
  }
  function go() { renderMath(); renderDiagrams(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
