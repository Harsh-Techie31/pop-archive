/* How much wider the reader's folder is than the Figma frame it was drawn
   from, in design px. It all grows to the LEFT: the spine (the fold the cover
   opens from) is this much further left, so the body, the cover, the paper and
   the open sheet are this much wider while the tab and the paper's right edge
   stay put, and the strip of opened cover showing on the left is this much
   thinner.

   The folder is this wide for the whole open, flip included. The flip starts
   from the home card, which keeps the frame's shape, so the card's art is
   stretched to the wide folder and the folder squeezed back to the card at
   the flip's first frame: that frame is the card to the pixel, and the squeeze
   eases off as it turns (components/ReaderShell.tsx, spin). Set on the reader
   as --widen, so the CSS reads the same number. */
export const READER_WIDEN = 200;

const BODY = 961.78; // the frame's folder body, fold to tab
const COVER = 880.32; // and its cover, fold to free edge

/* the card's art drawn on the wide body: everything in it, tab included, is
   this much wider than on the card */
export const FOLD_STRETCH = (BODY + READER_WIDEN) / BODY;
/* the cover art drawn on the wide cover */
export const COVER_STRETCH = (COVER + READER_WIDEN) / COVER;
/* the tab label's ink centre, stage x on the frame (globals.css, .sheet__tab) */
export const TAB_LABEL_X = 932.226;
