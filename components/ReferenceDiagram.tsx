'use client';

import { useRef } from 'react';
import { useLoopingVideos } from '@/lib/useLoopingVideos';

/* "From a reference video": a motion reference (top left, a clip) and a still
   of the look we want (bottom left) go through Gemini and come out as the
   coded animation running in a window (right, a clip).

   Sizes are the Figma frame's ("Refernce image diagram", 543 × 263): frames
   137 × 107 at (0, 0) and (0, 156), and 221 × 168 at (322, 45). Everything
   inside them, and the arrows and the Gemini mark between, is placed from the
   reference image, as shares of each frame. The SVG shares the frame's
   543 × 263 coordinates, so its strokes sit exactly where the frames are. */

const M = '/assets/media/motion/reference/';

export default function ReferenceDiagram({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLoopingVideos(ref);

  return (
    <div ref={ref} className="refdiag" role="img" aria-label={label}>
      <div className="refdiag__stage">
        <div className="refdiag__frame refdiag__frame--motion">
          <Loop src={`${M}blob.mp4`} poster={`${M}blob.webp`} />
        </div>
        <div className="refdiag__frame refdiag__frame--still">
          <img src={`${M}orb-still.webp`} alt="" loading="lazy" decoding="async" draggable={false} />
        </div>
        <div className="refdiag__frame refdiag__frame--window">
          <span className="refdiag__light refdiag__light--close" />
          <span className="refdiag__light refdiag__light--min" />
          <span className="refdiag__light refdiag__light--max" />
          <div className="refdiag__canvas">
            <Loop src={`${M}orb.mp4`} poster={`${M}orb.webp`} />
          </div>
        </div>

        <svg className="refdiag__ink" viewBox="0 0 543 263" aria-hidden="true">
          <defs>
            {/* no fill of its own, so each <use> can paint it */}
            <path id="gemini-star" d="M0 -9.6C0.9 -4.4 4.4 -0.9 9.6 0C4.4 0.9 0.9 4.4 0 9.6C-0.9 4.4 -4.4 0.9 -9.6 0C-4.4 -0.9 -0.9 -4.4 0 -9.6Z" />
            <linearGradient id="gemini-base" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#4285F4" />
              <stop offset=".45" stopColor="#4285F4" />
              <stop offset=".7" stopColor="#34A853" />
              <stop offset="1" stopColor="#FBBC04" />
            </linearGradient>
            <radialGradient id="gemini-warm" cx=".1" cy=".55" r=".55">
              <stop offset="0" stopColor="#EA4335" />
              <stop offset=".6" stopColor="#FBBC04" stopOpacity=".7" />
              <stop offset="1" stopColor="#FBBC04" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* the two inputs bend together into one arrow */}
          <g fill="none" stroke="#111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M148 48 C214 48 226 129.4 307.6 129.4" />
            <path d="M147 208.5 C214 208.5 226 129.4 307.6 129.4" />
            <path d="M296 120.8 L307.6 129.4 L296 138.4" />
          </g>
          {/* the Gemini mark: a four-point sparkle and the wordmark */}
          <g transform="translate(152.4 126.75)">
            <use href="#gemini-star" fill="url(#gemini-base)" />
            <use href="#gemini-star" fill="url(#gemini-warm)" />
          </g>
          <text x="168" y="134.3" className="refdiag__gemini" textLength="63.4" lengthAdjust="spacingAndGlyphs">
            Gemini
          </text>
        </svg>
      </div>
    </div>
  );
}

function Loop({ src, poster }: { src: string; poster: string }) {
  return (
    <video
      className="refdiag__video"
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-hidden="true"
    />
  );
}
