/* The numbers behind selecting a folder, in one place so the panel in
   components/TurnTuner.tsx and the turn itself can't drift apart.

   The sequence has two parts:

     1. the settle — the folders that weren't picked run down and off the
        bottom edge, and the dot grid, the rays and the masthead fade out,
        leaving a plain #171717 (--ink, which the body already is). The folder
        that WAS picked does not move and is not swapped: the same card, the
        same artwork, exactly where it was.
     2. the turn — that folder rotates about its own middle and settles into
        the reader's box.

   Everything here is in design px against the 1512-wide frame, or in degrees,
   or in ms. Lengths are multiplied by --s at the point of use, so a nudge means
   the same thing at every window width. */

export type Ease = [number, number, number, number];

export type TurnVars = {
  /* part one */
  settleMs: number; // when the turn begins, measured from the click
  exitMs: number; // one folder's own run down and off the bottom edge
  exitStaggerMs: number; // the gap between one leaving and the next
  fadeMs: number; // the grid, rays and masthead going
  swapMs: number; // the chosen card's stickers out and its cover on

  /* part two */
  rotateDeg: number; // how far it turns. 90 = a quarter, clockwise as seen
  rotateMs: number;
  ease: Ease; // default is an ease-out

  /* part three — the cover */
  holdMs: number; // sitting at 90° before the cover opens
  openMs: number; // the cover swinging off its fold

  /* where it is as the turn begins — design px from the card's own spot, which
     is wherever that folder was sitting when it was picked */
  startX: number;
  startY: number;
  startScale: number;

  /* and where it ends up — design px from the Figma landing (2474:2157), i.e.
     472.43 / 275.87 with the folder 961.78 × 1443.43 */
  endX: number;
  endY: number;
  endScale: number;
};

/* The whole open, click to document, is settle + turn + hold + cover — see
   totalMs(). The hold at 90° used to be 600ms, a dead beat between the turn
   landing and the cover opening; it is gone, so the cover swings off the moment
   the folder settles. Everything else is as it was. The panel's "Whole open"
   rescales every number here at once, keeping their proportions. */
export const TURN_DEFAULTS: TurnVars = {
  /* The pause between the click and the turn: the picked card holds exactly
     still (no movement at all) while the other two leave and the background
     fades, and the turn waits for both of those to finish before it starts.
     300ms is that window. */
  settleMs: 300,
  /* The folders that weren't picked slide down and out through the bottom
     edge, in a shuffled order, 50ms apart, so the last of two is clear right
     as the 300ms settle ends — they finish inside it, not past it, so the
     turn never starts while one is still falling. */
  exitMs: 250,
  exitStaggerMs: 50,
  /* the POP masthead and the rays: 300ms, ease-out (--fade-ease), landing
     together with the exit as the settle ends */
  fadeMs: 300,
  /* the cover comes on over the picked card, done 60ms before the turn */
  swapMs: 240,
  rotateDeg: 90,
  rotateMs: 620,
  /* A true ease-out: it leaves at its top speed (2.77x the mean) and spends the
     rest of the 620ms slowing, landing at zero. The curve before, (.33,.66,.4,1),
     launched at only 2x and carried its speed further into the turn, so after
     the pause it read as a push rather than a release. Half the turn is done
     in the first 22% (135ms); the last 10° take the final 200ms. */
  ease: [0.22, 0.61, 0.36, 1],
  holdMs: 0,
  openMs: 760,
  startX: 0,
  startY: 0,
  startScale: 1,
  endX: 0,
  endY: 0,
  endScale: 1,
};

/* click to the document being fully uncovered */
export const totalMs = (v: TurnVars) => v.settleMs + v.rotateMs + v.holdMs + v.openMs;

/* Every duration in the set, rescaled so totalMs() comes to `total`. The ones
   that run alongside the main line (exit, stagger, fade, swap) scale by the
   same factor so they keep their place in it. */
const MS_KEYS = [
  'settleMs',
  'exitMs',
  'exitStaggerMs',
  'fadeMs',
  'swapMs',
  'rotateMs',
  'holdMs',
  'openMs',
] as const;
export function scaleToTotal(v: TurnVars, total: number): TurnVars {
  const now = totalMs(v);
  const k = now > 0 ? Math.max(0, total) / now : 1;
  const next = { ...v };
  for (const key of MS_KEYS) next[key] = Math.round(v[key] * k);
  // rounding can leave it a ms or two off; the turn takes up the difference
  next.rotateMs = Math.max(0, next.rotateMs + Math.round(total) - totalMs(next));
  return next;
}

/* The header's letter-by-letter reveal was timed against a 620ms turn; it
   stretches or shrinks with the turn so it still lands as the folder does. */
export const REVEAL_BASE_TURN_MS = 620;
export const revealScale = (v: TurnVars) => v.rotateMs / REVEAL_BASE_TURN_MS;

/* A few curves worth having to hand, all ease-outs unless said otherwise. */
export const EASE_PRESETS: { name: string; value: Ease; note: string }[] = [
  { name: 'Quad out (default)', value: [0.22, 0.61, 0.36, 1], note: 'leaves at 2.77× mean, lands at zero' },
  { name: 'Settle', value: [0.33, 0.66, 0.4, 1], note: 'gentler launch, 2.0× mean' },
  { name: 'Expo out', value: [0.16, 1, 0.3, 1], note: 'nearly all of it in the first third' },
  { name: 'Soft out', value: [0.4, 0, 0.2, 1], note: 'eased both ends, not a true out' },
  { name: 'Linear', value: [0, 0, 1, 1], note: 'no easing at all — for checking frames' },
];

export const easeCss = (e: Ease) => `cubic-bezier(${e.map((n) => +n.toFixed(3)).join(',')})`;

/* ── where the panel's values live ───────────────────────────────────
   One key in localStorage, stamped with the defaults so a stale set is thrown
   away rather than silently overriding a number that has since moved. */
const KEY = 'pop-turn-vars';
const SIG = JSON.stringify(TURN_DEFAULTS);

export function readTurnVars(): TurnVars {
  if (typeof window === 'undefined') return TURN_DEFAULTS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return TURN_DEFAULTS;
    const saved = JSON.parse(raw) as { sig?: string; vars?: Partial<TurnVars> };
    if (saved.sig !== SIG || !saved.vars) return TURN_DEFAULTS;
    return { ...TURN_DEFAULTS, ...saved.vars };
  } catch {
    return TURN_DEFAULTS;
  }
}

export function writeTurnVars(vars: TurnVars) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ sig: SIG, vars }));
  } catch {
    /* private mode, a full disk — the panel still works for this page */
  }
}

export function clearTurnVars() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}

/* The settle's numbers are needed as CSS, because the exit and the fade are
   transitions in the stylesheet rather than animations in script. */
export function settleCssVars(v: TurnVars): Record<string, string> {
  return {
    '--settle-ms': `${v.settleMs}ms`,
    '--exit-ms': `${v.exitMs}ms`,
    '--fade-ms': `${v.fadeMs}ms`,
    '--swap-ms': `${v.swapMs}ms`,
  };
}

/* When the last folder is clear of the bottom edge, for `count` folders in the
   stack — the chosen one doesn't leave, so it isn't counted. */
export function exitSpan(v: TurnVars, count: number): number {
  return v.exitMs + Math.max(0, count - 1) * v.exitStaggerMs;
}

/* paste-ready, for when a set of values is settled on */
export function turnCssText(v: TurnVars): string {
  return [
    `/* total, click → open: ${totalMs(v)}ms */`,
    ``,
    `/* selection — settle */`,
    `--settle-ms:${v.settleMs}ms;`,
    `--exit-ms:${v.exitMs}ms;`,
    `exit-stagger:${v.exitStaggerMs}ms;`,
    `--fade-ms:${v.fadeMs}ms;`,
    `--swap-ms:${v.swapMs}ms;`,
    ``,
    `/* selection — turn */`,
    `rotate:${v.rotateDeg}deg;`,
    `duration:${v.rotateMs}ms;`,
    `easing:${easeCss(v.ease)};`,
    ``,
    `/* cover */`,
    `hold:${v.holdMs}ms;`,
    `open:${v.openMs}ms;`,
    ``,
    `from:${v.startX} / ${v.startY} @ ${v.startScale}× (card's own spot)`,
    `to:${v.endX} / ${v.endY} @ ${v.endScale}× (Figma landing 472.43 / 275.87)`,
    ``,
    `/* paste over TURN_DEFAULTS' timings in lib/turnVars.ts to ship them */`,
    `settleMs: ${v.settleMs}, exitMs: ${v.exitMs}, exitStaggerMs: ${v.exitStaggerMs},`,
    `fadeMs: ${v.fadeMs}, swapMs: ${v.swapMs}, rotateMs: ${v.rotateMs},`,
    `holdMs: ${v.holdMs}, openMs: ${v.openMs},`,
  ].join('\n');
}
