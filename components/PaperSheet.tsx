import { useId, useMemo } from 'react';
import { HOLES, HOLE_X, MARGIN_X, PAPER_W, paperOutline } from '@/lib/paper';

/* One page of the sheet the article is written on, drawn rather than boxed,
   so it can be the design's exact paper ("Aritcle page.svg"): torn zigzag top
   and bottom, holes punched clean through (the folder shows in them), the
   dashed margin rule, the off-white with its speckle, and the drop shadow.

   `top` and `h` place and size this one page within the longer article
   (components/PaperArticle.tsx does the measuring and the tearing into
   pages); `holes` are this page's own hole centres, already in its own
   top-down coordinates. */
export default function PaperSheet({ top = 0, h, holes }: { top?: number; h: number; holes: number[] }) {
  const outline = useMemo(() => paperOutline(h), [h]);
  // unique per instance: a page is one of several sheets in the one article,
  // and ids must be unique across all of them
  const uid = useId();
  const speckId = `paper-speck${uid}`;
  const holesId = `paper-holes${uid}`;

  return (
    <svg
      className="paper__sheet"
      viewBox={`0 0 ${PAPER_W} ${h}`}
      style={{ top: `calc(${top}px * var(--s))`, height: `calc(${h}px * var(--s))` }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={speckId} patternUnits="userSpaceOnUse" width="200" height="200">
          <image href="/assets/ui/paper-noise.svg" width="200" height="200" />
        </pattern>
        {/* the holes, cut out of the sheet */}
        <mask id={holesId} maskUnits="userSpaceOnUse" x="0" y="0" width={PAPER_W} height={h}>
          <rect width={PAPER_W} height={h} fill="#fff" />
          {holes.map((y, i) => (
            <path key={i} d={HOLES[i % HOLES.length]} transform={`translate(${HOLE_X} ${y})`} fill="#000" />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${holesId})`}>
        <path d={outline} fill="#F8F7F4" />
        <path d={outline} fill={`url(#${speckId})`} />
      </g>
      <line
        className="paper__margin"
        x1={MARGIN_X}
        y1={4.8}
        x2={MARGIN_X}
        y2={h - 3.88}
        stroke="#9E9E9E"
        strokeOpacity={0.3}
        strokeDasharray="3.006 3.01"
        strokeLinecap="round"
      />
    </svg>
  );
}
