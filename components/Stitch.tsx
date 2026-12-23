/* The folder's stitching, drawn over the art rather than baked into it.

   Two copies of the same path: the drop shadow underneath, the thread on top.
   A second stroke rather than CSS drop-shadow() because drop-shadow() has no
   spread, and on a stroke spread is simply a wider thread.

   Every shared value comes from the --stitch-* variables in globals.css, which
   are Figma's stroke + effects fields one for one, so components/StitchTuner.tsx
   can edit the border live in dev and the numbers you settle on go straight back
   into those variables' defaults. The one thing that is not shared is colour:
   each folder has its own thread and shadow, from stitchColour() in lib/stitch.

   `vector-effect="non-scaling-stroke"` is the load-bearing part: it pins the
   weight to real px however large the folder is drawn. Baked into the export
   the effects scaled with the art and Chrome's capped filter rasterization
   smeared them, which is what washed the border out on a wide window.

   The dashes are subpaths in the path data, so they stay 8 units against the
   folder and scale with it — only the weight is held.

   Figma's 28.96° miter angle is a miter limit of 1/sin(28.96°/2) = 3.98. */
import { useId, useMemo, type CSSProperties } from 'react';
import { artBoxStyle } from './Card';
import { COVER_AXIS, COVER_BOX, coverStitchPath, OPEN_BOX, OPEN_W, SHEET_INSERT, openStitch, STITCH_BOX, STITCH_PATH, STITCH_PATH_SQUARE, stitchColour } from '@/lib/stitch';

/* the axis the shadow is evened out along: the fill's own gradient, light end first */
type Axis = [number, number, number, number];
const PANEL_AXIS: Axis = [364.511, 271.01, 1393.23, 951.01];
// the open sheet's, moved over with the body when the sheet is drawn wider (lib/stitch)
const OPEN_AXIS: Axis = [1417.72 + SHEET_INSERT, 364.51, 827.635 + SHEET_INSERT, 1548.67];

function Thread({
  shadow = false,
  d,
  box = STITCH_BOX,
  axis = PANEL_AXIS,
  style,
  transform,
}: {
  shadow?: boolean;
  d: string;
  box?: [number, number];
  axis?: Axis;
  style?: CSSProperties;
  /* the path's own space onto the viewBox, when they differ (a turned copy) */
  transform?: string;
}) {
  const [W, H] = box;
  /* one id per rendered copy — several folders carry this at once */
  const uid = useId().replace(/:/g, '');
  const maskId = `stitch-even-${uid}`;
  return (
    <svg
      className={`folder-stitch${shadow ? ' folder-stitch--shadow' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={style}
      focusable="false"
    >
      {shadow && (
        <defs>
          {/* The folder's fill is a hard diagonal gradient — light at the top
              left, dark at the bottom right (#02AC4C → #017731 on the green
              one, and the same geometry in all three). The shadow is one flat
              colour, and it is darker than BOTH ends, so it contrasts hard
              where the fill is light and nearly disappears where the fill is
              dark: on green the gap is 44 at the left end against 10 at the
              right, on orange 62 against 4. That is why the border reads heavy
              down the left side and thin down the right.

              So the shadow is faded along the very same axis as the fill,
              weakest where the fill is lightest. --stitch-shadow-even is how
              far to take it: 0 leaves the flat shadow alone, 1 removes it
              completely at the light end. The thread itself is NOT masked —
              it keeps the exact colour it was given. */}
          <linearGradient
            id={`${maskId}-g`}
            x1={axis[0]}
            y1={axis[1]}
            x2={axis[2]}
            y2={axis[3]}
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#fff" style={{ stopOpacity: 'var(--stitch-shadow-even-low, .3)' }} />
            <stop offset="1" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          {/* in the path's own space, which a transform may have turned, so
              the region is simply generous rather than the viewBox */}
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="8000" height="8000">
            <rect x="-4000" y="-4000" width="8000" height="8000" fill={`url(#${maskId}-g)`} />
          </mask>
        </defs>
      )}
      <g transform={transform}>
        <path
          className="folder-stitch__thread"
          d={d}
          strokeMiterlimit={3.98}
          vectorEffect="non-scaling-stroke"
          mask={shadow ? `url(#${maskId})` : undefined}
        />
      </g>
    </svg>
  );
}

/* `square`: the fold (the panel's bottom edge) turns hard corners — see
   STITCH_PATH_SQUARE */
export default function Stitch({ src, square = false }: { src: string; square?: boolean }) {
  const d = square ? STITCH_PATH_SQUARE : STITCH_PATH;
  /* the colour pair rides on the layer, so both copies of the path pick it up
     and the panel's override (if any) still wins over it */
  const c = stitchColour(src);
  return (
    <span
      className="folder-stitch-layer"
      aria-hidden="true"
      style={{ '--stitch-color': c.thread, '--stitch-shadow-color': c.shadow } as CSSProperties}
    >
      <Thread shadow d={d} style={artBoxStyle(src)} />
      <Thread d={d} style={artBoxStyle(src)} />
    </span>
  );
}

/* the open folder's one thread, round the whole flat sheet, drawn as long as
   the sheet is (lib/stitch: openStitch) */
export function OpenStitch({ src, extra = 0 }: { src: string; extra?: number }) {
  const c = stitchColour(src);
  const box: [number, number] = [OPEN_W, OPEN_BOX[1] + extra];
  const d = useMemo(() => openStitch(extra), [extra]);
  const fill: CSSProperties = { left: 0, top: 0, width: '100%', height: '100%' };
  return (
    <span
      className="folder-stitch-layer"
      aria-hidden="true"
      style={{ '--stitch-color': c.thread, '--stitch-shadow-color': c.shadow } as CSSProperties}
    >
      <Thread shadow d={d} box={box} axis={OPEN_AXIS} style={fill} />
      <Thread d={d} box={box} axis={OPEN_AXIS} style={fill} />
    </span>
  );
}

/* The cover's one thread (lib/stitch: coverStitchPath), drawn in the reader's
   orientation. On the card the cover lies turned a quarter back, so the same
   path is turned with it — (x, y) → (y, 880.32 − x) — and it is the very same
   thread before and after the turn. */
const COVER_D = coverStitchPath();
export function CoverStitch({ src, orient }: { src: string; orient: 'reader' | 'card' }) {
  const c = stitchColour(src);
  const [W, H] = COVER_BOX;
  const box: [number, number] = orient === 'reader' ? [W, H] : [H, W];
  const transform = orient === 'card' ? `translate(0 ${W}) rotate(-90)` : undefined;
  const fill: CSSProperties = { left: 0, top: 0, width: '100%', height: '100%' };
  return (
    <span
      className="folder-stitch-layer"
      aria-hidden="true"
      style={{ '--stitch-color': c.thread, '--stitch-shadow-color': c.shadow } as CSSProperties}
    >
      <Thread shadow d={COVER_D} box={box} axis={COVER_AXIS} style={fill} transform={transform} />
      <Thread d={COVER_D} box={box} axis={COVER_AXIS} style={fill} transform={transform} />
    </span>
  );
}
