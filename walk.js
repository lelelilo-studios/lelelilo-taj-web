const $ = id => document.getElementById(id);
const canvas = $('lelelilo');
const touch = matchMedia('(pointer: coarse)').matches;
const LEVELS = [['Crypt', 'crypt'], ['Tomb', 'ground'], ['Upper storey', 'upper'], ['Roof', 'roof'], ['Minaret', 'minaret']];
export function begin(walk) {
  const state = () => { const s = walk.state(); return { x: s[0], y: s[1], z: s[2], yaw: s[3], hour: s[4], flying: s[5] > 0.5, here: s[6], level: s[7], settled: s[8] > 0.5 }; };
  const places = walk.spaces().split('\n').map(l => { const [id, name, level, x, z, say] = l.split('\t'); return { id, name, level: +level, x: +x, z: +z, say }; });
  const ours = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'ControlLeft', 'ControlRight', 'KeyC']);
  let open = null;
  addEventListener('keydown', e => {
    if (e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { if (open) { shut(); e.preventDefault(); } return; }
    if (open && e.code !== 'KeyM') return;
    if (e.repeat) { if (ours.has(e.code)) e.preventDefault(); return; }
    switch (e.code) {
      case 'KeyM': open === 'plan' ? shut() : show('plan'); break;
      case 'KeyF': fly($('fly').getAttribute('aria-pressed') !== 'true'); break;
      case 'KeyT': show('hour'); break;
      case 'KeyI': tell(); break;
      case 'KeyN': hush(); break;
      default: if (!ours.has(e.code)) return; walk.key(e.code, true); said();
    }
    e.preventDefault();
  }, true);
  addEventListener('keyup', e => { if (ours.has(e.code)) walk.key(e.code, false); }, true);
  addEventListener('blur', () => walk.rest());
  document.addEventListener('visibilitychange', () => walk.rest());
  canvas.addEventListener('click', () => { if (!touch && !open && document.pointerLockElement !== canvas) { try { const p = canvas.requestPointerLock({ unadjustedMovement: false }); p?.catch?.(() => {}); } catch { /* it stays free */ } } });
  addEventListener('mousemove', e => { if (document.pointerLockElement === canvas && Math.abs(e.movementX) + Math.abs(e.movementY) < 400) { walk.mouse(e.movementX, e.movementY); said(); } });
  document.addEventListener('pointerlockchange', () => document.body.classList.toggle('held', document.pointerLockElement === canvas));
  const ring = $('ring'), knob = $('knob');
  let walker = null;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* gone already */ }
    walk.land(e.pointerId, e.clientX, e.clientY, innerWidth);
    if (e.clientX < innerWidth / 2 && walker === null) {
      walker = { id: e.pointerId, x: e.clientX, y: e.clientY };
      ring.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; knob.style.transform = ''; ring.classList.add('on');
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') return;
    walk.slide(e.pointerId, e.clientX, e.clientY); said();
    if (walker?.id === e.pointerId) {
      const dx = e.clientX - walker.x, dy = e.clientY - walker.y, k = Math.min(1, 52 / Math.max(1, Math.hypot(dx, dy)));
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    }
  });
  const lift = e => { walk.lift(e.pointerId); if (walker?.id === e.pointerId) { walker = null; ring.classList.remove('on'); } };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  const hint = $('hint');
  hint.textContent = touch ? 'Left thumb walks, right thumb looks' : 'Click to look around. W A S D walks, Shift hurries, M is the plan';
  hint.classList.add('on');
  let told = 0;
  const said = () => { if (++told === 40) hint.classList.remove('on'); };
  setTimeout(() => hint.classList.remove('on'), 12000);
  let last = -1, timer = 0, flown = -1e6;
  const name = $('name'), say = $('say');
  function watch() {
    const s = state();
    if (s.here !== last && !open) {
      last = s.here;
      say.classList.remove('on');
      if (s.here >= 0) {
        name.textContent = places[s.here].name; name.classList.add('on');
        clearTimeout(timer); timer = setTimeout(() => { if (!say.classList.contains('on')) name.classList.remove('on'); }, 4500);
      }
    }
    if (performance.now() - flown > 1200) $('fly').setAttribute('aria-pressed', s.flying);
    if (open === 'hour') hand(s.hour);
    if (open === 'plan') you(s);
  }
  setInterval(watch, 200);
  function tell() {
    const s = state();
    if (s.here < 0) return;
    const on = !say.classList.contains('on');
    name.textContent = places[s.here].name; say.textContent = places[s.here].say;
    name.classList.add('on'); say.classList.toggle('on', on);
    clearTimeout(timer); timer = setTimeout(() => { name.classList.remove('on'); say.classList.remove('on'); }, on ? 16000 : 1500);
  }
  name.addEventListener('click', tell);
  $('tell').addEventListener('click', tell);
  function show(id) {
    if (open) shut();
    open = id;
    if (document.pointerLockElement) document.exitPointerLock();
    if (id !== 'hour') { walk.away(true); document.body.classList.add('covered'); }
    $(id).classList.add('on');
    if (id === 'plan') plan();
    watch();
  }
  function shut() {
    if (!open) return;
    $(open).classList.remove('on'); document.body.classList.remove('covered');
    open = null; walk.away(false); canvas.focus();
  }
  for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => (open === b.dataset.open ? shut() : show(b.dataset.open)));
  for (const b of document.querySelectorAll('[data-shut]')) b.addEventListener('click', shut);
  const fly = on => { flown = performance.now(); walk.fly(on); $('fly').setAttribute('aria-pressed', on); };
  $('fly').addEventListener('click', () => fly($('fly').getAttribute('aria-pressed') !== 'true'));
  for (const [id, code] of [['up', 'Space'], ['down', 'KeyC']]) {
    $(id).addEventListener('pointerdown', () => walk.key(code, true));
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(t, () => walk.key(code, false));
  }
  const mute = $('mute');
  let ear = null, heard = true;
  try { heard = localStorage.getItem('mute') !== '1'; } catch { /* private */ }
  mute.setAttribute('aria-pressed', !heard);
  async function listen() {
    if (ear || !heard) { ear?.context?.resume(); return; }
    ear = { context: null };
    try {
      const context = new AudioContext({ latencyHint: 'playback' });
      ear.context = context;
      context.resume();
      const v = window.__lelelilo_build;
      const [module] = await Promise.all([fetch(`sound.wasm?v=${v}`).then(r => r.arrayBuffer()).then(b => WebAssembly.compile(b)), context.audioWorklet.addModule(`sound.js?v=${v}`)]);
      const place = new AudioWorkletNode(context, 'place', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { module, seed: (Math.random() * 1e9) | 0 } });
      place.connect(context.destination);
      window.__lelelilo_sound = { context, place };
      setInterval(() => {
        const h = Float32Array.from(walk.hear());
        if (!heard || document.hidden || open === 'plan' || open === 'about') h[h.length - 1] = 0;
        place.port.postMessage(h);
      }, 33);
    } catch (e) { console.warn('no sound:', e); }
  }
  for (const t of ['pointerup', 'keydown', 'click']) addEventListener(t, listen, { passive: true });
  document.addEventListener('visibilitychange', () => { const c = ear?.context; if (c) document.hidden ? c.suspend() : c.resume(); });
  const hush = () => { heard = !heard; mute.setAttribute('aria-pressed', !heard); try { localStorage.setItem('mute', heard ? '0' : '1'); } catch { /* private */ } listen(); };
  mute.addEventListener('click', hush);
  const [first, final] = walk.hours(), slider = $('slide');
  slider.min = first; slider.max = final; slider.step = 0.01;
  let runs = true, dragging = 0;
  const clock = h => `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`;
  const hand = h => { if (performance.now() - dragging > 1500) slider.value = h; $('clock').textContent = clock(h); };
  slider.addEventListener('input', () => { dragging = performance.now(); walk.hour(+slider.value); $('clock').textContent = clock(+slider.value); });
  $('runs').addEventListener('click', () => { runs = !runs; walk.runs(runs); $('runs').setAttribute('aria-pressed', runs); });
  const sheets = { site: { box: [-155, -62, 155, 510] }, crypt: { box: [-8, -8, 8, 18] }, ground: { box: [-51, -51, 51, 58] }, upper: { box: [-30, -30, 30, 30] }, roof: { box: [-30, -30, 30, 30] }, minaret: { box: [-52, 40, -40, 52] } };
  let page = null, pictures = null;
  async function pack(url) {
    const b = new DataView(await (await fetch(url)).arrayBuffer()), out = {};
    let at = 8;
    for (let n = b.getUint32(4, true); n > 0; n--) {
      const l = b.getUint32(at, true), id = new TextDecoder().decode(new Uint8Array(b.buffer, at + 4, l)); at += 4 + l;
      const s = b.getUint32(at, true); out[id] = URL.createObjectURL(new Blob([new Uint8Array(b.buffer, at + 4, s)], { type: 'image/webp' })); at += 4 + s;
    }
    return out;
  }
  const tabs = $('levels'), paper = $('paper'), drawing = $('drawing'), pins = $('pins'), me = $('me');
  for (const [title, id] of [['Whole site', 'site'], ...LEVELS]) {
    const b = document.createElement('button'); b.textContent = title; b.dataset.page = id; b.addEventListener('click', () => turn(id)); tabs.append(b);
  }
  const pageOf = p => (p.level !== 1 ? LEVELS[p.level][1] : Math.abs(p.x) < 50 && Math.abs(p.z) < 50 ? 'ground' : 'site');
  async function plan() {
    const s = state();
    pictures ??= pack(`data/plans.pak?v=${window.__lelelilo_build}`).catch(() => { pictures = null; return {}; });
    await turn(s.level !== 1 ? LEVELS[s.level][1] : Math.abs(s.x) < 48 && Math.abs(s.z) < 48 ? 'ground' : 'site');
  }
  const put = (el, x, z) => { const [a, b, c, d] = sheets[page].box; el.style.left = `${(x - a) / (c - a) * 100}%`; el.style.top = `${(z - b) / (d - b) * 100}%`; };
  async function turn(id) {
    page = id;
    const [a, b, c, d] = sheets[id].box;
    paper.style.aspectRatio = `${c - a} / ${d - b}`; paper.style.setProperty('--shape', (c - a) / (d - b));
    for (const t of tabs.children) t.setAttribute('aria-pressed', t.dataset.page === id);
    drawing.src = (await pictures)[`plan/${id}.webp`] || '';
    pins.replaceChildren();
    for (const p of places) {
      if (id === 'site' ? p.level !== 1 || pageOf(p) !== 'site' && p.id !== 'platform' && p.id !== 'hall' : pageOf(p) !== id) continue;
      const pin = document.createElement('button'); pin.className = 'pin'; pin.title = p.name; pin.setAttribute('aria-label', p.name);
      pin.innerHTML = '<i></i><span></span>'; pin.lastChild.textContent = p.name;
      put(pin, p.x, p.z); pin.addEventListener('click', e => { e.stopPropagation(); walk.go(p.id); shut(); });
      pins.append(pin);
    }
    you(state());
  }
  function you(s) {
    const id = s.level !== 1 ? LEVELS[s.level][1] : 'site';
    const seen = page === id || page === 'ground' && s.level === 1 && Math.abs(s.x) < 51 && s.z < 58 && s.z > -51;
    me.classList.toggle('on', seen);
    if (seen) { put(me, s.x, s.z); me.style.rotate = `${s.yaw}rad`; }
  }
  paper.addEventListener('click', e => {
    const r = paper.getBoundingClientRect(), [a, b, c, d] = sheets[page].box;
    const x = a + (e.clientX - r.left) / r.width * (c - a), z = b + (e.clientY - r.top) / r.height * (d - b);
    const level = page === 'site' || page === 'ground' ? 1 : LEVELS.findIndex(l => l[1] === page);
    walk.point(level, x, z); shut();
  });
}
