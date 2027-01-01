const root = document.documentElement;
const want = document.querySelector('meta[name="game-orientation"]')?.content || 'portrait';
const standalone = () => matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const request = root.requestFullscreen || root.webkitRequestFullscreen;
const quiet = new URLSearchParams(location.search).has('capture');
let lock = null;
async function awake() {
  try { if (navigator.wakeLock && document.visibilityState === 'visible' && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { /* not allowed: the screen may dim */ }
}
async function full() {
  if (quiet || standalone() || isFull() || !matchMedia('(pointer: coarse)').matches) { awake(); return; }
  try {
    if (request) {
      await request.call(root, { navigationUI: 'hide' });
      try { await screen.orientation.lock(want); } catch { /* the phone turns as it likes */ }
    }
  } catch { /* refused: the walk stays in the page */ }
  awake();
}
for (const type of ['pointerup', 'touchend', 'click']) addEventListener(type, full, { passive: true });
document.addEventListener('visibilitychange', awake);
for (const type of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(type, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.text, input')) e.preventDefault(); }, { passive: false });
const iphone = /iPhone|iPod/.test(navigator.userAgent);
if (iphone && !standalone() && !request && !quiet) {
  let seen = false; try { seen = !!localStorage.getItem('fullscreen-note'); } catch { /* private */ }
  if (!seen) addEventListener('lelelilo-ready', () => {
    const note = document.createElement('div');
    note.id = 'fullscreen-note';
    note.textContent = 'For full screen: Share, then Add to Home Screen';
    note.addEventListener('pointerup', () => note.remove());
    document.body.append(note);
    setTimeout(() => note.remove(), 7000);
    try { localStorage.setItem('fullscreen-note', '1'); } catch { /* private */ }
  }, { once: true });
}
const queue = globalThis.GPUQueue?.prototype;
const copy = queue?.copyExternalImageToTexture;
let refused = false;
if (copy) queue.copyExternalImageToTexture = function (from, to, size) {
  if (!refused) try { return copy.call(this, from, to, size); } catch { refused = true; }
  const { width, height } = from.source;
  const by = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  by.drawImage(from.source, 0, 0);
  this.writeTexture(to, by.getImageData(0, 0, width, height).data, { bytesPerRow: width * 4, rowsPerImage: height }, size);
};
