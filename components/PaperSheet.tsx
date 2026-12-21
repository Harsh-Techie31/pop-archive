'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { HOLES, HOLE_X, MARGIN_X, PAPER_W, holeCentres, paperOutline } from '@/lib/paper';

/* The sheet the article is written on, drawn rather than boxed, so it can be
   the design's exact paper ("Aritcle page.svg"): torn zigzag top and bottom,
   holes punched clean through (the folder shows in them), the dashed margin
   rule, the off-white with its speckle, and the drop shadow. It is as long as
   the article: it measures the paper it lines and redraws on resize. */
export default function PaperSheet() {
  const ref = useRef<SVGSVGElement>(null);
  const [h, setH] = useState(1405);

  useLayoutEffect(() => {
    const paper = ref.current?.parentElement;
    if (!paper) return;
    const measure = () => {
      const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1;
      const next = Math.round((paper.offsetHeight / s) * 100) / 100;
      setH((prev) => (Math.abs(prev - next) < 0.5 ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(paper, { box: 'border-box' });
    return () => ro.disconnect();
  }, []);

  const outline = useMemo(() => paperOutline(h), [h]);
  const ys = useMemo(() => holeCentres(h), [h]);

  return (
    <svg
      ref={ref}
      className="paper__sheet"
      viewBox={`0 0 ${PAPER_W} ${h}`}
      /* its own length, never the paper's box: when the paper grows (the
         article let out of the turn's clip, a resize) the box changes a frame
         before this redraws, and drawn at 100% the old sheet would be
         stretched to fit it for that frame — every hole jumping down */
      style={{ height: `calc(${h}px * var(--s))` }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="paper-speck" patternUnits="userSpaceOnUse" width="200" height="200">
          <image href="/assets/ui/paper-noise.svg" width="200" height="200" />
        </pattern>
        {/* the holes, cut out of the sheet */}
        <mask id="paper-holes" maskUnits="userSpaceOnUse" x="0" y="0" width={PAPER_W} height={h}>
          <rect width={PAPER_W} height={h} fill="#fff" />
          {ys.map((y, i) => (
            <path key={i} d={HOLES[i % HOLES.length]} transform={`translate(${HOLE_X} ${y})`} fill="#000" />
          ))}
        </mask>
      </defs>
      <g mask="url(#paper-holes)">
        <path d={outline} fill="#F8F7F4" />
        <path d={outline} fill="url(#paper-speck)" />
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
