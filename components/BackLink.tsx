'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

/* "Back to home", kept on screen at its own spot however far down the article
   you are (position: fixed, globals.css). At the top it is plain text on the
   black bar, as the frame has it; once the bar has scrolled out from under it,
   the words fold away and the chevron is left on its own in a frosted round
   button, so it reads over the folder, the stickers and the paper. On the way
   back up it opens out into the words again.

   It lives outside the bar: the bar sits under the folder (z-index 3 against
   the sheet's 4), and a fixed child can't rise above its parent's layer.

   The switch is an IntersectionObserver on the bar, its top margin pulled down
   to the link's bottom edge, so the pill is on exactly while the bar no longer
   reaches below the link. No scroll handler; re-made when the window resizes,
   since the link's size follows --s. */
export default function BackLink() {
  const ref = useRef<HTMLAnchorElement>(null);
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    const link = ref.current;
    const bar = document.querySelector<HTMLElement>('.reader__bar');
    if (!link || !bar) return;
    let io: IntersectionObserver | undefined;
    const watch = () => {
      io?.disconnect();
      // the link is fixed, so this is the same wherever the page is scrolled
      // (clamped: mid-entrance it can sit above the screen, and a negative
      // edge would make the margin "--Npx", which the observer throws on)
      const edge = Math.max(0, Math.round(link.getBoundingClientRect().bottom) + 8);
      io = new IntersectionObserver(([e]) => setFloating(!e.isIntersecting), {
        rootMargin: `-${edge}px 0px 0px 0px`,
      });
      io.observe(bar);
    };
    watch();
    window.addEventListener('resize', watch);
    return () => {
      window.removeEventListener('resize', watch);
      io?.disconnect();
    };
  }, []);

  return (
    /* fetched once the folder has opened (components/NextCard.tsx) */
    <Link ref={ref} className={`back${floating ? ' is-floating' : ''}`} href="/" prefetch={false} aria-label="Back to home">
      <span className="back__icon" aria-hidden="true">
        <img src="/assets/ui/chevron.svg" alt="" />
      </span>
      <span className="back__label" aria-hidden="true">Back to home</span>
    </Link>
  );
}
