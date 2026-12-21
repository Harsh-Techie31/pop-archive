/* Page fit, run before first paint (inline in <head>) and again on every resize.

   --s           design px → real px. The design is drawn at 1512 wide.
   --mshift      design px trimmed off the empty space above the logo
   --mk          scale for the logo + "Archive" masthead
   --mh          the masthead's height in design px (where the folder stack starts)
   --front-lift  how far (design px) the front folder rises on hover

   At rest the home page keeps the earlier layout: the Figma masthead, lifted
   40 design px per folder past two. On a short window the stack may show at
   most 20% more of the front folder than that layout did — the masthead gives
   up the space, first the empty band above the logo, then by scaling down.

   On hover, the front folder rises until FRONT_CONTENT of it is on screen,
   never less than the Figma 57.71. The folders behind rise with it so each
   keeps a STRIP showing (its title), never over "Archive". If the window is
   too short for both, the front folder shows less (down to FRONT_MIN, its
   text), then the strips get thinner (down to STRIP_MIN).

   --behind-lift-1, -2, …  how far the folder 1, 2, … places behind the front
                           one rises while the front one is hovered

   Self-contained on purpose: it's stringified into the inline <head> script. */
export function fitPage(folders: number) {
  var root = document.documentElement;
  var s = root.clientWidth / 1512;
  /* the root's clientHeight, not innerHeight: on phones innerHeight changes as
     the address bar slides away mid-scroll, and every change here restyles the
     whole page. clientHeight is the small viewport, the 100svh home uses. */
  var h = Math.max(root.clientHeight || window.innerHeight, 620); // .view--home has min-height 620
  /* a write to :root restyles everything under it, so only write real changes */
  function put(name: string, value: number) {
    var v = String(value);
    if (root.style.getPropertyValue(name) !== v) root.style.setProperty(name, v);
  }
  var MASTHEAD = 497.38; // Figma masthead height
  var TRIMMABLE = 70; // empty band above the logo we can give up
  var INK_BOTTOM = 418.06; // bottom of the "Archive" line box in the masthead
  var HOVER_GAP = 72; // a hovered back folder lifts 57.71, plus a little air
  var GAP = 118.33; // between folders
  // The landing folders carry 42 design px of air each side (--pad), so a card
  // is 1428 wide and 951.53 tall rather than 1512 × 1007.5. Everything laid
  // over the art is a % of the card, so the heights below follow that ratio.
  var PAD = 42;
  var CARD = (1512 - 2 * PAD) / 1512; // 0.94444
  // how much of the front folder shows on hover: the top 70% of the ~480 that
  // fits its heading, summary and stickers on the panel art — the text, and
  // the top of the stickers
  var FRONT_CONTENT = 336 * CARD;
  var LIFT = 57.71; // Figma hover lift
  var GROW = 0.2; // the stack may show at most 20% more than the earlier layout
  // a folder behind the hovered front one keeps its whole heading showing: the
  // heading box is 26.4 of padding + a 48 line box, so 76 clears its descenders
  var STRIP = 76;
  var STRIP_MIN = 56; // …or most of it, on very short windows
  // the hovered front folder always shows its summary and read time: the
  // description starts 127 down (26.5 + 48 + 52.5) and the read time ends at
  // 218.6 where the summary takes two lines at 656 wide, so 230 covers both
  var FRONT_MIN = 230;

  // the earlier layout
  var shift = Math.min(TRIMMABLE, 40 * Math.max(0, folders - 2));
  var k = 1;
  var stack = (folders - 1) * GAP;
  var visible = h / s - (MASTHEAD - shift) - stack; // front folder on screen at rest

  // only grow when the front folder's content doesn't already fit at rest
  var extra = Math.max(0, Math.min(GROW * visible, FRONT_CONTENT - LIFT - visible));
  var mh = MASTHEAD - shift;
  if (extra > 0) {
    var target = mh - extra;
    shift = Math.min(TRIMMABLE, MASTHEAD - target);
    var T = MASTHEAD - shift; // trimmed masthead height at k = 1
    var I = INK_BOTTOM - shift; // "Archive" bottom at k = 1
    // masthead height at scale k is max(T·k, I·k + HOVER_GAP); solve it for `target`
    k = target / T;
    if (T * k < I * k + HOVER_GAP) k = (target - HOVER_GAP) / I;
    k = Math.min(1, k);
    mh = Math.max(T * k, I * k + HOVER_GAP);
    visible = h / s - mh - stack;
  }

  // ── hovering the front folder: it rises, and the folders behind rise with it
  //    so each keeps a strip (its title) showing above the next one
  var D = h / s; // window height in design px
  var frontRest = mh + stack; // front folder's top at rest
  var ceiling = (INK_BOTTOM - shift) * k + 4; // folders never rise over "Archive"
  var behind = folders - 1;
  var front = Math.max(LIFT, FRONT_CONTENT - visible); // its lift, before sharing room
  var frontTop = frontRest - front;
  var strip = behind ? Math.min(STRIP, (frontTop - ceiling) / behind) : STRIP;
  if (strip < STRIP) {
    // not enough room: the front folder shows less, down to just its text…
    frontTop = Math.min(ceiling + behind * STRIP, D - FRONT_MIN);
    frontTop = Math.max(frontTop, frontRest - front); // …never more than it would have
    strip = Math.max(STRIP_MIN, Math.min(STRIP, (frontTop - ceiling) / behind));
    frontTop = Math.max(frontTop, ceiling + behind * strip);
  }
  var frontLift = Math.max(LIFT, frontRest - frontTop);
  frontTop = frontRest - frontLift;

  put('--s', s);
  put('--mshift', shift);
  put('--mk', k);
  put('--mh', mh);
  put('--front-lift', frontLift);
  // folder d places behind the front (d = 1 … folders-1): how far it rises
  for (var d = 1; d < folders; d++) {
    var rest = frontRest - d * GAP;
    var want = frontTop - d * strip;
    put('--behind-lift-' + d, Math.max(0, rest - want));
  }
}

export const fitScript = (folders: number) => `(${fitPage.toString()})(${folders});`;
