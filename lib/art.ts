import type { StickerSpot } from './content';

/* The folder artwork, from the Figma hand-off.
   panel / fold are the hand-off SVGs flattened to WebP at 1×, 1.5× and 2× by
   Chrome itself (same pixels). The SVGs carried a 2731 × 4096 grain bitmap plus
   masks, blurs and a colour-burn blend, so every redraw at a new size cost
   25–275ms and ~45MB of decoded memory each; a plain bitmap costs neither.
   The source SVGs stay in public/assets/folder to re-export from.
   panel        the folder with its tab — the closed card
   hover        the designer's composite: cover dropped a little, paper in the gap
   flap         the front cover on its own, in the card's own orientation
   cover        the same cover as the designer's new export, drawn in the
                settled orientation: 880.32 × 1483.43 design px (2666 × 4490,
                i.e. 3.027×), which is the box the settle frame puts it in
   coverFlat    the very same flap, turned a quarter back into the CARD's
                orientation (fold along the bottom). It is cut from `cover`'s
                own pixels — content box x 2.16→1777.49, y 26.21→3017.48,
                turned 90° counter-clockwise onto 1443.43 × 880.32 — so the
                flap that fades on over the picked card and the one the reader
                turns are one texture and one outline, and nothing changes at
                the handover. Neither carries a baked border: the flap's one
                thread is drawn over both (components/Stitch.tsx, CoverStitch),
                and both have square fold corners.
   The green set is the orange one recoloured (scripts aren't kept; see README). */
export const CARD_W = 1443.43; // the panel itself, design px
export const CARD_H = 961.78;

/* fold: the same panel with its bottom edge — the fold — square-cornered. A
   folded edge has no radius; the reader turns this one, under a cover whose
   fold corners are square too, so the two meet as one hard corner. */
export type CardArtSet = { base: string; hover: string; flap: string; cover: string; coverFlat: string; fold: string };

export const CARD_ART: Record<string, CardArtSet> = {
  'motion-to-code': {
    base: '/assets/folder/panel-blue-2888.webp',
    hover: '/assets/folder/panel-blue-hover.svg',
    flap: '/assets/folder/flap-blue.svg',
    cover: '/assets/folder/flap-reader-blue.webp',
    coverFlat: '/assets/folder/flap-card-blue.webp',
    fold: '/assets/folder/panel-blue-fold-2888.webp',
  },
  'figma-ui-to-code': {
    base: '/assets/folder/panel-orange-2888.webp',
    hover: '/assets/folder/panel-orange-hover.svg',
    flap: '/assets/folder/flap-orange.svg',
    cover: '/assets/folder/flap-reader-orange.webp',
    coverFlat: '/assets/folder/flap-card-orange.webp',
    fold: '/assets/folder/panel-orange-fold-2888.webp',
  },
  'ai-image-catalogue-cleaning': {
    base: '/assets/folder/panel-green-2888.webp',
    hover: '/assets/folder/panel-green-hover.svg',
    flap: '/assets/folder/flap-green.svg',
    cover: '/assets/folder/flap-reader-green.webp',
    coverFlat: '/assets/folder/flap-card-green.webp',
    fold: '/assets/folder/panel-green-fold-2888.webp',
  },
};

export function cardArt(slug: string): CardArtSet {
  return CARD_ART[slug] ?? CARD_ART['motion-to-code'];
}

/* the flattened art's three widths, for srcset — a phone takes the 1444 */
const RASTER_WIDTHS = [1444, 2166, 2888];
export function artSrcSet(src: string): string | undefined {
  const m = src.match(/^(.*)-2888\.webp$/);
  return m ? RASTER_WIDTHS.map((w) => `${m[1]}-${w}.webp ${w}w`).join(', ') : undefined;
}

/* how wide the art is drawn: the home card is 1428 of 1512, the reader's turned
   folder 1443.43 of 1512 (95.46%). Kept just under that: rounded up to 96vw it
   came to 1452 on a 1512 window, past the 1444 file, and the browser took the
   2166 one, nearly three times the download, for 8px. */
export const ART_SIZES = '95.4vw';

/* The reader's cover: 1090 of 1512 wide, so a 1x screen takes the small file
   (cut from the full one, a third of the download). */
export const COVER_SIZES = '72vw';
export const coverSrcSet = (src: string) => `${src.replace(/\.webp$/, '-1092.webp')} 1092w, ${src} 1792w`;

/* Under this width the reader is a single column with no folder to turn
   (globals.css), so the turn's art is swapped for a 1px gif there and never
   downloaded. */
export const NARROW = '(max-width: 900px)';
export const BLANK_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/* Every export pads its canvas differently for its shadow, so this carries the
   canvas size and where the panel sits in it — that keeps the default and the
   hover on the same spot to the pixel.   [canvas w, canvas h, panel x, panel y] */
export const ART_BOX: Record<string, [number, number, number, number]> = {
  /* the three panels are the "New folder images" exports, repacked WebP-backed:
     one 1444 × 962 canvas with the panel at 0 / 0 and no shadow padding, the
     same in all three colours. The stitching in them is a real vector path at
     40% with a blur and a drop shadow, not baked into the bitmap. */
  '/assets/folder/panel-blue-2888.webp': [1444, 962, 0, 0],
  '/assets/folder/panel-blue-fold-2888.webp': [1444, 962, 0, 0],
  '/assets/folder/panel-orange-2888.webp': [1444, 962, 0, 0],
  '/assets/folder/panel-orange-fold-2888.webp': [1444, 962, 0, 0],
  '/assets/folder/panel-green-2888.webp': [1444, 962, 0, 0],
  '/assets/folder/panel-green-fold-2888.webp': [1444, 962, 0, 0],
  '/assets/folder/panel-blue-hover.svg': [1489, 989, 20, 19],
  '/assets/folder/panel-orange-hover.svg': [1484, 962, 20, 0],
  '/assets/folder/panel-green-hover.svg': [1484, 962, 20, 0],
};

/* Where the flat cover sits on the card, in panel units [y, width, height].

   The same box for all three, and an exact one: the cover's fold IS the
   panel's bottom edge, so its bottom is the panel's bottom (961.78), its two
   sides are the panel's sides (0 → 1443.43), and it is 880.32 deep, which puts
   its free edge at 961.78 − 880.32 = 81.46. Turned a quarter round, that is
   the reader cover's box to the unit (x 0 → 880.32, y 0 → 1443.43), so the
   card that starts the turn and the folder it ends as are the same shape.
   (The exports were nudged per colour by up to a unit either way — orange
   0.97 short of the fold and 0.73 narrow, blue 0.67 past it and 0.39 wide —
   which is what kept the two fold corners from sitting on each other.) */
const COVER_FLAT: [number, number, number] = [961.78 - 880.32, 1443.43, 880.32];
export const COVER_FLAT_BOX: Record<string, [number, number, number]> = {
  orange: COVER_FLAT,
  green: COVER_FLAT,
  blue: COVER_FLAT,
};

export function coverFlatBox(theme: string): [number, number, number] {
  return COVER_FLAT_BOX[theme] ?? COVER_FLAT_BOX.orange;
}

/* Sticker placement, in design px on the 1443.43 × 961.78 panel. The PNGs carry
   their own tilt, so only position and width come from the Figma slot. */
export const STICKER = {
  bloom: '/assets/stickers/bloom.webp',
  figma: '/assets/stickers/figma.webp',
  motion: '/assets/stickers/motion.webp',
  arc: '/assets/stickers/arc.webp',
  clip: '/assets/stickers/clip.webp',
  /* made from the official marks (via dashboardicons.com): die-cut white border, creases, tilt */
  n8n: '/assets/stickers/n8n.webp',
  gemini: '/assets/stickers/gemini.webp',
} as const;

export const HOME_STICKERS: Record<string, StickerSpot[]> = {
  'ai-image-catalogue-cleaning': [
    { src: STICKER.bloom, x: 764, y: 200, w: 196 },
    { src: STICKER.n8n, x: 983, y: 160, w: 218 },
    { src: STICKER.gemini, x: 1231, y: 218, w: 160 },
  ],
  'motion-to-code': [
    { src: STICKER.motion, x: 721, y: 194, w: 171 },
    { src: STICKER.figma, x: 980, y: 151, w: 144 },
    { src: STICKER.bloom, x: 1143, y: 230, w: 215 },
  ],
  'figma-ui-to-code': [
    { src: STICKER.figma, x: 809, y: 214, w: 143 },
    { src: STICKER.arc, x: 990, y: 148, w: 152 },
    { src: STICKER.bloom, x: 1179, y: 234, w: 210 },
  ],
};

/* …and on the small card in the end section: design px on 711.5 × 474.07, the
   same shape as the big card, scaled down */
export const END_CARD_BOX: [number, number] = [711.539, 474.07];

export const END_STICKERS: StickerSpot[] = [
  { src: STICKER.figma, x: 98.57, y: 136.29, w: 131.99 },
  { src: STICKER.arc, x: 283.18, y: 184.27, w: 145.19 },
  { src: STICKER.bloom, x: 435.2, y: 145.03, w: 212.62 },
];

/* blogs whose end card wears its own stickers instead of END_STICKERS */
export const END_STICKERS_BY_SLUG: Record<string, StickerSpot[]> = {
  'ai-image-catalogue-cleaning': [
    { src: STICKER.n8n, x: 78, y: 169.29, w: 190 },
    { src: STICKER.gemini, x: 292, y: 137.29, w: 138 },
    { src: STICKER.bloom, x: 448, y: 147.29, w: 205 },
  ],
};
