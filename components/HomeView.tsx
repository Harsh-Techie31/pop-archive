'use client';

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { BLOGS } from '@/lib/content';
import { HOME_STICKERS } from '@/lib/art';
import { arriveHome, onPageReady, takeBoot } from '@/lib/gate';
import { ART_WAIT_MS, LOGO, atMost, warmReader } from '@/lib/warm';
import { reducedMotion, setPending, whenTurned } from '@/lib/transition';
import { exitSpan, readTurnVars, settleCssVars } from '@/lib/turnVars';
import { CardArt, CardCover, StickerLayer } from './Card';

const LINES = '.folder__dek, .folder__read'; // a card's summary, up on hover

export default function HomeView() {
  const router = useRouter();
  const main = useRef<HTMLElement>(null);
  const busy = useRef(false);
  /* the copy of this view that floats over the reader during a pick, built
     on the press (see prime / makeGhost) */
  const ghostRef = useRef<HTMLElement | null>(null);

  /* Come back to from a reader, the page is held until its pictures are in, as
     it is on a fresh load (where the <head> script has already done it). */
  const booted = useRef<boolean | null>(null);
  useLayoutEffect(() => {
    booted.current ??= takeBoot('home');
    if (!booted.current) arriveHome();
  }, []);

  /* set by a pick: stop warming the other folders, its own needs the line */
  const picked = useRef(false);

  useEffect(() => {
    /* Warm the pixels as well as the routes, once the home page itself is on
       screen. The reader's folder and its cover are the two heavy bitmaps in
       the turn, and decoding them on the click lands in the same frames as the
       route commit — which is most of why the turn used to play in one or two
       frames. Decoded here, at idle, the turn starts on art that is already in
       the raster cache. One folder at a time, so the first is whole soonest. */
    const warm = async () => {
      BLOGS.forEach((b) => router.prefetch(`/${b.slug}`));
      for (const b of BLOGS) {
        if (picked.current) return;
        await warmReader(b.slug);
      }
    };
    let idle = 0;
    const cancelReady = onPageReady(() => {
      loadCovers(); // the picked card's cover, held back until now (Card.tsx: CardCover)
      idle = window.requestIdleCallback
        ? window.requestIdleCallback(() => void warm(), { timeout: 2000 })
        : window.setTimeout(() => void warm(), 400);
    });

    // old links used #slug — send them to the real page
    const legacy = window.location.hash.slice(1);
    if (legacy && BLOGS.some((b) => b.slug === legacy)) router.replace(`/${legacy}`);

    return () => {
      picked.current = true;
      cancelReady();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      // a warm ghost nobody picked; one that is mid-exit removes itself
      if (ghostRef.current?.classList.contains('is-warm')) ghostRef.current.remove();
      ghostRef.current = null;
    };
  }, [router]);

  /* Selecting a folder, in two parts (lib/turnVars.ts has the numbers, and the
     panel in components/TurnTuner.tsx edits them).

     First the settle. The folders that weren't picked run down and off the
     bottom edge one after another, --exit-stagger apart and in a different
     order each time, so you see them go rather than watching one move. The dot
     grid, the rays and the masthead fade on the same clock, landing as the last
     folder clears the edge. The folder that WAS picked holds its place — and
     over --swap-ms its stickers go and its front cover comes on, which is the
     switch to "<Colour> folder transition in 2nd screen.svg": that file is this
     card plus that one layer, so there is nothing else to change.

     Only then does the reader take over and turn it, cover and all
     (components/ReaderShell.tsx), out of the box it has been sitting in.

     The reader is a different page, so the home page is copied as it stands
     and floated over the reader while the others leave. As it stands means
     wherever each card is right now: a click often lands while the hover is
     still raising it, and pinning the copy to where the hover was heading made
     every card jump there, with the turn then starting from somewhere else. */
  function choose(slug: string, node: HTMLElement) {
    if (busy.current || !main.current) return;
    if (reducedMotion()) {
      router.push(`/${slug}`);
      return;
    }
    busy.current = true;
    picked.current = true;
    const art = atMost(ART_WAIT_MS, warmReader(slug, true));

    const cards = [...main.current.querySelectorAll<HTMLElement>('.folder')];
    const hovered = cards.map((c) => c.matches(':hover') || c.matches(':focus-visible'));
    const lifts = cards.map((c) => new DOMMatrix(getComputedStyle(c).transform).m42); // mid-rise included
    // the summary, likewise, however much of it is up
    const words = cards.map((c) =>
      [...c.querySelectorAll<HTMLElement>(LINES)].map((el) => {
        const { opacity, transform } = getComputedStyle(el);
        return { opacity, transform };
      }),
    );
    const from = node.getBoundingClientRect(); // the turn begins exactly here

    const turn = readTurnVars();
    const ghost = ghostRef.current ?? makeGhost(main.current, 'ghost');
    ghostRef.current = null; // spent: it leaves with this pick
    const pickedAt = cards.indexOf(node);

    /* Bring the copy to the state the page is in right now, with every
       transition off so none of it animates — the hovered card's description
       must simply BE up, as it is on the real card, not play its reveal again. */
    ghost.classList.add('is-syncing');
    for (const [k, v] of Object.entries(settleCssVars(turn))) ghost.style.setProperty(k, v);
    const ghostCards = [...ghost.querySelectorAll<HTMLElement>('.folder')];
    ghostCards.forEach((c, i) => {
      c.style.setProperty('--lift', `${lifts[i]}px`);
      c.querySelectorAll<HTMLElement>(LINES).forEach((el, k) => Object.assign(el.style, words[i][k]));
      c.classList.toggle('is-hover', hovered[i]);
      c.classList.toggle('is-chosen', i === pickedAt);
      c.classList.toggle('is-front', i < pickedAt); // index 0 is the front folder
    });

    /* The ones that are leaving go in a shuffled order, not front to back, so
       two picks in a row don't look like the same canned move. Each one drops
       exactly far enough to clear the bottom edge — its own distance, measured
       from where it is now — so none of them spends part of its move travelling
       off screen where nobody sees it, and they all leave at the same pace. */
    const leaving = ghostCards.filter((_, i) => i !== pickedAt);
    for (let i = leaving.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [leaving[i], leaving[j]] = [leaving[j], leaving[i]];
    }
    const vh = window.innerHeight;
    leaving.forEach((c, k) => {
      c.style.setProperty('--exit-delay', `${k * turn.exitStaggerMs}ms`);
      const top = cards[ghostCards.indexOf(c)].getBoundingClientRect().top;
      // + a margin for the folder's drop shadow, so nothing of it is left on the edge
      c.style.setProperty('--exit-dist', `${Math.ceil(vh - top + 40)}px`);
    });

    /* The folders are still falling when the turn starts (at settleMs), and
       the copy sits over the reader, so the ones that were BEHIND the pick
       would cross in front of the turning folder. The reader fixes that on
       the turn's first frame (ReaderShell's spin): it drops this copy under
       the turn and swaps in `front`, a small layer holding only the folders
       that were in front of the pick. That layer is made here, from the copy
       in its synced state, so it runs the very same exit in step with it, and
       kept at 0.2% until the swap so its art is already drawn by then. It is
       only the front folder or two, and only for this one move: the page is
       never carrying a second full copy, while hovering or otherwise. */
    const front = ghost.querySelector('.folder.is-front') ? makeFront(ghost) : null;

    ghost.classList.remove('is-warm');
    void ghost.offsetWidth; // commit that state with transitions off…
    ghost.classList.remove('is-syncing'); // …then let the exit animate from it
    if (front) {
      void front.offsetWidth;
      front.classList.remove('is-syncing');
    }
    /* Hand the view over to the copy. Leaving both up stacks two sets of rays
       and two dot grids, which is what made the rays flare on a pick. */
    main.current.classList.add('is-handed-off');
    for (const g of front ? [ghost, front] : [ghost]) {
      void g.offsetWidth; // start the exit from where the cards are now
      g.classList.add('is-leaving');
      g.querySelector('.stack')?.classList.add('is-exiting');
    }
    /* The copy comes down once the last folder is clear of the bottom edge, and
       not before the reader's folder has taken over from the picked card in it:
       on a slow line the reader comes later than that, and taking the copy down
       on the clock alone left an empty screen. */
    const span = Math.max(turn.settleMs, exitSpan(turn, leaving.length));
    const cleared = new Promise<void>((r) => setTimeout(r, span + 140));
    setPending(slug, from);
    void Promise.all([cleared, atMost(15000, whenTurned())]).then(() => {
      ghost.remove();
      front?.remove();
    });

    /* The turn waits for the settle to finish. The reader is pushed straight
       away — as soon as the frame that starts the exit is on screen — so its
       build (render, layout, the first raster: ~100ms on a slow machine) runs
       during the settle, under the leaving folders, whose slide and fade run on
       the compositor and don't wait for it. Pushed 90ms before the turn, as it
       was, that work landed on the turn's first frames and stalled them.

       It does wait for the folder's own pictures. They are nearly always in by
       now (warm, above, and the hover); if not, the picked card stands where it
       is until they are, rather than turning into an empty outline. */
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      router.push(`/${slug}`);
    };
    requestAnimationFrame(() => setTimeout(() => void art.then(go), 0));
  }

  /* The copy is built on the press, which lands ~100ms before the click, not
     kept in the page: kept up it doubled every folder's layers and was
     composited over the page on every hover frame. Its art is the same,
     already-decoded bitmaps as the page's, so it is drawn on its first frame. */
  function prime() {
    loadCovers();
    if (!busy.current && main.current && !ghostRef.current) ghostRef.current = makeGhost(main.current, 'ghost');
  }

  const n = BLOGS.length;

  return (
    <main ref={main} className="view view--home">
      {/* trimmed and scaled by --mshift / --mk (lib/fit.ts) so the stack fits the window height */}
      <div className="masthead">
        <div className="masthead__inner">
          <h1 className="masthead__word">Writes</h1>
          <div className="masthead__veil" aria-hidden="true" />
          <img
            className="masthead__logo"
            {...LOGO}
            alt="POP"
            fetchPriority="high"
          />
        </div>
      </div>

      <div className="stack">
        {BLOGS.map((b, i) => (
          <button
            key={b.slug}
            type="button"
            className="folder"
            data-theme={b.theme}
            data-slug={b.slug}
            aria-label={`${b.title} — ${b.readTime}`}
            style={
              {
                top: `calc(${(n - 1 - i) * 118.33}px * var(--s))`,
                '--z': n - i,
                // how far this folder rises while the front one is hovered (lib/fit.ts)
                '--behind-lift': i ? `var(--behind-lift-${i}, 0)` : 0,
              } as CSSProperties
            }
            onPointerEnter={() => void warmReader(b.slug, true)}
            onPointerDown={prime}
            onClick={(e) => choose(b.slug, e.currentTarget)}
          >
            {/* the default art only — the hover composite (cover dropped, darker band) is left off */}
            <CardArt slug={b.slug} hover={false} />
            <StickerLayer list={HOME_STICKERS[b.slug] ?? []} />
            {/* off until this card is the one picked */}
            <CardCover slug={b.slug} theme={b.theme} />
            {/* The heading, centred on the folder's tab. The description lives
                inside .folder__head — the heading's own shrink-wrapped box —
                so it starts on the heading's first letter wherever the
                centring puts it. Both fade up on hover. */}
            <div className="folder__tab">
              <div className="folder__head">
                <h2 className="folder__title">{b.title}</h2>
                <div className="folder__body">
                  <p className="folder__dek">{b.dek}</p>
                  <p className="folder__read">{b.readTime}</p>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </main>
  );
}

/* A copy of the home view to float over the reader while a pick plays out
   (the reader is another page, so the real one is about to unmount).

   It goes into the page straight away, in its warm state: on top, but at
   0.2% opacity — low enough to be invisible, but not 0, which the browser
   would skip drawing. Drawn, its folders' layers get rasterized now, so the
   moment it is shown it already has its art.

   Its SVG ids are renamed. The dashed border's shadow is masked by
   url(#stitch-even-…), and a copy carrying the same ids resolves that to the
   ORIGINAL's mask — which unmounts with the home page partway through the
   exit, leaving the copy's border pointing at nothing. */
/* The front layer: the copy's own box, masthead (for the stack's position,
   hidden) and stack, with only the folders that were in front of the pick in
   it. Cloned from the copy after it has been synced, so every folder carries
   the same lift, exit delay and distance, and runs the same exit. */
function makeFront(ghost: HTMLElement): HTMLElement {
  const front = ghost.cloneNode(false) as HTMLElement;
  front.classList.add('view--ghost-front', 'is-standby');
  front.classList.remove('is-warm');
  const masthead = ghost.querySelector('.masthead');
  if (masthead) front.appendChild(masthead.cloneNode(true));
  const stack = ghost.querySelector('.stack');
  if (stack) {
    const s = stack.cloneNode(false) as HTMLElement;
    stack.querySelectorAll('.folder.is-front').forEach((f) => s.appendChild(f.cloneNode(true)));
    front.appendChild(s);
  }
  renameIds(front, 'ghost-front');
  document.body.appendChild(front);
  return front;
}

/* gives each card's cover (Card.tsx: CardCover) its real source; a no-op
   for the ones already filled */
function loadCovers() {
  document.querySelectorAll<HTMLImageElement>('img.folder__cover-art[data-src]').forEach((img) => {
    img.sizes = img.dataset.sizes ?? '';
    img.srcset = img.dataset.srcset ?? '';
    img.src = img.dataset.src!;
    img.removeAttribute('data-src');
    void img.decode?.().catch(() => {});
  });
}

function makeGhost(from: HTMLElement, suffix: string): HTMLElement {
  const ghost = from.cloneNode(true) as HTMLElement;
  ghost.classList.add('view--ghost', 'is-warm');
  ghost.classList.remove('is-handed-off', 'is-leaving');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;

  renameIds(ghost, suffix);

  document.body.appendChild(ghost);
  return ghost;
}

/* Copies carry the page's SVG ids (the dashed border's mask). Renamed, so each
   copy's references resolve to its own defs, not the original's. */
function renameIds(root: HTMLElement, suffix: string) {
  const renamed = new Map<string, string>();
  root.querySelectorAll<Element>('[id]').forEach((el) => {
    const next = `${el.id}-${suffix}`;
    renamed.set(el.id, next);
    el.id = next;
  });
  if (renamed.size) {
    root.querySelectorAll<Element>('[mask],[fill],[filter],[clip-path],[stroke]').forEach((el) => {
      for (const attr of ['mask', 'fill', 'filter', 'clip-path', 'stroke']) {
        const v = el.getAttribute(attr);
        const m = v?.match(/^url\(#(.+)\)$/);
        if (m && renamed.has(m[1])) el.setAttribute(attr, `url(#${renamed.get(m[1])})`);
      }
    });
  }

}
