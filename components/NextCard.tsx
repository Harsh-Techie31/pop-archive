'use client';

import { useEffect, useRef, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Blog } from '@/lib/content';
import { END_CARD_BOX, END_STICKERS, END_STICKERS_BY_SLUG, cardArt } from '@/lib/art';
import { onPageReady } from '@/lib/gate';
import { ART_WAIT_MS, atMost, warmHome, warmReader } from '@/lib/warm';
import { reducedMotion, setPending } from '@/lib/transition';
import { ArtImg, StickerLayer } from './Card';
import Stitch from './Stitch';

/* The end of the article: the next blog. It arrives the same way a home pick
   does — the little card turns open where it sits — whether it's picked from
   the text link or the card. */
export default function NextCard({ next }: { next: Blog }) {
  const router = useRouter();
  const card = useRef<HTMLAnchorElement>(null);
  const href = `/${next.slug}`;

  /* What comes after this page is fetched once this page is on screen and its
     folder has opened, one thing at a time and nearest first: the pictures
     further down the article, then home, then the next blog. Next's own link
     prefetch fired mid-turn, as the links came into view, and handling the
     replies cost the turn frames. */
  useEffect(() => {
    let idle = 0;
    let gone = false;
    const fetchAhead = async () => {
      router.prefetch(href);
      router.prefetch('/');
      const below = [...document.querySelectorAll<HTMLImageElement>('.view--reader img[loading="lazy"]')];
      await Promise.all(
        below.map((img) => {
          img.loading = 'eager';
          return img.decode().catch(() => {});
        }),
      );
      if (!gone) await warmHome();
      if (!gone) await warmReader(next.slug);
    };
    const cancelReady = onPageReady(() => {
      idle = window.requestIdleCallback
        ? window.requestIdleCallback(() => void fetchAhead(), { timeout: 2000 })
        : window.setTimeout(() => void fetchAhead(), 300);
    });
    return () => {
      gone = true;
      cancelReady();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [router, href, next.slug]);

  const going = useRef(false);
  async function go(e: MouseEvent) {
    if (reducedMotion() || !card.current || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (going.current) return;
    going.current = true;
    // the card stays put until the folder it turns into can be drawn
    await atMost(ART_WAIT_MS, warmReader(next.slug, true));
    if (!card.current) return; // left the page meanwhile
    setPending(next.slug, card.current.getBoundingClientRect());
    router.push(href);
  }
  const ahead = () => void warmReader(next.slug, true);

  return (
    <div className="next__inner">
      <Link className="next__link" href={href} onClick={go} onPointerEnter={ahead} prefetch={false}>
        <img className="next__arrow" src="/assets/ui/arrow.svg" alt="" aria-hidden="true" />
        <span className="next__text">
          <span className="next__title">{next.title}</span>
          <span className="next__dek">{next.dek}</span>
          <span className="next__read">{next.readTime}</span>
        </span>
      </Link>
      <Link
        ref={card}
        className="next__folder"
        href={href}
        onClick={go} onPointerEnter={ahead}
        prefetch={false}
        data-theme={next.theme}
        aria-label={`Read ${next.title}`}
      >
        <ArtImg src={cardArt(next.slug).base} sizes="(max-width: 900px) 92vw, min(711px, 47vw)" lazy />
        <Stitch src={cardArt(next.slug).base} />
        <StickerLayer list={END_STICKERS_BY_SLUG[next.slug] ?? END_STICKERS} box={END_CARD_BOX} />
      </Link>
    </div>
  );
}
