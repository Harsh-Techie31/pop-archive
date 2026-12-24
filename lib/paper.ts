import { READER_WIDEN } from './reader';

/* The article paper, off "Aritcle page.svg" (paper-local design px, 843.045
   wide, the folder's own scale).

   Edges: torn off a perforated pad, top and bottom, as a fine zigzag — a tooth
   every 5.967, 4.1 deep. The top's tips are on y 0, the bottom's on the
   paper's last line; the sides are straight.

   Punch holes: cut clean through, so the folder shows in them. Each of the
   design's 17 is its own ragged punch, kept as drawn (centred on 0 0 here) and
   used in turn; on a longer article the run starts over. Centres on x 36.01,
   the first at y 66.43, the next at 184.62 and every 118.75 after that.

   The margin rule: 3-long dashes every 6.016 on x 70.358, from 4.8 to 3.9 off
   the bottom, #9E9E9E at 30% with a 1px shadow to its left. */
// the frame's 843.045, widened with the reader (lib/reader.ts)
export const PAPER_W = 843.045 + READER_WIDEN;
export const TOOTH = { pitch: 5.9675, depth: 4.105, phase: 5.05 };
export const HOLE_X = 36.01;
export const HOLE_Y0 = 66.43;
export const HOLE_Y1 = 184.62;
export const HOLE_PITCH = 118.75;
export const HOLE_R = 10.4;
export const MARGIN_X = 70.358;

export const HOLES: string[] = [
  'M-2.38-9.68L-4.69-9.11L-5.36-7.73L-6.88-7.70L-7.25-6.26L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.10L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.10L-5.36-7.72L-6.88-7.70L-7.25-6.25L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.10L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.35L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.11L-5.36-7.73L-6.88-7.70L-7.25-6.25L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.11L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.11L-5.36-7.73L-6.88-7.70L-7.25-6.25L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.10L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.11L-5.36-7.73L-6.88-7.70L-7.25-6.26L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.10L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.11L-5.36-7.73L-6.88-7.70L-7.25-6.25L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.11L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.80L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.11L-5.36-7.73L-6.88-7.70L-7.25-6.25L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.11L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.10L-5.36-7.72L-6.88-7.70L-7.25-6.25L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.11L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.35L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.67L-4.69-9.11L-5.36-7.73L-6.88-7.69L-7.25-6.25L-8.45-5.61L-8.54-4.19L-9.63-3.29L-9.36-1.50L-10.39 0.11L-9.86 1.76L-9.57 3.42L-9.01 5.06L-7.87 6.36L-7.00 7.24L-6.14 8.13L-4.57 8.42L-3.46 9.61L-1.79 10.17L-0.01 10.15L1.62 9.37L3.49 9.81L4.47 9.11L5.40 8.44L6.72 7.58L8.09 6.67L8.50 5.27L9.59 4.32L9.84 3.26L9.88 2.21L9.62 1.12L10.39 0.06L8.98-2.09L8.92-4.53L8.23-6.10L7.14-7.36L6.04-7.37L5.73-8.29L4.71-8.25L4.12-8.94L3.25-9.10L2.50-9.61L1.17-9.13L-0.05-10.17L-2.38-9.67Z',
  'M-2.38-9.68L-4.69-9.10L-5.36-7.72L-6.88-7.70L-7.25-6.25L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.11L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.35L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.11L-5.36-7.72L-6.88-7.69L-7.25-6.25L-8.45-5.62L-8.54-4.20L-9.63-3.31L-9.36-1.50L-10.39 0.11L-9.86 1.77L-9.57 3.41L-9.01 5.05L-7.87 6.35L-7.00 7.22L-6.14 8.12L-4.57 8.41L-3.46 9.61L-1.79 10.17L-0.01 10.14L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.19L9.62 1.12L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.37L5.73-8.31L4.71-8.26L4.12-8.94L3.25-9.11L2.50-9.61L1.17-9.14L-0.05-10.17L-2.38-9.68Z',
  'M-2.38-9.67L-4.69-9.11L-5.36-7.72L-6.88-7.69L-7.25-6.25L-8.45-5.62L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.11L-9.86 1.77L-9.57 3.41L-9.01 5.06L-7.87 6.36L-7.00 7.24L-6.14 8.13L-4.57 8.41L-3.46 9.61L-1.79 10.17L-0.01 10.14L1.62 9.37L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.27L9.88 2.19L9.62 1.12L10.39 0.06L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.37L5.73-8.31L4.71-8.26L4.12-8.94L3.25-9.11L2.50-9.61L1.17-9.14L-0.05-10.17L-2.38-9.67Z',
  'M-2.38-9.67L-4.69-9.11L-5.36-7.72L-6.88-7.69L-7.25-6.25L-8.45-5.61L-8.54-4.19L-9.63-3.30L-9.36-1.49L-10.39 0.11L-9.86 1.77L-9.57 3.42L-9.01 5.06L-7.87 6.36L-7.00 7.24L-6.14 8.13L-4.57 8.41L-3.46 9.61L-1.79 10.17L-0.01 10.14L1.62 9.37L3.49 9.81L4.47 9.11L5.40 8.44L6.72 7.58L8.09 6.67L8.50 5.28L9.59 4.32L9.84 3.27L9.88 2.20L9.62 1.12L10.39 0.06L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.37L5.73-8.31L4.71-8.25L4.12-8.94L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.17L-2.38-9.67Z',
  'M-2.38-9.67L-4.69-9.11L-5.36-7.72L-6.88-7.69L-7.25-6.25L-8.45-5.61L-8.54-4.19L-9.63-3.30L-9.36-1.49L-10.39 0.11L-9.86 1.77L-9.57 3.42L-9.01 5.06L-7.87 6.36L-7.00 7.24L-6.14 8.13L-4.57 8.42L-3.46 9.61L-1.79 10.17L-0.01 10.14L1.62 9.37L3.49 9.81L4.47 9.11L5.40 8.44L6.72 7.58L8.09 6.67L8.50 5.28L9.59 4.32L9.84 3.27L9.88 2.20L9.62 1.12L10.39 0.06L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.37L5.73-8.30L4.71-8.25L4.12-8.94L3.25-9.10L2.50-9.61L1.17-9.13L-0.05-10.17L-2.38-9.67Z',
  'M-2.38-9.68L-4.69-9.10L-5.36-7.72L-6.88-7.70L-7.25-6.25L-8.45-5.61L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.11L-9.86 1.76L-9.57 3.42L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.13L-4.57 8.42L-3.46 9.60L-1.79 10.18L-0.01 10.15L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.20L9.62 1.11L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.35L6.04-7.36L5.73-8.30L4.71-8.26L4.12-8.95L3.25-9.10L2.50-9.61L1.17-9.14L-0.05-10.18L-2.38-9.68Z',
  'M-2.38-9.68L-4.69-9.11L-5.36-7.72L-6.88-7.69L-7.25-6.25L-8.45-5.62L-8.54-4.20L-9.63-3.31L-9.36-1.50L-10.39 0.11L-9.86 1.77L-9.57 3.41L-9.01 5.05L-7.87 6.35L-7.00 7.23L-6.14 8.12L-4.57 8.41L-3.46 9.61L-1.79 10.17L-0.01 10.14L1.62 9.36L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.26L9.88 2.19L9.62 1.12L10.39 0.05L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.37L5.73-8.31L4.71-8.26L4.12-8.94L3.25-9.11L2.50-9.62L1.17-9.14L-0.05-10.17L-2.38-9.68Z',
  'M-2.38-9.67L-4.69-9.11L-5.36-7.72L-6.88-7.69L-7.25-6.25L-8.45-5.62L-8.54-4.20L-9.63-3.30L-9.36-1.50L-10.39 0.11L-9.86 1.77L-9.57 3.41L-9.01 5.06L-7.87 6.35L-7.00 7.24L-6.14 8.13L-4.57 8.41L-3.46 9.61L-1.79 10.17L-0.01 10.14L1.62 9.37L3.49 9.81L4.47 9.10L5.40 8.44L6.72 7.57L8.09 6.67L8.50 5.27L9.59 4.31L9.84 3.27L9.88 2.19L9.62 1.12L10.39 0.06L8.98-2.09L8.92-4.54L8.23-6.10L7.14-7.36L6.04-7.37L5.73-8.31L4.71-8.26L4.12-8.94L3.25-9.11L2.50-9.61L1.17-9.14L-0.05-10.17L-2.38-9.67Z',
];

/* hole centres down a paper `h` long, none running into the bottom edge */
export function holeCentres(h: number): number[] {
  const out: number[] = [];
  for (let y = HOLE_Y0, k = 0; y + HOLE_R < h - TOOTH.depth - 8; k++) {
    out.push(y);
    y = HOLE_Y1 + k * HOLE_PITCH;
  }
  return out;
}

/* ── pagination: tearing one long article into page-sized sheets ──
   PAGE_TARGET_H is how far a page runs before it looks for somewhere safe to
   tear; PAGE_GAP is the air left between two torn pages, where whatever sits
   behind the paper shows through. */
export const PAGE_TARGET_H = 1700;
export const PAGE_GAP = 32;
/* paper left blank under a page's last block and above the next page's first
   (which still carries its own usual margin on top of this) */
export const PAGE_AIR_BOTTOM = 64;
export const PAGE_AIR_TOP = 34;
/* the spacer opened in the flow at a tear: bottom air + open gap + top air */
export const PAGE_BREAK_H = PAGE_AIR_BOTTOM + PAGE_GAP + PAGE_AIR_TOP;

/* Choose where to tear: `safeCuts` is every point that is safe to cut at (a
   block's own bottom edge, so a paragraph, image or video is never split),
   in order, over the article's natural length `totalH` — before any gap is
   added. Walking down in `target`-sized steps, each tear snaps back to the
   latest safe cut at or before it; only a single block running past a whole
   page on its own pushes the tear forward to its end. A trailing page under
   40% of a full one is folded into the page before it rather than left on
   its own. */
export function paginate(safeCuts: number[], totalH: number, target = PAGE_TARGET_H): number[] {
  const breaks: number[] = [];
  let cursor = 0;
  for (;;) {
    const want = cursor + target;
    if (want >= totalH) break;
    let pick: number | undefined;
    for (const y of safeCuts) {
      if (y <= cursor + 1) continue;
      if (y <= want) pick = y;
      else {
        pick ??= y; // the first block that alone runs past the target
        break;
      }
    }
    if (pick === undefined || pick >= totalH - 1) break;
    breaks.push(pick);
    cursor = pick;
  }
  if (breaks.length && totalH - breaks[breaks.length - 1] < target * 0.4) breaks.pop();
  return breaks;
}

/* every hole's y down the WHOLE article, ignoring the gaps between pages —
   kept to one pitch across the tears, as if punched before it was torn into
   pages rather than starting fresh on each one */
export function allHoleYs(totalH: number): number[] {
  const out: number[] = [];
  for (let y = HOLE_Y0, k = 0; y < totalH; k++) {
    out.push(y);
    y = HOLE_Y1 + k * HOLE_PITCH;
  }
  return out;
}

/* a page's own holes: the ones from that continuous run which land inside
   it, far enough from its own torn top and bottom, re-centred on its top */
export function pageHoleYs(globalYs: number[], start: number, h: number): number[] {
  const edge = TOOTH.depth + 8;
  return globalYs
    .filter((y) => y >= start && y < start + h)
    .map((y) => y - start)
    .filter((y) => y - HOLE_R > edge && y + HOLE_R < h - edge);
}

/* the outline: top teeth left → right, down the right side, bottom teeth
   right → left, back up the left side */
export function paperOutline(h: number): string {
  const { pitch, depth, phase } = TOOTH;
  const W = PAPER_W;
  const half = pitch / 2;
  const f = (n: number) => +n.toFixed(3);
  let d = `M0 ${f(depth)}`;
  // top: tips (y 0) at phase + k·pitch, roots (y depth) half a pitch either side
  for (let x = phase - pitch; x < W + pitch; x += pitch) {
    const r = x - half;
    if (r > 0 && r < W) d += `L${f(r)} ${f(depth)}`;
    if (x > 0 && x < W) d += `L${f(x)} 0`;
  }
  d += `L${f(W)} ${f(depth)}V${f(h - depth)}`;
  // bottom: tips (y h) on the same pitch, from the left edge's 2.04
  const b0 = 2.04;
  const n = Math.floor((W - b0) / pitch);
  for (let k = n; k >= 0; k--) {
    const x = b0 + k * pitch;
    const r = x + half;
    if (r < W) d += `L${f(r)} ${f(h - depth)}`;
    d += `L${f(x)} ${f(h)}`;
  }
  d += `L0 ${f(h - depth)}Z`;
  return d;
}
