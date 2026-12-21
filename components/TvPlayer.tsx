'use client';

import { useRef, useState } from 'react';

/* A video playing on the retro set ("Video asset.svg"). Layers, back to front:

     the set (public/assets/ui/tv-set.svg) — cabinet, stand, the black screen
     the video, cut to the screen's own rounded shape (tv-screen.svg as a mask)
       and filling it edge to edge (object-fit: cover; a 4:3 video loses ~0.7%)
     the tube: moving grain, scanlines and a vignette, so it reads as watched
       on an old set rather than pasted on
     the cover frame at 50% with the play button, until it is played
     the glass glare (tv-glare.svg), over everything, as glass would be

   The screen is one button: play, pause, play again. When the video ends it
   goes back to its cover. */
export default function TvPlayer({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'cover' | 'playing' | 'paused'>('cover');

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      /* a second click before playback has begun pauses it, which rejects
         this promise — expected, not an error */
      v.play().catch((err: DOMException) => {
        // AbortError is that second click; anything else is a real failure
        if (err?.name !== 'AbortError') console.warn('TV video could not play:', err);
        setState(v.currentTime > 0 ? 'paused' : 'cover');
      });
    } else {
      v.pause();
    }
  };

  return (
    <figure className={`tvplayer is-${state}`}>
      <img className="tvplayer__set" src="/assets/ui/tv-set.svg" alt="" aria-hidden="true" draggable={false} />
      <div className="tvplayer__screen">
        <video
          ref={video}
          className="tvplayer__video"
          src={src}
          poster={poster}
          preload="metadata"
          playsInline
          onPlay={() => setState('playing')}
          onPause={(e) => !e.currentTarget.ended && setState('paused')}
          onEnded={(e) => {
            e.currentTarget.currentTime = 0;
            setState('cover');
          }}
        />
        <span className="tvplayer__tube" aria-hidden="true" />
        {poster && <img className="tvplayer__cover" src={poster} alt="" aria-hidden="true" draggable={false} />}
      </div>
      {/* The button sits over the screen, not inside it: the screen is masked
          to the glass's shape, and Safari loses clicks on composited layers
          (the play mark is one) inside a masked box. It is see-through, so it
          needs no mask; it only has to cover the same rectangle. */}
      <button
        type="button"
        className="tvplayer__hit"
        onClick={toggle}
        aria-label={state === 'playing' ? `Pause: ${label}` : `Play: ${label}`}
      >
        <img className="tvplayer__play" src="/assets/ui/play.svg" alt="" aria-hidden="true" draggable={false} />
      </button>
      <img className="tvplayer__glare" src="/assets/ui/tv-glare.svg" alt="" aria-hidden="true" draggable={false} />
    </figure>
  );
}
