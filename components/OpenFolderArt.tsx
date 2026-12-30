'use client';

import { useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { BodyArt } from './CoverArt';
import Stitch, { OpenStitch } from './Stitch';
import { OPEN_BOX, OPEN_FILL, OPEN_FILL_AXIS, OPEN_W, SHEET_INSERT, openOutline } from '@/lib/stitch';
import { NARROW } from '@/lib/art';

/* The grain is an SVG <image>, which loads whether or not the sheet is shown,
   and the narrow layout never shows it — so it is only put in on wide screens.
   The page preloads it for those (app/[slug]/page.tsx), so it is not late. */
function useWide() {
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const mq = window.matchMedia(NARROW);
    const sync = () => setWide(!mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return wide;
}

/* The open folder in the reader, in two forms:

   · While it turns, it is the closed card's own illustration laid on its side
     (961.78 × 1443.43 design px — the 1443.43 × 961.78 panel rotated, at 1:1,
     which is the settle frame's box). The turn is measured off this box, and
     the cover (in the page, over it) turns with it.

   · Once the cover is open, it is ONE flat sheet ("<Colour> folder open.svg",
     Figma 2494:4437): cover, body and tab in a single piece with a single
     thread round it, and no seam where the fold was. That is .folder-sheet,
     laid over the body and out to the left as far as the open cover reaches
     (1844 − 961.78 = 882.22), and drawn as long as the article runs: its
     gradient is diagonal, so slicing and repeating rows would band, so the
     straight lower part of its outline and stitching is drawn longer instead
     (openOutline / openStitch in lib/stitch). The swap from the two pieces to
     the sheet is in globals.css, "the folder opened flat". */

const ART_END = 1443.43; // the art's length, design px

/* how far the article runs past the art, measured off the stage the element is in */
function useFolderRun(ref: RefObject<HTMLElement | null>) {
  const [run, setRun] = useState<{ s: number; extra: number } | null>(null);
  useLayoutEffect(() => {
    const stage = ref.current?.closest<HTMLElement>('.sheet__stage');
    if (!stage) return;
    const measure = () => {
      const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1;
      const extra = Math.max(0, stage.offsetHeight / s - ART_END);
      setRun((r) => (r && Math.abs(r.s - s) < 1e-4 && Math.abs(r.extra - extra) < 0.5 ? r : { s, extra }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage, { box: 'border-box' }); // its padding counts: offsetHeight is what is measured
    return () => ro.disconnect();
  }, [ref]);
  return run;
}

export default function OpenFolderArt({ src }: { src: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const run = useFolderRun(ref);
  const extra = run?.extra ?? 0;
  return (
    <>
      <div ref={ref} className="folder-open" aria-hidden="true">
        <Flat src={src} />
      </div>
      <div
        className="folder-sheet"
        aria-hidden="true"
        style={run ? { height: Math.round((OPEN_BOX[1] + extra) * run.s) } : undefined}
      >
        <Sheet src={src} extra={extra} />
      </div>
    </>
  );
}

/* The cover's inside face: the left half of the very same open sheet.

   A folder is one piece of card, so the inside of the flap IS the part of the
   open sheet it lands on. This is that part — the sheet laid out at its true
   place and clipped to the flap — on the back of the flap, so the swing's first
   half shows the outside (the flap art) and its second half the inside, and at
   180° it sits on its own spot to the pixel. Nothing is swapped when it lands.

   Geometry (stage units; the face hinges on x 0 and lands mirrored, x → −x):
   the back spans face-local [−1, 882.22] and is itself turned 180° about its
   own centre, so local x lands on stage x − 881.22 — that is [−882.22, +1]:
   the sheet's whole left part, plus one unit over the fold so the two halves
   overlap rather than meet on an anti-aliased hairline. */
export function CoverBack({ src, children }: { src: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const run = useFolderRun(ref);
  const extra = run?.extra ?? 0;
  return (
    <div ref={ref} className="folder-cover__back" aria-hidden="true">
      <div
        className="folder-cover__back-sheet"
        style={run ? { height: Math.round((OPEN_BOX[1] + extra) * run.s) } : undefined}
      >
        <Sheet src={src} extra={extra} />
        {/* what lies on the cover once it is open — the stickers — riding on it */}
        {children}
      </div>
    </div>
  );
}

function Flat({ src }: { src: string }) {
  return (
    <div className="folder-open__flat">
      {/* the same picture again, under itself, for the shadow it casts on the
          home page (ReaderShell's spin fades it) */}
      <div className="folder-open__shade">
        <BodyArt src={src} />
      </div>
      <BodyArt src={src} />
      <Stitch src={src} square />
    </div>
  );
}

/* The paper grain. In the panel art (panel-<c>.svg) it is one bitmap, shared by
   all three colours, on a rect turned −90°; carried through the panel → stage
   quarter turn, (x, y) → (961.78 − y, x), that rect comes out unrotated:

     panel rect  x −51.2258, y 996.25, 1030.71 × 1545.88, rotate(−90)
     stage       x −34.47 → 996.24,   y −51.2258 → 1494.65, image upright

   So on the sheet (stage x + 882.22) it sits at x 847.75. One tile only covers
   the body's half; the rest is the same tile mirrored — across the fold and
   down the length — so the grain runs on with no seam at either join, and the
   body's half is the body's grain to the pixel (nothing changes at the swap). */
// moved over with the body when the sheet is drawn wider (lib/stitch, SPINE_X)
const GRAIN = { x: 882.22 - 34.4707 + SHEET_INSERT, y: -51.2258, w: 1030.71, h: 1545.88 };
function GrainDefs({ id }: { id: string }) {
  const wide = useWide();
  const { w, h } = GRAIN;
  if (!wide) return <pattern id={id} patternUnits="userSpaceOnUse" width={2 * w} height={2 * h} />;
  const tile = (sx: number, sy: number) => (
    <image
      key={`${sx}${sy}`}
      href="/assets/folder/grain.webp"
      width={w}
      height={h}
      preserveAspectRatio="none"
      transform={`translate(${sx < 0 ? 2 * w : 0} ${sy < 0 ? 2 * h : 0}) scale(${sx} ${sy})`}
    />
  );
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" x={GRAIN.x} y={GRAIN.y} width={2 * w} height={2 * h}>
      {tile(1, 1)}
      {tile(-1, 1)}
      {tile(1, -1)}
      {tile(-1, -1)}
    </pattern>
  );
}

function Sheet({ src, extra }: { src: string; extra: number }) {
  const id = `sheet-${useId().replace(/:/g, '')}`;
  const hue = src.match(/panel-(orange|green|blue)/)?.[1] ?? 'orange';
  const [from, to] = OPEN_FILL[hue];
  const [x1, y1, x2, y2] = OPEN_FILL_AXIS;
  const h = OPEN_BOX[1] + extra;
  const d = useMemo(() => openOutline(extra), [extra]);
  return (
    <>
      <svg
        className="folder-sheet__art"
        viewBox={`0 0 ${OPEN_W} ${h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits="userSpaceOnUse">
            <stop stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
          <GrainDefs id={`${id}-g`} />
        </defs>
        <path d={d} fill={`url(#${id})`} />
        {/* the folder's paper grain, the body's own layer carried over the whole
            sheet: same bitmap, same colour-burn at 60%, clipped to the sheet */}
        <clipPath id={`${id}-c`}>
          <path d={d} />
        </clipPath>
        <rect
          x={-882.22}
          y={-GRAIN.h}
          width={OPEN_W + 2 * 882.22}
          height={h + 2 * GRAIN.h}
          fill={`url(#${id}-g)`}
          clipPath={`url(#${id}-c)`}
          style={{ mixBlendMode: 'color-burn' }}
          opacity={0.6}
        />
      </svg>
      <OpenStitch src={src} extra={extra} />
    </>
  );
}
