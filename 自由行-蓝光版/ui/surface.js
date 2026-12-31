'use strict';
(() => {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let trigger;
  document.addEventListener('click', event => {
    const el = event.target.closest('button, [role=button], [data-action]');
    if (!el) return;
    const rect = el.getBoundingClientRect();
    trigger = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, at: performance.now() };
  }, true);
  document.addEventListener('beforetoggle', event => {
    const dialog = event.target;
    if (dialog.tagName !== 'DIALOG' || event.newState !== 'open') return;
    const origin = trigger && performance.now() - trigger.at < 900 ? trigger : null;
    const dx = origin ? (origin.x - innerWidth / 2) * .122 : 0;
    const dy = origin ? (origin.y - innerHeight / 2) * .125 + 9 : 12;
    dialog.style.setProperty('--from-x', dx + 'px');
    dialog.style.setProperty('--from-y', dy + 'px');
  }, true);

  window.ZyxDialogMotion = {
    show(dialog) {
      if (!dialog.open) return dialog.showModal();
      const body = dialog.querySelector('#modal-content');
      if (body && !reduced()) {
        body.getAnimations().forEach(a => a.cancel());
        body.animate([{opacity:.35, transform:'translateY(7px)'}, {opacity:1, transform:'none'}],
                     {duration:210, easing:'cubic-bezier(.2,.8,.2,1)'});
      }
    },
    close(dialog, done) {
      if (!dialog.open) return done();
      dialog.close();
      // Scanner windows are removed from the DOM after their exit transition.
      const transitions = reduced() ? [] : dialog.getAnimations();
      if (transitions.length) Promise.allSettled(transitions.map(t => t.finished)).then(done);
      else done();
    }
  };
})();
