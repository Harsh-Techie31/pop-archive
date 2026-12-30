/* Handing a pick from one page to the next.

   Choosing a folder (or the next-blog card) records where that card sits on
   screen and navigates. The reader page picks it up on mount and turns its open
   folder out of exactly that box. A direct visit has nothing pending, so the
   page just appears.

   Timings are the zip/Figma brief's. */

export const SPIN_MS = 620; // the turn, 0° → 90° — the default; the panel's wins

/* The turn is an ease-out, so it leaves at speed and settles: the folder is
   already moving when you let go of the click. The curve it had before,
   cubic-bezier(.33,0,.15,1), was an ease-in-out and put its peak speed a
   quarter of the way in — a lurch mid-turn, which is what read as jitter.

   The one after that, cubic-bezier(.22,.61,.36,1) over 900ms, had the opposite
   fault: it is 86.8% of the way round at the halfway mark, so 78 of the 90
   degrees happened in the first 450ms and the last 12 crawled. You saw it
   settle at about half a second and the rest was dead time.

   This curve's initial slope is .66/.33 = 2.0, so peak angular velocity is
   twice the mean rather than 2.77x — the energy is spread across the move
   instead of being dumped into the first 150ms — and its final slope is zero,
   so it settles rather than stops. Over 620ms that puts the folder's far
   corner (867px from the middle) at about 73px per frame at its quickest,
   7.6% of the folder's own width: visible as motion, not as a strobe. */
export const SPIN_EASE = 'cubic-bezier(.22,.61,.36,1)';
/* (now the quad-out again, at 620ms rather than 900: the turn's real timings
   and the reasoning for them live in lib/turnVars.ts) */

/* The folder opens in three beats once it has been picked:
     1. it turns 0° → 90° (SPIN_MS) and the cover fades in over it, so by the
        time the folder settles the cover is already there
     2. it sits (holdMs in lib/turnVars.ts) — the beat that makes the opening read as a
        deliberate act rather than one continuous slide
     3. the cover swings off its fold (openMs) and the document is under it

   This used to run the other way round — the cover lifted first, in the card's
   own orientation, and only then did the folder turn. It was switched off
   because at that point the fold sits far below the viewport, so swinging the
   cover about it swept the whole screen and read as a wall rising. After the
   turn the fold is a vertical line on the folder itself, so the same rotation
   now opens sideways, which is what it should have been. */
export const FLAP_FADE_MS = 280; // the cover fading in, inside beat one
export const FLAP_FADE_DELAY = 280; // …starting 45% of the way through the turn,
                                    // so it lands 60ms before the folder settles
/* The hold and the cover's swing now live in lib/turnVars.ts (holdMs, openMs)
   with the rest of the open's timings, so the Selection panel can tune them. */

export const REVEAL_START = 220; // header letters begin, measured from the turn's start
export const REVEAL_SPAN = 420; // left to right across the line
export const REVEAL_DUR = 260; // one letter, broken to whole

export type Rect = { left: number; top: number; width: number; height: number };
/* `at` is when the pick happened, so the reader can start the turn exactly when
   the settle ends however long its own mount and first layout took */
export type Handover = { rect: Rect; at: number };
type Pending = { slug: string } & Handover;

let pending: Pending | null = null;

/* The home page's copy stands in for the picked card until the reader's folder
   takes over from it, however long the reader took to arrive. */
let turned: Promise<void> = Promise.resolve();
let turnBegan = () => {};
export const whenTurned = () => turned;
export const markTurned = () => turnBegan();

export function setPending(slug: string, r: DOMRect) {
  turned = new Promise((r) => (turnBegan = r));
  pending = {
    slug,
    rect: { left: r.left, top: r.top, width: r.width, height: r.height },
    at: performance.now(),
  };
}

/* read without consuming (safe to call during render) */
export function peekPending(slug: string): Handover | null {
  return pending && pending.slug === slug ? { rect: pending.rect, at: pending.at } : null;
}

export function clearPending() {
  pending = null;
}

export function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
