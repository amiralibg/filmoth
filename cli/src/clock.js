// Runs inside the filmed page, before its own scripts. Normally it does nothing. When frozen, the page's
// time only moves when we say so, so a screenshot that takes 60 ms still films one clean 1/60 s step.
export function clockScript() {
  if (window.__clock) return;
  const real = {
    raf: window.requestAnimationFrame.bind(window), caf: window.cancelAnimationFrame.bind(window),
    st: window.setTimeout.bind(window), ct: window.clearTimeout.bind(window),
    si: window.setInterval.bind(window), ci: window.clearInterval.bind(window),
    now: performance.now.bind(performance), Date,
  };
  let frozen = false, t = 0, shift = 0, id = 1e7;
  let rafs = new Map(), timers = new Map();
  const now = () => (frozen ? t : real.now() + shift);
  const epoch = real.Date.now() - real.now();
  performance.now = now;
  class FakeDate extends real.Date {
    constructor(...a) { if (a.length) super(...a); else super(epoch + now()); }
    static now() { return Math.round(epoch + now()); }
  }
  window.Date = FakeDate;
  window.requestAnimationFrame = (f) => {
    if (!frozen) return real.raf((x) => (frozen ? rafs.set(++id, f) : f(now())));
    rafs.set(++id, f); return id;
  };
  window.cancelAnimationFrame = (i) => { rafs.delete(i); real.caf(i); };
  const timer = (repeat) => (f, ms = 0, ...a) => {
    if (typeof f !== 'function') return (repeat ? real.si : real.st)(f, ms);
    if (!frozen) return repeat ? real.si((...x) => { if (!frozen) f(...x); }, ms, ...a) : real.st(f, ms, ...a);
    timers.set(++id, { f, a, at: t + Math.max(1, +ms || 0), every: repeat ? Math.max(4, +ms || 0) : 0 }); return id;
  };
  window.setTimeout = timer(false); window.setInterval = timer(true);
  window.clearTimeout = (i) => { timers.delete(i); real.ct(i); };
  window.clearInterval = (i) => { timers.delete(i); real.ci(i); };
  const ours = new WeakSet();
  const hold = () => {
    for (const a of document.getAnimations()) {
      if (ours.has(a) || a.playState !== 'running' || (a.timeline && a.timeline !== document.timeline)) continue;
      try { const c = a.currentTime; a.pause(); a.currentTime = c; ours.add(a); } catch {}
    }
  };
  window.__clock = {
    freeze() { if (frozen) return; t = now(); frozen = true; hold(); for (const v of document.querySelectorAll('video')) { v.__was = !v.paused; v.pause(); } },
    async step(dt) {
      t += dt;
      for (const [i, k] of [...timers]) if (k.at <= t && timers.has(i)) { if (k.every) k.at += k.every; else timers.delete(i); try { k.f(...k.a); } catch {} }
      const q = rafs; rafs = new Map(); for (const f of q.values()) try { f(t); } catch {}
      hold();
      for (const a of document.getAnimations()) if (ours.has(a)) try {
        const next = (a.currentTime ?? 0) + dt * a.playbackRate, end = a.effect?.getComputedTiming().endTime ?? Infinity;
        if (next >= end) a.finish(); else a.currentTime = next;
      } catch {}
      await Promise.all([...document.querySelectorAll('video')].filter((v) => v.__was && v.readyState > 1).map((v) => new Promise((r) => {
        v.onseeked = r; real.st(r, 120); v.currentTime = (v.currentTime + dt / 1000) % (v.duration || 1e9);
      })));
      await new Promise((r) => real.raf(() => r()));
    },
    thaw() {
      if (!frozen) return; shift = t - real.now(); frozen = false;
      for (const a of document.getAnimations()) if (ours.has(a)) { try { a.play(); } catch {} ours.delete(a); }
      for (const f of rafs.values()) window.requestAnimationFrame(f); rafs.clear();
      for (const k of timers.values()) (k.every ? window.setInterval : window.setTimeout)(k.f, k.every || Math.max(0, k.at - t), ...k.a); timers.clear();
      for (const v of document.querySelectorAll('video')) if (v.__was) v.play().catch(() => {});
    },
  };
}

// Remembers fonts a page adds from a script, which never show up in its stylesheets.
export function fontWatch() {
  if (window.__fm_faces || !window.FontFace) return; const list = (window.__fm_faces = []), Real = window.FontFace;
  window.FontFace = new Proxy(Real, { construct(T, [family, src, d = {}]) { if (typeof src === 'string') list.push({ family, src, d: { ...d }, base: location.href }); return new T(family, src, d); } });
}
