/* UMM Industries — shared behaviour for the industry pages.
   Load after umm-blog.js (header, menus, reveal, back-to-top). */
(() => {
  'use strict';

  /* ---------------- "Pause motion" toggle ----------------
     Starts paused when the visitor asks for reduced motion. Broadcasts
     `umm:motion` so canvas visuals stop their render loops; CSS animations
     inside [data-motion-scope] pause through html.motion-paused. */
  const btn = document.querySelector('[data-motion-toggle]');
  const label = btn && btn.querySelector('[data-motion-label]');
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const set = p => {
    playing = p;
    document.documentElement.classList.toggle('motion-paused', !p);
    if (btn) {
      btn.setAttribute('aria-pressed', String(!p));
      if (label) label.textContent = p ? 'Pause motion' : 'Play motion';
    }
    window.dispatchEvent(new CustomEvent('umm:motion', { detail: { playing: p } }));
  };
  window.ummMotion = { get playing() { return playing; } };
  if (btn) btn.addEventListener('click', () => set(!playing));
  set(playing);
})();
