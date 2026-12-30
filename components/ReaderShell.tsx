'use client';

import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import {
  REVEAL_DUR,
  REVEAL_SPAN,
  REVEAL_START,
  clearPending,
  markTurned,
  peekPending,
  reducedMotion,
  type Handover,
} from '@/lib/transition';
import { easeCss, readTurnVars, revealScale, type TurnVars } from '@/lib/turnVars';
import { firstScreen, holdPage, showPage, takeBoot } from '@/lib/gate';
import { readerHidden } from '@/lib/warm';
import { COVER_STRETCH, FOLD_STRETCH, READER_WIDEN, TAB_LABEL_X } from '@/lib/reader';

/* true while the header text is arriving letter by letter (components/GlyphText.tsx) */
const Revealing = createContext(false);
export const useRevealing = () => useContext(Revealing);
/* true when the page was opened from a card, so its folder turns */
const FromCard = createContext(false);
export const useFromCard = () => useContext(FromCard);

/* The reader page. Arrived at from a card (home or the next-blog card), it
   turns the open folder out of that card's box and resolves the header text
   letter by letter while it comes down. Visited directly, it is held until its
   first screen is loaded and drawn, then appears whole (lib/gate.ts). */
export default function ReaderShell({ slug, children }: { slug: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [from] = useState<Handover | null>(() => (reducedMotion() ? null : peekPending(slug)));
  /* 'turn' → 'hold' → 'open' → null. Everything the folder covers stays
     covered until the cover is off it, so the phase has to outlive the turn. */
  const [phase, setPhase] = useState<'turn' | 'hold' | 'open' | null>(() => (from ? 'turn' : null));
  const [revealing, setRevealing] = useState(!!from);

  const booted = useRef<boolean | null>(null);

  useLayoutEffect(() => {
    clearPending();
    const section = ref.current;
    if (!section) return;
    // into the new view for keyboards and screen readers, without a focus ring on "Back"
    section.focus({ preventScroll: true });
    booted.current ??= takeBoot('reader');
    if (!from) {
      const show = booted.current ? showPage : holdPage('reader');
      const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      /* two frames on, the folder and the paper have been measured; and two more
         once the pictures are in, so they are drawn before the fade starts */
      void frames()
        .then(() => firstScreen('.view--reader', 1.1, readerHidden(slug)))
        .then(frames)
        .then(show, show);
      return;
    }
    showPage(); // a hold left over from the page before

    window.scrollTo(0, 0); // measure from the top, where the page will be
    // set here as well as initially: in development React runs this effect twice,
    // and the first run's cleanup has to be able to stand the turn down
    setPhase('turn');
    /* beat two into beat three: sit at 90°, then swing the cover off. The
       timers are owned here rather than in spin() so a remount can stand the
       whole sequence down, not just the turn — and they are set when the turn
       actually begins, which is a frame or two after the mount while the
       cover's bitmap is still being decoded. */
    const turn = readTurnVars();
    let beats: ReturnType<typeof setTimeout>[] = [];
    const stop = spin(
      section,
      from,
      turn,
      /* only ever forward: with no hold, the cover's timer and the turn's end
         land on the same tick, and the cover may already be opening */
      () => setPhase((p) => (p === 'turn' ? 'hold' : p)),
      () => {
        beats = [
          setTimeout(() => setPhase('open'), turn.rotateMs + turn.holdMs),
          setTimeout(() => setPhase(null), turn.rotateMs + turn.holdMs + turn.openMs),
        ];
      },
    );
    // the letters are timed against the turn, so they speed up and slow down with it
    section.style.setProperty('--reveal-k', String(revealScale(turn)));
    const settle = setTimeout(
      () => setRevealing(false), // the plain text goes back in once it has all arrived
      (REVEAL_START + REVEAL_SPAN + REVEAL_DUR) * revealScale(turn) + 60,
    );
    return () => {
      clearTimeout(settle);
      beats.forEach(clearTimeout);
      stop();
    };
  }, [from, slug]);

  /* locked for all three beats, released whatever ends the sequence */
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!phase) return;
    root.dataset.turning = '';
    return () => {
      delete root.dataset.turning;
    };
  }, [phase]);

  return (
    <FromCard.Provider value={!!from}>
    <Revealing.Provider value={revealing}>
      <section
        ref={ref}
        tabIndex={-1}
        className={[
          'view view--reader',
          phase === 'turn' && 'is-spinning',
          phase === 'hold' && 'is-holding',
          phase === 'open' && 'is-opening',
          /* one class for all three, so the rules that only care "is the cover
             still on it" do not have to list every phase */
          phase && 'is-turning',
          /* arrived through the turn, for the whole visit: the stickers came in
             on the cover, so they are not dropped in again once it lands */
          from && 'is-from-card',
          revealing && 'is-revealing',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </section>
    </Revealing.Provider>
    </FromCard.Provider>
  );
}

/* Turn the open folder from the closed card's box into its own.
   The open folder is the card's silhouette a quarter turn round, so playing it
   from −90° back to 0° *is* the folder opening 0° → 90°. Its box is the card's
   box rotated, so ONE uniform scale lands it exactly — the folder and the paper
   in it keep their proportions the whole way round. Both ratios below come out
   the same; averaging just absorbs the sub-pixel difference. */
/* Returns a cancel function that undoes the turn without reporting it done. */
function spin(
  section: HTMLElement,
  handover: Handover,
  turn: TurnVars,
  done: () => void,
  started: () => void,
) {
  const from = handover.rect;
  const stage = section.querySelector<HTMLElement>('.sheet__stage');
  const folder = section.querySelector<HTMLElement>('.folder-open');
  const f = folder?.getBoundingClientRect();
  /* No folder to turn — under 900px the narrow fallback hides it — so there is
     nothing to measure: a 0-wide box would make the start scale Infinity, the
     browser would drop the keyframe, and the "turn" would be a jump. Skip it. */
  if (!stage || !folder || !f || !f.width || !f.height || !from.width) {
    /* …but the picked card is still sitting, flat, in the home page's copy
       over everything, and left there it stays frozen on top of this page
       until the copy comes down, a second folder over this one. It fades out
       instead (300ms, ease-out) while the others carry on falling. */
    document.querySelectorAll<HTMLElement>('.view--ghost .folder.is-chosen').forEach((c) => {
      c.style.transition = 'opacity 300ms cubic-bezier(.22,.61,.36,1)';
      c.style.opacity = '0';
    });
    markTurned();
    done();
    started();
    return () => {};
  }
  const st = stage.getBoundingClientRect();
  const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1;
  /* The card keeps the frame's shape, but the folder is READER_WIDEN wider
     across (lib/reader.ts), with the card's art stretched to fill it. So the
     turn starts with a squeeze across that undoes the stretch — sx across the
     folder, sy along it — which puts the folder on the card's box to the pixel,
     and both ease to 1 as it turns. The panel's own multipliers ride on top. */
  const sx = (from.height / f.width) * turn.startScale;
  const sy = (from.width / f.height) * turn.startScale;

  // turn about the folder's middle, then carry that point onto the card's
  const ox = f.left - st.left + f.width / 2;
  const oy = f.top - st.top + f.height / 2;
  const tx = from.left + from.width / 2 - (f.left + f.width / 2) + turn.startX * s;
  const ty = from.top + from.height / 2 - (f.top + f.height / 2) + turn.startY * s;
  // …and where it comes to rest, nudged off the Figma landing if the panel says so
  const rest =
    turn.endX || turn.endY || turn.endScale !== 1
      ? `translate(${turn.endX * s}px, ${turn.endY * s}px) scale(${turn.endScale})`
      : 'none';

  stage.style.transformOrigin = `${ox}px ${oy}px`;
  section.style.setProperty('--flap-open-ms', `${turn.openMs}ms`);

  const start = `translate(${tx}px, ${ty}px) rotate(${-turn.rotateDeg}deg) scale(${sx}, ${sy})`;
  /* Put the folder on the card's box in this same frame. The card it came from
     is hidden under the leaving copy, so what you see is this — and it can sit
     here for a frame or two without anything appearing to happen, which is what
     buys the time to decode below. */
  stage.style.transform = start;

  /* The cover is stretched less than the card art (it is 200 wider on 880, not
     on 962), so on its own it is a touch wider than the card's, about its fold.
     Squeezed from here on, not just from the turn's first frame: until then it
     stuck out past the picked card in front, as a second folder behind it. */
  const cover = section.querySelector<HTMLElement>('.folder-cover');
  const coverStart = `${FOLD_STRETCH / COVER_STRETCH} 1`;
  if (cover) cover.style.scale = coverStart;

  /* The home card's title is centred on its tab, and how far along that puts it
     depends on its length; the reader's label has one fixed spot. So the label
     starts from where the card's title really is (both measured, on screen) and
     slides to its own spot as the folder turns. The stage is a quarter turn
     round here: along the screen is down the stage, up the screen is across it. */
  const label = section.querySelector<HTMLElement>('.sheet__tab');
  let dx = (TAB_LABEL_X * FOLD_STRETCH - (TAB_LABEL_X + READER_WIDEN)) * s;
  let dy = 0;
  const picked = document.querySelector<HTMLElement>('.view--ghost .folder.is-chosen');
  /* From the home card it keeps the size it had there. The next-blog card is
     half the size and has no title on its tab, so there it grows with the folder
     (only the squeeze undone); full size from the start, it ran off the tab. */
  const labelAt = (dx: number, dy: number, ax: number, ay: number) =>
    `translate(${dx}px, ${dy}px) rotate(90deg) scale(${picked ? 1 / ay : 1}, ${(picked ? 1 : ay) / ax})`;
  const title = picked?.querySelector('.folder__title')?.getBoundingClientRect();
  if (label && title?.width && turn.rotateDeg === 90) {
    label.style.transform = labelAt(dx, dy, sx, sy);
    const l = label.getBoundingClientRect();
    dy += (title.left + title.width / 2 - (l.left + l.width / 2)) / sy;
    dx -= (title.top + title.height / 2 - (l.top + l.height / 2)) / sx;
  }
  if (label) label.style.transform = labelAt(dx, dy, sx, sy);
  /* The home card casts a shadow and the reader's folder none: it comes along
     and fades out over the turn, or it would be gone in one frame. */
  const shade = picked ? section.querySelector<HTMLElement>('.folder-open__shade') : null;
  if (shade) shade.style.opacity = '1';

  /* The cover is already on the folder — it came on with the pick, back on the
     home page — so there is nothing to reveal here, only a bitmap to wait for. */
  const coverArt = section.querySelector<HTMLImageElement>('.folder-cover__art');

  let cancelled = false;
  let anim: Animation | null = null;
  let hold: Animation | null = null;
  let squeeze: Animation | null = null;
  let fade: Animation | null = null;
  let t: ReturnType<typeof setTimeout> | null = null;

  const tidy = () => {
    stage.style.transformOrigin = '';
    stage.style.transform = '';
    if (cover) cover.style.scale = '';
    if (label) label.style.transform = '';
    if (shade) shade.style.opacity = '';
    delete section.dataset.turn;
  };


  const run = () => {
    if (cancelled) return;
    /* The home page's copy (HomeView) is over everything and still holds the
       picked card, flat. Left there it hid the turn's first frames, and on an
       ease-out those are most of the rotation. In this one frame, where the
       folder turning is the same picture in the same place:
         · the picked card goes from the copy
         · the copy drops under the turn, so the folders that were behind the
           pick, still falling, pass behind it
         · the folders that were in front go from the copy and their twins in
           the front layer, identical and already drawn, take over above it */
    document.querySelectorAll<HTMLElement>('.view--ghost:not(.view--ghost-front)').forEach((g) => {
      g.style.zIndex = '2';
      g.querySelectorAll<HTMLElement>('.folder.is-chosen, .folder.is-front').forEach(
        (c) => (c.style.visibility = 'hidden'),
      );
    });
    document
      .querySelectorAll<HTMLElement>('.view--ghost-front')
      .forEach((g) => g.classList.remove('is-standby'));

    const timing = {
      duration: turn.rotateMs,
      easing: easeCss(turn.ease),
      fill: 'both',
    } as const;
    anim = stage.animate([{ transform: start }, { transform: rest }], timing);
    section.dataset.turn = ''; // the open sheet starts coming in under the cover (globals.css)
    fade = shade?.animate([{ opacity: 1 }, { opacity: 0 }], timing) ?? null;

    squeeze = cover?.animate([{ scale: coverStart }, { scale: '1 1' }], timing) ?? null;

    /* The tab label is the card's title carried in. The stage grows from
       (sx, sy) to 1, so the label is scaled by the inverse on the same easing —
       its keyframes sit in eased progress, where the stage's scale is linear —
       and stays the size it was on the card the whole way round: its line runs
       along the folder (sy), its glyphs' height across it (sx). It also starts
       on the card's title (dx, dy above) and moves onto the wide folder's tab. */
    const steps = 16;
    hold =
      label?.animate(
        Array.from({ length: steps + 1 }, (_, i) => {
          const p = i / steps;
          const ax = sx + (1 - sx) * p;
          const ay = sy + (1 - sy) * p;
          return {
            offset: p,
            transform: labelAt(dx * (1 - p), dy * (1 - p), ax, ay),
          };
        }),
        timing,
      ) ?? null;

    markTurned(); // the copy can come down now (HomeView)
    started();
    t = setTimeout(() => {
      anim?.finish(); // lands on 'none' even if the page was throttled in the background
      anim?.cancel();
      hold?.cancel();
      squeeze?.cancel();
      fade?.cancel();
      tidy();
      done();
    }, turn.rotateMs);
  };

  /* Two things hold the turn back, and it waits for the later of them.

     The settle: the folders that weren't picked are still leaving and the
     background is still fading, and the turn belongs after that, not during it.
     The clock runs from the pick itself, so however long this page took to
     mount and lay out, the turn starts settleMs after the click and not later.

     The decode: the cover is the one heavy bitmap in the sequence. It is
     decoded at idle on the home page, so it is almost always ready; if not, it
     gets 100ms past the settle and no more. It used to get 400, which on a cold
     load stretched the pause after the click to a full second. Past the cap
     the turn goes anyway and the decode finishes during it. */
  const ready =
    coverArt && !coverArt.complete
      ? coverArt.decode().catch(() => {})
      : Promise.resolve<void>(undefined);
  let fired = false;
  const go = () => {
    if (fired || cancelled) return;
    fired = true;
    requestAnimationFrame(run);
  };
  const left = Math.max(0, turn.settleMs - (performance.now() - handover.at));
  const settled = new Promise<void>((r) => setTimeout(r, left));
  /* And a third: the reader drawn. It is built during the settle, but drawing
     it (the folder, the sheet's grain, the paper) can take a slow machine
     longer than the settle, and a turn started first waits on it frame by
     frame — the stall. Three frames on from here the browser has had to
     finish drawing this page (each frame waits for the one before to be on
     screen), so the turn starts on a finished picture. On a fast machine that
     is long done by the settle and changes nothing. */
  const drawn = new Promise<void>((r) =>
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  );
  void Promise.all([ready, settled, drawn]).then(go);
  // the cover's decode gets 100ms past the settle; drawing, up to 600
  const cap = setTimeout(() => void drawn.then(go), left + 100);
  const hardCap = setTimeout(go, left + 600);

  return () => {
    cancelled = true;
    markTurned();
    clearTimeout(cap);
    clearTimeout(hardCap);
    if (t) clearTimeout(t);
    anim?.cancel();
    hold?.cancel();
    squeeze?.cancel();
    fade?.cancel();
    tidy();
  };
}
