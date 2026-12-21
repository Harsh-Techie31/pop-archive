'use client';

import { useRef } from 'react';
import { useLoopingVideos } from '@/lib/useLoopingVideos';

/* The result: the motion-integrated codebase, an arrow, and the app it ships
   as, the orb screen playing on a phone.

   Laid out on the reference image's own grid (1629 × 1181): the codebase box
   and arrow are its left 1060 (a cut of the image, background clear), and the
   phone takes the place of the black placeholder at x 1068 – 1627, the
   placeholder's full height and centred on it. In the phone (983 × 2000) the
   screen is 878 × 1908 at (48, 48); the clip plays there, under the dynamic
   island, which is cut from the mockup and laid back on top. */

const M = '/assets/media/motion/result/';

export default function ResultPhone({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLoopingVideos(ref);

  return (
    <div ref={ref} className="result" role="img" aria-label={label}>
      <img className="result__flow" src={`${M}codebase-arrow.webp`} alt="" loading="lazy" draggable={false} />
      <div className="result__phone">
        <img className="result__mockup" src={`${M}phone.webp`} alt="" loading="lazy" draggable={false} />
        <div className="result__screen">
          <video
            src={`${M}orb-phone.mp4`}
            poster={`${M}orb-phone.webp`}
            muted
            loop
            playsInline
            preload="none"
            disablePictureInPicture
            aria-hidden="true"
          />
        </div>
        <img className="result__island" src={`${M}island.webp`} alt="" loading="lazy" draggable={false} />
      </div>
    </div>
  );
}
