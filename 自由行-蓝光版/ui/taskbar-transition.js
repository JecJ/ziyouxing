'use strict';
const image = document.querySelector('#snapshot');
let animation, config;

window.cancelTaskbarTransition = () => {
  animation?.cancel();
  animation = config = null;
  image.removeAttribute('src');
};
window.prepareTaskbarTransition = async data => {
  window.cancelTaskbarTransition();
  config = data;
  const {from} = data;
  image.src = data.image;
  image.style.width = from.width + 'px';
  image.style.height = from.height + 'px';
  image.style.transform = 'translate(' + from.x + 'px,' + from.y + 'px)';
  image.style.opacity = '1';
  await image.decode();
};
window.taskbarFrameReady = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const smooth = t => t * t * (3 - 2 * t);
function frameAt({from, to, bounds}, t) {
  const k = smooth(t ** 1.21);
  const scale = 1 - k * (1 - Math.min(to.width / from.width, to.height / from.height));
  const dx = to.x + to.width / 2 - from.x - from.width / 2;
  const dy = to.y + to.height / 2 - from.y - from.height / 2;
  const x = from.x + dx * k + from.width * (.5 * (1 - scale) + .054 * Math.sin(k * Math.PI));
  const y = from.y + dy * k * (.72 + .28 * k) + from.height * .5 * (1 - scale);
  const left = Math.max(0, Math.min(bounds.width - from.width * scale, x));
  const top = Math.max(0, Math.min(bounds.height - from.height * scale, y));
  return {
    transform: 'translate3d(' + left + 'px,' + top + 'px,0) scale(' + scale + ')',
    opacity: 1 - smooth(Math.min(1, Math.max(0, (k - .76) / .23))),
    offset: t
  };
}

window.playTaskbarTransition = async () => {
  if (!config) return;
  const frames = Array.from({length:49}, (_, i) => frameAt(config, i / 48));
  const run = animation = image.animate(frames, {duration:config.duration, fill:'forwards'});
  await run.finished.catch(() => {});
  if (animation === run) window.cancelTaskbarTransition();
};
