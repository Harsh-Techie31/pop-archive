'use client';

import { useRef } from 'react';
import { useLoopingVideos } from '@/lib/useLoopingVideos';
import type { BentoClip } from '@/lib/content';

/* A bento grid of in-house motion, each tile a silent looping clip that plays
   like a GIF. Clips only run while the grid is on screen (five decoders idling
   off-screen is wasted battery), and with reduced motion they hold their first
   frame instead. The layout is fixed by the reference: two columns of two
   landscape tiles, then one tall tile spanning both rows. */
export default function BentoGrid({ clips, label }: { clips: BentoClip[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useLoopingVideos(ref);

  return (
    // the outer box is the size container, so the grid inside can measure
    // its gaps and corners against it (an element can't query itself)
    <div ref={ref} className="bento" role="group" aria-label={label}>
      <div className="bento__grid">
        {clips.map((c) => (
          <div key={c.src} className={`bento__tile bento__tile--${c.area}`}>
            {c.area === 'nav' ? (
              // this clip is the bottom of a phone screen, so it sits in a
              // drawn phone, the way the reference shows it
              <div className="bento__phone">
                <div className="bento__screen">
                  <Clip clip={c} />
                </div>
              </div>
            ) : (
              <Clip clip={c} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Clip({ clip }: { clip: BentoClip }) {
  return (
    <video
      className="bento__video"
      src={clip.src}
      poster={clip.poster}
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-label={clip.label}
    />
  );
}
