/* The dashed border's parameters — Figma's stroke + effects panel, one field
   for one field.

   These defaults MUST match the --stitch-* values in app/globals.css. They are
   what the tuner opens on and what "Reset" returns to; globals.css is what the
   site actually renders. Settle on numbers in the tuner, press Copy CSS, paste
   over the block in globals.css, then update these to match. */
export type StitchVars = {
  /* stroke */
  weight: number;         // px
  opacity: number;        // 1–100 %
  /* effects — layer blur */
  blur: number;           // px, 0 = off
  /* effects — drop shadow */
  shadowX: number;        // px
  shadowY: number;        // px
  shadowBlur: number;     // px
  shadowSpread: number;   // px
  shadowOpacity: number;
  shadowEven: number;     // 0-100, how much to even the shadow across the fill gradient  // 1–100 %
  /* Colour is per folder (STITCH_COLOURS in lib/stitch.ts). These two are the
     dev panel trying one colour on all three; null means leave each folder
     with its own. */
  colorOverride: string | null;
  shadowColorOverride: string | null;
};

export const STITCH_DEFAULTS: StitchVars = {
  weight: 1.4,
  opacity: 100,
  blur: 0,
  shadowX: 0,
  shadowY: -1.01,
  shadowBlur: 0,
  shadowSpread: 0,
  shadowOpacity: 60,
  shadowEven: 5.6,
  colorOverride: null,
  shadowColorOverride: null,
};

/* A filter of blur(0px) still costs the element its own composited,
   resolution-capped layer — the thing that washed the stitch out on a wide
   window — so zero has to be the keyword `none`, not a zero-radius blur. */
const blurFilter = (px: number) => (px > 0 ? `blur(${px}px)` : 'none');

/* variable name → value, for both the live tuner and the CSS it writes out.
   A null means "remove this variable", not "set it to nothing" — the colour
   overrides have to disappear for each folder's own colour to come back. */
export function stitchCssVars(v: StitchVars): Record<string, string | null> {
  return {
    '--stitch-weight': String(v.weight),
    '--stitch-opacity': String(v.opacity / 100),
    '--stitch-filter': blurFilter(v.blur),
    '--stitch-shadow-x': String(v.shadowX),
    '--stitch-shadow-y': String(v.shadowY),
    '--stitch-shadow-spread': String(v.shadowSpread),
    '--stitch-shadow-opacity': String(v.shadowOpacity / 100),
    '--stitch-shadow-even': String(v.shadowEven / 100),
    '--stitch-color-override': v.colorOverride,
    '--stitch-shadow-color-override': v.shadowColorOverride,
    '--stitch-shadow-filter': blurFilter(v.shadowBlur),
  };
}

/* the paste-ready block for globals.css */
export function stitchCssText(v: StitchVars): string {
  const vars = Object.fromEntries(
    Object.entries(stitchCssVars(v)).filter(([, val]) => val !== null),
  ) as Record<string, string>;
  const note: Record<string, string> = {
    '--stitch-weight': 'stroke weight, px',
    '--stitch-opacity': `stroke opacity — ${v.opacity}%`,
    '--stitch-filter': v.blur > 0 ? `layer blur ${v.blur}px` : 'layer blur off',
    '--stitch-shadow-x': 'drop shadow X, px',
    '--stitch-shadow-y': 'drop shadow Y, px',
    '--stitch-shadow-spread': 'drop shadow spread, px',
    '--stitch-shadow-opacity': `drop shadow opacity — ${v.shadowOpacity}%`,
    '--stitch-color-override': 'OVERRIDES every folder\'s own thread colour',
    '--stitch-shadow-color-override': 'OVERRIDES every folder\'s own shadow colour',
    '--stitch-shadow-filter': v.shadowBlur > 0 ? `shadow blur ${v.shadowBlur}px` : 'shadow blur off',
  };
  const w = Math.max(...Object.keys(vars).map((k) => k.length));
  return Object.entries(vars)
    .map(([k, val]) => {
      const line = `  ${k}:${val};`;
      const n = note[k];
      return n ? `${line.padEnd(w + 10)}/* ${n} */` : line;
    })
    .join('\n') +
    (v.colorOverride === null && v.shadowColorOverride === null
      ? '\n  /* colours are per folder — STITCH_COLOURS in lib/stitch.ts */'
      : '');
}
