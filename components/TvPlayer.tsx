'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/* A video playing on the retro set ("Video asset.svg"). Layers, back to front:

     the set (public/assets/ui/tv-set.svg) — cabinet, stand, the black screen
     the slot: the cover, shown in the set only while the picture is out of it
     the screen: the video, cut to the screen's own rounded shape
       (tv-screen.svg as a mask), the tube (moving grain, scanlines, vignette),
       and the cover frame at 50% until it is played
     the play button, and the glass glare (tv-glare.svg) over everything

   The picture lifts out of the set and plays nearly full screen:
     · by itself, every time a downward scroll brings the whole TV on screen
       (never scrolling up to it, never on arrival) — the scroll carries the
       reader into it: the page stops there and the rest of that scroll's
       momentum is swallowed while the picture grows. Muted, unless the
       reader has turned the sound on and left it on
     · with sound whenever the TV is clicked
   The reader's next scroll gesture, the ✕, Esc or the backdrop pauses it and
   shrinks it back into the set; so does the video ending. The screen element
   itself is what moves (position: fixed, FLIP), so playback never restarts. */

/* What the picture looks like once it is out of the set. 'tv' keeps the glass
   shape, grain, scanlines and glare; 'clean' fades them off for a plain
   rounded picture. */
const ZOOM_LOOK: 'tv' | 'clean' = 'tv';

const IN_MS = 600;
const OUT_MS = 450;
const FADE_MS = 250; // reduced motion: a fade instead of the zoom
const EASE = 'cubic-bezier(.22,.61,.36,1)';
const DISMISS_PX = 30; // once released, scroll past this and it shrinks back
/* Wheel events closer together than this are one gesture (a trackpad's
   momentum arrives as a stream of them); a gap this long means a new one. */
const GESTURE_GAP_MS = 160;
const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);
const NARROW = '(max-width: 900px)';

type Box = { left: number; top: number; width: number; height: number };
type Zoom = 'off' | 'in' | 'out';

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};
// the transform that draws an element laid out at `at` as if it were at `to`
const drawAt = (at: Box, to: Box) =>
  `translate(${to.left - at.left}px, ${to.top - at.top}px) scale(${to.width / at.width}, ${to.height / at.height})`;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* as large as the window allows at the screen's own proportions, centred */
function fitBox(aspect: number): Box {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const m = window.matchMedia(NARROW).matches ? 12 : 32;
  let width = vw - 2 * m;
  let height = width / aspect;
  if (height > vh - 2 * m) {
    height = vh - 2 * m;
    width = height * aspect;
  }
  return { left: (vw - width) / 2, top: (vh - height) / 2, width, height };
}

/* Box changes here must be instant. Under reduce motion the stylesheet forces
   every transition to .01ms on `all`, which turns these jumps into tiny
   transitions that draw the old box for a frame or two. */
function instant(el: HTMLElement, change: () => void) {
  el.style.setProperty('transition', 'none', 'important');
  change();
  void el.offsetWidth;
  el.style.removeProperty('transition');
}

function lift(el: HTMLElement, b: Box) {
  instant(el, () => liftNow(el, b));
}
function liftNow(el: HTMLElement, b: Box) {
  Object.assign(el.style, {
    position: 'fixed',
    left: `${b.left}px`,
    top: `${b.top}px`,
    width: `${b.width}px`,
    height: `${b.height}px`,
    zIndex: '1001',
    transformOrigin: '0 0',
    willChange: 'transform',
  });
}
function settle(el: HTMLElement) {
  instant(el, () => {
    for (const k of ['position', 'left', 'top', 'width', 'height', 'zIndex', 'transformOrigin', 'willChange', 'transform'] as const) {
      el.style[k] = '';
    }
  });
}

export default function TvPlayer({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const figure = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const hit = useRef<HTMLButtonElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'cover' | 'playing' | 'paused'>('cover');
  const [zoom, setZoom] = useState<Zoom>('off');
  const [box, setBox] = useState<Box | null>(null);
  const [ready, setReady] = useState(false); // the controls, once it has finished growing
  const [muted, setMuted] = useState(false);
  const z = useRef({
    mode: 'off' as Zoom,
    target: null as Box | null,
    anim: null as Animation | null,
    raf: 0,
    readyTimer: 0,
    baseY: 0,
    /* armed: a downward scroll with the whole TV on screen zooms it. A zoom
       uses it up, and it comes back once the TV has been off screen, so
       closing it doesn't open it again on the next little scroll */
    armed: true,
    lastY: 0,
    soundOn: false, // the reader's last word on sound: later passes keep it
    byKeyboard: false, // opened with Enter/Space on the TV, so focus follows it

    /* held: the page is stopped at the TV until the reader's next gesture */
    held: false,
    holdY: 0,
    hold: () => {},
    release: () => {},
  });

  const play = useCallback(function play() {
    const v = video.current;
    if (!v) return;
    /* a pause before playback has begun rejects this promise — expected */
    v.play().catch((err: DOMException) => {
      // the browser wouldn't allow sound without a click: play it muted instead
      if (err?.name === 'NotAllowedError' && !v.muted) {
        v.muted = true;
        setMuted(true);
        play();
        return;
      }
      if (err?.name !== 'AbortError') console.warn('TV video could not play:', err);
      setState(v.currentTime > 0 ? 'paused' : 'cover');
    });
  }, []);

  const zoomIn = useCallback(
    (sound: boolean, byKeyboard = false) => {
      const s = screen.current;
      const v = video.current;
      const st = z.current;
      if (!s || !v || st.mode !== 'off') return;
      st.armed = false;
      st.byKeyboard = byKeyboard;
      const from = boxOf(s);
      const target = fitBox(from.width / from.height);
      st.mode = 'in';
      st.target = target;
      st.baseY = window.scrollY;
      st.hold();
      lift(s, target);
      const still = reduced();
      st.anim = still
        ? s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: EASE })
        : s.animate([{ transform: drawAt(target, from) }, { transform: 'none' }], { duration: IN_MS, easing: EASE });
      setBox(target);
      setZoom('in');
      setReady(false);
      window.clearTimeout(st.readyTimer);
      st.readyTimer = window.setTimeout(() => z.current.mode === 'in' && setReady(true), still ? FADE_MS : IN_MS);
      v.muted = !sound;
      setMuted(!sound);
      if (sound) st.soundOn = true;
      play();
    },
    [play],
  );

  const zoomOut = useCallback(() => {
    const s = screen.current;
    const into = slot.current;
    const st = z.current;
    if (!s || !into || st.mode !== 'in' || !st.target) return;
    st.mode = 'out';
    st.release(); // the page scrolls on while it shrinks
    window.clearTimeout(st.readyTimer);
    const hadFocus = !!controls.current?.contains(document.activeElement);
    setZoom('out');
    setReady(false);
    const v = video.current;
    /* closed is closed: back to the start and the cover, so whichever way it
       opens next (a click, or the next scroll down onto it) it plays from the
       beginning */
    if (v) {
      if (!v.paused) v.pause();
      v.currentTime = 0;
      setState('cover');
    }
    const target = st.target;
    const done = () => {
      settle(s);
      st.anim?.cancel();
      st.anim = null;
      st.mode = 'off';
      setZoom('off');
      setBox(null);
      if (hadFocus) hit.current?.focus({ preventScroll: true });
    };
    // from wherever it is now — mid-grow, if the reader scrolled straight away
    const start = boxOf(s);
    st.anim?.cancel();
    st.anim = null;
    if (reduced()) {
      s.style.transform = drawAt(target, start);
      st.anim = s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: EASE, fill: 'forwards' });
      st.anim.onfinish = done;
      return;
    }
    s.style.transform = drawAt(target, start);
    /* frame by frame rather than one animation: the page is usually
       scrolling again, so the set it shrinks into keeps moving */
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / OUT_MS);
      const e = easeOut(p);
      const end = boxOf(into);
      const mix = (a: number, b: number) => a + (b - a) * e;
      s.style.transform = drawAt(target, {
        left: mix(start.left, end.left),
        top: mix(start.top, end.top),
        width: mix(start.width, end.width),
        height: mix(start.height, end.height),
      });
      if (p < 1) st.raf = requestAnimationFrame(step);
      else done();
    };
    st.raf = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const st = z.current;
    const turning = () => document.documentElement.hasAttribute('data-turning');
    const root = document.documentElement;

    /* ── holding the page at the TV ──
       The zoom usually starts mid-scroll, so the scroll that carried the
       reader here is still running. It is caught: trackpad momentum (a stream
       of wheel events) is swallowed, a touch fling is stopped, and anything
       that still moves the page is put back. The reader's next gesture —
       a fresh wheel gesture, a new touch, a scroll key — lets go and closes it. */
    let lastWheel = 0;
    const onAnyWheel = () => {
      if (!st.held) lastWheel = performance.now();
    };
    const onHeldWheel = (e: WheelEvent) => {
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (gap > GESTURE_GAP_MS) {
        // a new gesture: let it scroll the page, and close
        st.release();
        zoomOut();
        return;
      }
      e.preventDefault();
    };
    const onHeldTouch = () => st.release(); // a new touch scrolls the page, and that scroll closes it
    st.hold = () => {
      if (st.held) return;
      st.held = true;
      st.holdY = window.scrollY;
      window.addEventListener('wheel', onHeldWheel, { passive: false });
      window.addEventListener('touchstart', onHeldTouch, { passive: true });
      // a touch fling can't be cancelled from script; taking the scroll away stops it
      if (window.matchMedia('(pointer: coarse)').matches) root.style.overflow = 'hidden';
    };
    st.release = () => {
      if (!st.held) return;
      st.held = false;
      window.removeEventListener('wheel', onHeldWheel);
      window.removeEventListener('touchstart', onHeldTouch);
      root.style.overflow = '';
      st.baseY = window.scrollY;
    };

    const wholeOnScreen = () => {
      const f = figure.current;
      if (!f) return false;
      const r = f.getBoundingClientRect();
      return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
    };
    st.lastY = window.scrollY;
    const onScroll = () => {
      if (turning()) return;
      if (st.held) {
        if (Math.abs(window.scrollY - st.holdY) > 1) window.scrollTo(window.scrollX, st.holdY);
        return;
      }
      const y = window.scrollY;
      const down = y > st.lastY;
      st.lastY = y;
      const full = wholeOnScreen();
      if (!full) st.armed = true;
      if (st.mode === 'in' && Math.abs(y - st.baseY) > DISMISS_PX) {
        zoomOut();
        return;
      }
      // scrolling down with the whole set on screen; never scrolling up
      if (full && down && st.armed && st.mode === 'off' && !document.hidden) {
        st.armed = false;
        zoomIn(st.soundOn);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (st.mode !== 'in') return;
      if (e.key === 'Escape') {
        zoomOut();
        return;
      }
      // a scroll key is a new gesture; Space on a focused button is that button's
      const onButton = (e.target as HTMLElement | null)?.closest?.('button');
      if (st.held && SCROLL_KEYS.has(e.key) && !(e.key === ' ' && onButton)) {
        st.release();
        zoomOut();
      }
    };
    const onResize = () => {
      const s = screen.current;
      if (st.mode !== 'in' || !s || !st.target) return;
      const t = fitBox(st.target.width / st.target.height);
      st.target = t;
      lift(s, t);
      setBox(t);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onAnyWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      st.release();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onAnyWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(st.readyTimer);
      cancelAnimationFrame(st.raf);
      st.anim?.cancel();
    };
  }, [zoomIn, zoomOut]);

  // keyboard users land on the controls once it is open
  useEffect(() => {
    /* only when opened from the keyboard: focus moved by script after a scroll
       or a click is drawn as keyboard focus (a white ring round the picture),
       and taking focus mid-scroll isn't the reader's choice anyway */
    if (ready && z.current.byKeyboard)
      controls.current?.querySelector<HTMLButtonElement>('.tvplayer__toggle')?.focus({ preventScroll: true });
  }, [ready]);

  const togglePlay = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) play();
    else v.pause();
  };
  const toggleSound = () => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    z.current.soundOn = !v.muted;
  };

  const classes = ['tvplayer', `is-${state}`, zoom !== 'off' && `is-zoomed is-zoom-${zoom}`, ZOOM_LOOK === 'clean' && 'is-clean']
    .filter(Boolean)
    .join(' ');

  return (
    <figure ref={figure} className={classes}>
      <img className="tvplayer__set" src="/assets/ui/tv-set.svg" alt="" aria-hidden="true" draggable={false} />
      {/* what the set shows while its picture is out of it */}
      <div ref={slot} className="tvplayer__screen tvplayer__slot" aria-hidden="true">
        {poster && <img className="tvplayer__slot-cover" src={poster} alt="" draggable={false} />}
      </div>
      <div ref={screen} className="tvplayer__screen tvplayer__screen--live">
        <video
          ref={video}
          className="tvplayer__video"
          src={src}
          poster={poster}
          preload="metadata"
          playsInline
          onPlay={() => setState('playing')}
          // a pause at the very start is the close rewinding it, so it shows the cover
          onPause={(e) => !e.currentTarget.ended && setState(e.currentTarget.currentTime > 0 ? 'paused' : 'cover')}
          onEnded={(e) => {
            e.currentTarget.currentTime = 0;
            setState('cover');
            zoomOut();
          }}
        />
        <span className="tvplayer__tube" aria-hidden="true" />
        {poster && <img className="tvplayer__cover" src={poster} alt="" aria-hidden="true" draggable={false} />}
        {/* the set's glass, carried over the picture while it is out (TV look) */}
        <img className="tvplayer__glare-out" src="/assets/ui/tv-glare.svg" alt="" aria-hidden="true" draggable={false} />
      </div>
      {/* The button sits over the screen, not inside it: the screen is masked
          to the glass's shape, and Safari loses clicks on composited layers
          (the play mark is one) inside a masked box. It is see-through, so it
          needs no mask; it only has to cover the same rectangle. */}
      <button
        ref={hit}
        type="button"
        className="tvplayer__hit"
        // detail is 0 for a click made with Enter or Space
        onClick={(e) => zoomIn(true, e.detail === 0)}
        aria-label={`Play: ${label}`}
      >
        <img className="tvplayer__play" src="/assets/ui/play.svg" alt="" aria-hidden="true" draggable={false} />
      </button>
      <img className="tvplayer__glare" src="/assets/ui/tv-glare.svg" alt="" aria-hidden="true" draggable={false} />

      <div className="tvplayer__backdrop" onClick={zoomOut} aria-hidden="true" />
      {zoom === 'in' && box && (
        <div
          ref={controls}
          className={`tvplayer__controls${ready ? ' is-ready' : ''}`}
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
        >
          {/* not masked, unlike the screen under it, so Safari keeps its clicks */}
          <button
            type="button"
            className="tvplayer__toggle"
            onClick={togglePlay}
            aria-label={state === 'playing' ? `Pause: ${label}` : `Play: ${label}`}
          >
            <img className="tvplayer__mark" src="/assets/ui/play.svg" alt="" aria-hidden="true" draggable={false} />
          </button>
          <button type="button" className="tvplayer__btn tvplayer__btn--close" onClick={zoomOut} aria-label="Close video">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <button
            type="button"
            className="tvplayer__btn tvplayer__btn--sound"
            onClick={toggleSound}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              {muted ? <path d="M16 9l5 6M21 9l-5 6" /> : <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />}
            </svg>
          </button>
        </div>
      )}
    </figure>
  );
}
