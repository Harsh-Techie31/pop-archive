'use client';

import { useEffect, type RefObject } from 'react';
import { onPageReady } from './gate';

/* Silent looping clips inside `ref` play like GIFs, but only while the box is
   on screen (decoders idling off-screen waste battery), and with reduced
   motion they hold their first frame. Used by the bento grid and the
   reference-video diagram. */
export function useLoopingVideos(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const videos = [...box.querySelectorAll('video')];
    // React doesn't always write the muted attribute, and browsers refuse to
    // autoplay without it
    videos.forEach((v) => {
      v.muted = true;
      v.defaultMuted = true;
    });

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    /* not before the page is on screen: a grid near the top is within reach at
       once, and its clips (2MB+) took the line from the first screen */
    let ready = false;
    let timers: number[] = [];
    const sync = () => {
      timers.forEach(clearTimeout);
      timers = [];
      videos.forEach((v, i) => {
        if (ready && inView && !still.matches) {
          // one decoder at a time, 90ms apart: starting five in the same frame
          // is a visible hitch
          timers.push(window.setTimeout(() => v.play().catch(() => {}), i * 90));
        } else v.pause();
      });
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        sync();
      },
      // start a screen and a half early, so they're already running (and
      // decoded) by the time they scroll in
      { rootMargin: '150% 0px' },
    );
    io.observe(box);
    const cancelReady = onPageReady(() => {
      ready = true;
      sync();
    });
    still.addEventListener('change', sync);
    return () => {
      timers.forEach(clearTimeout);
      cancelReady();
      io.disconnect();
      still.removeEventListener('change', sync);
    };
  }, [ref]);
}
