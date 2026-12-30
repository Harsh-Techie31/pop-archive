'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { onPageReady } from '@/lib/gate';

/* A video playing on the TV set. Layers, back to front:

     the set (public/assets/ui/tv-set.webp) — the cabinet round a dark screen
     the slot: the cover, shown in the set only while the picture is out of it
     the screen: the video, cut to the screen's own rounded shape
       (tv-screen.webp as a mask), the tube (moving grain, scanlines, vignette),
       and the cover frame at 50% until it is played
     the play button over it

   Only a click (or Enter / Space) on the TV lifts the picture out of the set
   and plays it, with sound, nearly full screen; scrolling past it never does.
   Scrolling the page, the ✕, Esc or the backdrop pauses it and shrinks it back
   into the set; so does the video ending. The screen element itself is what
   moves (position: fixed, FLIP), so playback never restarts. */

/* What the picture looks like once it is out of the set. 'tv' keeps the glass
   shape, grain and scanlines; 'clean' fades them off for a plain
   rounded picture — the video as it is. */
const ZOOM_LOOK: 'tv' | 'clean' = 'clean';

const IN_MS = 600;
const OUT_MS = 450;
const FADE_MS = 250; // reduced motion: a fade instead of the zoom
const EASE = 'cubic-bezier(.22,.61,.36,1)';
const DISMISS_PX = 30; // scroll the page this far while it is open and it shrinks back
const IDLE_MS = 2500; // playing, with no pointer movement this long, the controls fade away
const SEEK_STEP = 5; // seconds, for the arrow keys

const clock = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const NARROW = '(max-width: 900px)';

type Box = { left: number; top: number; width: number; height: number };

/* The glass's own corners (the screen's, the sides' slant and bulge taken
   out), drawn for a box of any proportions. They are smoothed (squircle)
   corners in the screen's units, 642.534 wide, running 66 along each
   edge. Built for the shape it is shown at, so the
   corners keep their own proportions instead of being stretched with it. */
const SCREEN_W = 642.534;
function cornerMask(aspect: number): string {
  const W = SCREEN_W;
  const H = +(W / aspect).toFixed(3);
  const t = [66, 34.8, 19.2, 9.6]; // top: run, then the curve's two handles and its midpoint
  const b = t; // bottom
  const d = [
    `M0 ${t[0]}C0 ${t[1]} 0 ${t[2]} ${t[3]} ${t[3]}C${t[2]} 0 ${t[1]} 0 ${t[0]} 0`,
    `H${W - t[0]}C${W - t[1]} 0 ${W - t[2]} 0 ${W - t[3]} ${t[3]}C${W} ${t[2]} ${W} ${t[1]} ${W} ${t[0]}`,
    `V${H - b[0]}C${W} ${H - b[1]} ${W} ${H - b[2]} ${W - b[3]} ${H - b[3]}C${W - b[2]} ${H} ${W - b[1]} ${H} ${W - b[0]} ${H}`,
    `H${b[0]}C${b[1]} ${H} ${b[2]} ${H} ${b[3]} ${H - b[3]}C0 ${H - b[2]} 0 ${H - b[1]} 0 ${H - b[0]}Z`,
  ].join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}" fill="#fff"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/* A mask's outline, as how far out it reaches along RAYS directions from the
   middle (1 is the box's edge). Read off the picture itself, so it follows the
   TV's art if that is swapped. Two outlines read this way have matching points
   and can be mixed. */
const RAYS = 240;
const ray = (i: number): [number, number] => {
  const a = (i / RAYS) * 2 * Math.PI;
  const k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); // onto the box's edge
  return [Math.cos(a) * k, Math.sin(a) * k];
};
async function outline(src: string): Promise<number[]> {
  const N = 512;
  const img = new Image();
  img.src = src;
  await img.decode();
  const ctx = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d')!;
  ctx.drawImage(img, 0, 0, N, N);
  const px = ctx.getImageData(0, 0, N, N).data;
  return Array.from({ length: RAYS }, (_, i) => {
    const [x, y] = ray(i);
    let last = 0;
    for (let r = 1; r > 0; r -= 1 / N) {
      const at = (v: number) => Math.min(N - 1, Math.max(0, Math.floor(((v * r + 1) / 2) * N)));
      const alpha = px[(at(y) * N + at(x)) * 4 + 3] / 255;
      // between two samples, where the edge crosses half cover
      if (alpha >= 0.5) return Math.min(1, r + (alpha > last ? (alpha - 0.5) / (alpha - last) : 0) / N);
      last = alpha;
    }
    return 1;
  });
}
const morph = (a: number[], b: number[], t: number) =>
  `polygon(${a
    .map((from, i) => {
      const r = from + (b[i] - from) * t;
      const [x, y] = ray(i);
      return `${(50 + 50 * r * x).toFixed(3)}% ${(50 + 50 * r * y).toFixed(3)}%`;
    })
    .join(',')})`;

type Zoom = 'off' | 'in' | 'out';

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};
// the transform that draws an element laid out at `at` as if it were at `to`
const drawAt = (at: Box, to: Box) =>
  `translate(${to.left - at.left}px, ${to.top - at.top}px) scale(${to.width / at.width}, ${to.height / at.height})`;
/* The box shrinks from the video's proportions to the glass's, which squeezes
   what is in it. This is the scale that undoes the squeeze for a picture of
   proportions `own` (object-fit: cover in both), so it lands on exactly what
   the set shows, and nothing snaps when the box is put back. */
const unsqueeze = (at: Box, now: Box, own: number): [number, number] => {
  const k = Math.max(now.width, now.height * own) / Math.max(at.width, at.height * own);
  return [(k * at.width) / now.width, (k * at.height) / now.height];
};
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* as large as the window allows at the screen's own proportions, centred.
   On wide screens the ✕ sits outside the picture's right edge, so the sides
   keep room for it (both sides, to stay centred). */
const CLOSE_ROOM = 40 + 14; // the button, and its gap from the picture
function fitBox(aspect: number): Box {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const narrow = window.matchMedia(NARROW).matches;
  const m = narrow ? 12 : 32;
  const mx = narrow ? m : m + CLOSE_ROOM;
  let width = vw - 2 * mx;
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

export default function TvPlayer({
  src,
  poster,
  posterPlay = false,
  label,
}: {
  src: string;
  poster?: string;
  /* the poster has its own play button drawn in */
  posterPlay?: boolean;
  label: string;
}) {
  const figure = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null); // the picture and what goes with it, over the whole page while open
  const video = useRef<HTMLVideoElement>(null);
  const hit = useRef<HTMLButtonElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'cover' | 'playing' | 'paused'>('cover');
  const [zoom, setZoom] = useState<Zoom>('off');
  const [box, setBox] = useState<Box | null>(null);
  const [ready, setReady] = useState(false); // the controls, once it has finished growing
  const [muted, setMuted] = useState(false);
  /* Pressed play but no picture yet, or stopped mid-way for more of the video:
     a ring turns over it. The cover stays up, and the sound off, until the
     first frame is really on screen. "play" fires on the press, long before
     there is anything to show, and dropping the cover on it left a black
     screen on a slow line. */
  const [waiting, setWaiting] = useState(false);
  const pictured = useRef(false);
  /* the video is only fetched once the page itself is in */
  const [fetchVideo, setFetchVideo] = useState(false);
  useEffect(() => onPageReady(() => setFetchVideo(true)), []);
  /* awake: the pointer moved over the picture lately. While it plays, the
     bar shows only then; paused (or on the cover) it always shows */
  const [awake, setAwake] = useState(true);
  const [scrubbing, setScrubbing] = useState(false);
  const [duration, setDuration] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const timeNow = useRef<HTMLSpanElement>(null);
  const idle = useRef(0);
  const z = useRef({
    mode: 'off' as Zoom,
    target: null as Box | null,
    anim: null as Animation | null,
    raf: 0,
    readyTimer: 0,
    baseY: 0, // where the page was when it opened
    shapes: null as [number[], number[]] | null, // the outlines it morphs between as it closes
    byKeyboard: false, // opened with Enter/Space on the TV, so focus follows it
  });

  const play = useCallback(function play() {
    const v = video.current;
    if (!v) return;
    if (!pictured.current) v.volume = 0; // until picture() below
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
      setWaiting(false);
      setState(v.currentTime > 0 ? 'paused' : 'cover');
    });
  }, []);

  /* the first frame is up: cover off, sound on, together */
  const picture = useCallback(() => {
    const v = video.current;
    if (!v || pictured.current || v.paused) return;
    pictured.current = true;
    v.volume = 1;
    setWaiting(false);
    setState('playing');
  }, []);
  const onPlay = () => {
    const v = video.current;
    if (!v) return;
    if (pictured.current) {
      setState('playing');
      return;
    }
    setWaiting(true);
    v.requestVideoFrameCallback?.(picture); // onTimeUpdate covers browsers without it
  };

  const zoomIn = useCallback(
    (byKeyboard = false) => {
      const s = screen.current;
      const v = video.current;
      const st = z.current;
      if (!s || !v || st.mode !== 'off') return;
      st.byKeyboard = byKeyboard;
      const from = boxOf(s);
      /* the clean look shows the video whole, at its own proportions; the TV
         look keeps the glass's, which crops it a little */
      const own = ZOOM_LOOK === 'clean' && v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 0;
      const target = fitBox(own || from.width / from.height);
      st.mode = 'in';
      st.target = target;
      st.baseY = window.scrollY;
      layer.current?.showPopover?.();
      lift(s, target);
      s.style.setProperty('--tube-k', String(target.height / from.height));
      const corners = cornerMask(target.width / target.height);
      s.style.setProperty('--corner-mask', corners);
      if (ZOOM_LOOK === 'clean') {
        st.shapes = null;
        // read now, while there is time, for the close
        Promise.all([outline(corners.slice(5, -2)), outline('/assets/ui/tv-screen.webp')])
          .then((o) => (st.shapes = o))
          .catch(() => {}); // it closes with the plain corners, then
      }
      const still = reduced();
      st.anim = still
        ? s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: EASE })
        : s.animate([{ transform: drawAt(target, from) }, { transform: 'none' }], { duration: IN_MS, easing: EASE });
      setBox(target);
      setZoom('in');
      setReady(false);
      window.clearTimeout(st.readyTimer);
      st.readyTimer = window.setTimeout(() => z.current.mode === 'in' && setReady(true), still ? FADE_MS : IN_MS);
      // a click is the go-ahead for sound; play() falls back to muted if refused
      v.muted = false;
      setMuted(false);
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
    window.clearTimeout(st.readyTimer);
    const hadFocus = !!controls.current?.contains(document.activeElement);
    setZoom('out');
    setReady(false);
    const v = video.current;
    /* closed is closed: back to the start and the cover, so the next click
       plays it from the beginning. The rewind waits until it has landed (done):
       its first frame is an empty one, and it flashed up as the close began.
       The cover fades in over the frame it stopped on instead. */
    if (v) {
      if (!v.paused) v.pause();
      pictured.current = false;
      setWaiting(false);
      setState('cover');
    }
    const target = st.target;
    const pictures = [...s.querySelectorAll<HTMLVideoElement | HTMLImageElement>('.tvplayer__video, .tvplayer__cover')].map((el) => ({
      el,
      own:
        (el instanceof HTMLVideoElement ? el.videoWidth / el.videoHeight : el.naturalWidth / el.naturalHeight) ||
        target.width / target.height,
    }));
    const done = () => {
      settle(s);
      layer.current?.hidePopover?.(); // in the same frame: it lands in the set, under the clip and the stickers
      s.classList.remove('is-morphing');
      s.style.clipPath = '';
      s.style.removeProperty('--tube-k');
      pictures.forEach(({ el }) => {
        for (const k of ['inset', 'width', 'height', 'transform'] as const) el.style[k] = '';
      });
      if (v) v.currentTime = 0;
      st.anim?.cancel();
      st.anim = null;
      st.mode = 'off';
      /* now, not when React gets to it: that was a frame later, and for that
         frame the landed screen had the open picture's shape — a twitch */
      flushSync(() => {
        setZoom('off');
        setBox(null);
      });
      if (hadFocus) hit.current?.focus({ preventScroll: true });
    };
    /* Laid out whole, running past the box rather than cropped to it: the glass
       is wider than the video, and a cover cropped to the video's shape stops
       short of its sides. Looks the same until it moves. */
    const uncrop = () =>
      pictures.forEach(({ el, own }) => {
        const width = Math.max(target.width, target.height * own);
        const height = width / own;
        el.style.inset = `${(target.height - height) / 2}px auto auto ${(target.width - width) / 2}px`;
        el.style.width = `${width}px`;
        el.style.height = `${height}px`;
      });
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
    uncrop();
    const { shapes } = st;
    if (shapes) {
      s.classList.add('is-morphing');
      s.style.clipPath = morph(shapes[0], shapes[1], 0);
    }
    let t0 = 0; // from the first frame drawn, or the time before it is skipped over
    const step = (now: number) => {
      t0 ||= now;
      const p = Math.min(1, (now - t0) / OUT_MS);
      const e = easeOut(p);
      const end = boxOf(into);
      const mix = (a: number, b: number) => a + (b - a) * e;
      const at = {
        left: mix(start.left, end.left),
        top: mix(start.top, end.top),
        width: mix(start.width, end.width),
        height: mix(start.height, end.height),
      };
      s.style.transform = drawAt(target, at);
      for (const { el, own } of pictures) {
        const [x, y] = unsqueeze(target, at, own);
        // eased in, so a close half way through the opening doesn't jump
        el.style.transform = `scale(${mix(1, x)}, ${mix(1, y)})`;
      }
      // the plain corners give way to the glass's shape on the way (globals.css)
      if (shapes) s.style.clipPath = morph(shapes[0], shapes[1], e);
      if (p < 1) st.raf = requestAnimationFrame(step);
      else done();
    };
    st.raf = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const st = z.current;
    // scrolling the page while it is open puts it back in the set
    const onScroll = () => {
      if (st.mode === 'in' && Math.abs(window.scrollY - st.baseY) > DISMISS_PX) zoomOut();
    };
    const onKey = (e: KeyboardEvent) => {
      if (st.mode !== 'in') return;
      const v = video.current;
      const onControl = (e.target as HTMLElement | null)?.closest?.('button, [role="slider"]');
      if (e.key === 'Escape') zoomOut();
      // Space on a focused button is that button's; anywhere else it plays / pauses
      else if (v && e.key === ' ' && !onControl) {
        e.preventDefault(); // or it would scroll the page, and that closes it
        if (v.paused) play();
        else v.pause();
      } else if (v && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !onControl) {
        e.preventDefault();
        const end = v.duration || 0;
        v.currentTime = Math.min(Math.max(0, v.currentTime + (e.key === 'ArrowLeft' ? -SEEK_STEP : SEEK_STEP)), end);
      }
    };
    const onResize = () => {
      const s = screen.current;
      if (st.mode !== 'in' || !s || !st.target) return;
      const t = fitBox(st.target.width / st.target.height);
      st.target = t;
      lift(s, t);
      if (slot.current) s.style.setProperty('--tube-k', String(t.height / slot.current.offsetHeight));
      setBox(t);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(st.readyTimer);
      cancelAnimationFrame(st.raf);
      st.anim?.cancel();
    };
  }, [zoomOut, play]);

  /* ── the bar: where it is in the video ──
     Painted straight onto the fill and the clock (no re-render a frame):
     every frame while it plays, and on each seek or pause otherwise. */
  const paint = useCallback((t: number) => {
    const v = video.current;
    const d = v?.duration || 0;
    const p = d ? Math.min(1, Math.max(0, t / d)) : 0;
    if (fill.current) fill.current.style.transform = `scaleX(${p})`;
    if (track.current) {
      track.current.style.setProperty('--at', String(p));
      track.current.setAttribute('aria-valuenow', String(Math.round(t)));
      track.current.setAttribute('aria-valuetext', `${clock(t)} of ${clock(d)}`);
    }
    if (timeNow.current) timeNow.current.textContent = clock(t);
  }, []);

  /* the length is often known before the page is interactive (preload
     metadata), so its event has been and gone: read it as it opens too */
  useEffect(() => {
    const v = video.current;
    if (zoom === 'in' && v && v.duration) setDuration(v.duration);
  }, [zoom]);

  useEffect(() => {
    if (zoom !== 'in' || !ready) return;
    const v = video.current;
    if (!v) return;
    paint(v.currentTime);
    if (state !== 'playing' || scrubbing) return;
    let raf = 0;
    const tick = () => {
      paint(v.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [zoom, ready, state, scrubbing, paint]);

  /* ── showing and hiding it ──
     Paused, on the cover or mid-drag it stays. Playing, any pointer movement
     over the picture brings it back and it fades again after IDLE_MS still;
     the pointer leaving the picture fades it at once. */
  const wake = useCallback(() => {
    setAwake(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setAwake(false), IDLE_MS);
  }, []);
  const doze = () => {
    window.clearTimeout(idle.current);
    setAwake(false);
  };
  useEffect(() => {
    if (zoom === 'in') wake(); // seen as it opens, then out of the way
    return () => window.clearTimeout(idle.current);
  }, [zoom, wake]);
  const shown = state !== 'playing' || awake || scrubbing;

  /* ── scrubbing ──
     Press anywhere on the track and drag: the picture follows the pointer
     (fastSeek where there is one — it lands on the nearest keyframe, so a
     drag stays smooth) and settles exactly where it is let go. */
  const fractionAt = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    return r && r.width ? Math.min(1, Math.max(0, (clientX - r.left) / r.width)) : 0;
  };
  const seekTo = (t: number, exact: boolean) => {
    const v = video.current;
    if (!v) return;
    if (!exact && typeof v.fastSeek === 'function') v.fastSeek(t);
    else v.currentTime = t;
    paint(t);
  };
  /* the drag is tracked in a ref as well as state: a quick press and release
     both arrive before React re-renders, so the state alone would still read
     "not scrubbing" on the release and skip the exact seek */
  const dragging = useRef(false);
  const onScrubDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const d = video.current?.duration;
    if (!d) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    setScrubbing(true);
    seekTo(fractionAt(e.clientX) * d, false);
  };
  const onScrubMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = video.current?.duration;
    if (!dragging.current || !d) return;
    seekTo(fractionAt(e.clientX) * d, false);
  };
  const onScrubUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = video.current?.duration;
    if (!dragging.current) return;
    dragging.current = false;
    if (d) seekTo(fractionAt(e.clientX) * d, true);
    setScrubbing(false);
    wake();
  };
  const onScrubKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const v = video.current;
    const d = v?.duration;
    if (!v || !d) return;
    const to =
      e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? v.currentTime - SEEK_STEP
      : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? v.currentTime + SEEK_STEP
      : e.key === 'Home' ? 0
      : e.key === 'End' ? d - 0.1
      : e.key === 'PageDown' ? v.currentTime - d / 10
      : e.key === 'PageUp' ? v.currentTime + d / 10
      : null;
    if (to === null) return;
    e.preventDefault();
    seekTo(Math.min(Math.max(0, to), d - 0.1), true);
    wake();
  };

  // keyboard users land on the controls once it is open
  useEffect(() => {
    /* only when opened from the keyboard: focus moved by script after a click
       is drawn as keyboard focus (a white ring round the picture) */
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
  };

  const classes = [
    'tvplayer',
    `is-${state}`,
    waiting && 'is-waiting',
    zoom !== 'off' && `is-zoomed is-zoom-${zoom}`,
    ZOOM_LOOK === 'clean' && 'is-clean',
    posterPlay && 'has-poster-play',
    zoom === 'in' && ready && shown && 'is-bar-shown', // the scrim follows the bar
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <figure ref={figure} className={classes}>
      <img className="tvplayer__set" src="/assets/ui/tv-set.webp" alt="" aria-hidden="true" draggable={false} />
      {/* what the set shows while its picture is out of it */}
      <div ref={slot} className="tvplayer__screen tvplayer__slot" aria-hidden="true">
        {poster && <img className="tvplayer__slot-cover" src={poster} alt="" draggable={false} />}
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
        onClick={(e) => zoomIn(e.detail === 0)}
        aria-label={`Play: ${label}`}
      >
        <img className="tvplayer__play" src="/assets/ui/play.svg" alt="" aria-hidden="true" draggable={false} />
      </button>
      <div ref={layer} className="tvplayer__layer" popover="manual">
      <div ref={screen} className="tvplayer__screen tvplayer__screen--live">
        <video
          ref={video}
          className="tvplayer__video"
          src={src}
          poster={poster}
          preload={fetchVideo ? 'auto' : 'none'}
          playsInline
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
          onSeeked={(e) => {
            const v = e.currentTarget;
            if (!dragging.current) paint(v.currentTime);
            // sought away from the start while stopped: show that frame, not the cover
            if (v.paused && v.currentTime > 0) setState((s) => (s === 'cover' ? 'paused' : s));
          }}
          onPlay={onPlay}
          onTimeUpdate={(e) => e.currentTarget.currentTime > 0 && picture()}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => pictured.current && setWaiting(false)}
          // a pause at the very start is the close rewinding it, so it shows the cover
          onPause={(e) => {
            if (e.currentTarget.ended || z.current.mode === 'out') return; // closing: zoomOut has set the cover
            setWaiting(false);
            setState(e.currentTarget.currentTime > 0 ? 'paused' : 'cover');
          }}
          onEnded={zoomOut}
        />
        <span className="tvplayer__tube" aria-hidden="true" />
        {/* the bar's dark fade, in here rather than on the bar so the
            screen's own smoothed corners clip it */}
        <span className="tvplayer__scrim" aria-hidden="true" />
        {poster && <img className="tvplayer__cover" src={poster} alt="" aria-hidden="true" draggable={false} />}
      </div>
      <div className="tvplayer__backdrop" onClick={zoomOut} aria-hidden="true" />
      {zoom === 'in' && box && (
        <div
          ref={controls}
          className={['tvplayer__controls', ready && 'is-ready', shown && 'is-shown'].filter(Boolean).join(' ')}
          style={
            {
              left: box.left,
              top: box.top,
              width: box.width,
              height: box.height,
            } as React.CSSProperties
          }
          onPointerMove={wake}
          onPointerDown={wake}
          onPointerLeave={() => !dragging.current && doze()}
          // keyboard focus on a control keeps the bar up while it plays
          onFocus={wake}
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

          {waiting && <span className="tvplayer__ring" aria-hidden="true" />}

          {/* the bar along the bottom of the picture */}
          <div className="tvplayer__bar">
            <button
              type="button"
              className="tvplayer__btn tvplayer__btn--play"
              onClick={togglePlay}
              aria-label={state === 'playing' ? 'Pause' : 'Play'}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {state === 'playing' ? (
                  <path className="is-solid" d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z" />
                ) : (
                  <path className="is-solid" d="M8 5.2v13.6a.6.6 0 0 0 .9.5l10.4-6.8a.6.6 0 0 0 0-1L8.9 4.7a.6.6 0 0 0-.9.5z" />
                )}
              </svg>
            </button>
            <span className="tvplayer__time">
              <span ref={timeNow}>0:00</span> / {clock(duration)}
            </span>
            <div
              ref={track}
              className={`tvplayer__track${scrubbing ? ' is-scrubbing' : ''}`}
              role="slider"
              tabIndex={0}
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              onPointerDown={onScrubDown}
              onPointerMove={onScrubMove}
              onPointerUp={onScrubUp}
              onPointerCancel={onScrubUp}
              onKeyDown={onScrubKey}
            >
              <span className="tvplayer__rail" aria-hidden="true">
                <span ref={fill} className="tvplayer__fill" />
              </span>
              <span className="tvplayer__thumb" aria-hidden="true" />
            </div>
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

          {/* outside the picture, just past its right edge */}
          <button type="button" className="tvplayer__btn tvplayer__btn--close" onClick={zoomOut} aria-label="Close video">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}
      </div>
    </figure>
  );
}
