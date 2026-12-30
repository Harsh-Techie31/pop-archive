'use client';

import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import type { Blog } from '@/lib/content';
import { PAGE_AIR_BOTTOM, PAGE_BREAK_H, PAGE_GAP, PAGE_TARGET_H, allHoleYs, pageHoleYs, paginate } from '@/lib/paper';
import PaperSheet from './PaperSheet';
import { renderBlock } from './Article';
import ShareButton from './ShareButton';

type Page = { top: number; h: number; holes: number[] };
const ONE_PAGE: Page[] = [{ top: 0, h: 1405, holes: [] }];

/* Everything inside <article className="paper">: the stamp, the heading, the
   body, "The End" — and now the paper itself, torn into several page-sized
   sheets rather than one long scroll.

   The tear points are a layout fact (lib/paper.ts's paginate()), so they're
   found by measuring, not guessed: on mount and on every resize, every direct
   child of .paper__body is measured for its own natural (gap-free) bottom
   edge, which paginate() walks in PAGE_TARGET_H steps, each one snapping back
   to the nearest block boundary so nothing is ever split mid-paragraph,
   mid-image or mid-video. A .paper__gap spacer is then opened in the flow
   before whichever block starts the next page — real empty space, so the
   open folder behind the paper shows through it — and a PaperSheet is drawn
   for each page, sized and placed to exactly cover its own slice.

   The punch holes keep one pitch down the WHOLE article (lib/paper.ts's
   allHoleYs/pageHoleYs) as if they were punched before it was torn into
   pages, rather than starting fresh on every sheet. */
export default function PaperArticle({ blog }: { blog: Blog }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<Page[]>(ONE_PAGE);
  const [breakAfter, setBreakAfter] = useState<Set<number>>(new Set());
  const also = blog.medium
    ? { href: blog.medium, name: 'Medium', mark: '/assets/ui/medium.webp' }
    : blog.substack
      ? { href: blog.substack, name: 'Substack', mark: '/assets/ui/substack.svg' }
      : null;

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const paper = body?.closest('.paper') as HTMLElement | null;
    if (!body || !paper) return;

    const recompute = () => {
      const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1;
      /* While the folder turns the paper is rotated, squeezed and cut to the
         folder's length, so what is on screen says nothing about its layout:
         read off it, the sheet came out a third of its length, and the cover
         swung open on text lying on bare folder. The offsets ignore transforms
         and scrollHeight the cut. They are whole pixels, so the finer
         measurement is taken once the folder has landed. */
      const turning = !!paper.closest('.is-turning');
      const paperTop = turning ? 0 : paper.getBoundingClientRect().top;
      const paperH = turning ? paper.scrollHeight : paper.getBoundingClientRect().height;
      const boxOf = (el: HTMLElement) => {
        if (!turning) return el.getBoundingClientRect();
        let top = 0;
        for (let e: HTMLElement | null = el; e && e !== paper; e = e.offsetParent as HTMLElement | null) top += e.offsetTop;
        return { top, bottom: top + el.offsetHeight, height: el.offsetHeight };
      };

      // 1 — where to tear. Read the flow as it would be with no tears: every
      // spacer already open is subtracted from what follows it, so nothing in
      // the DOM is touched (writing to it here would fight React's styles).
      const kids: HTMLElement[] = [];
      const bottoms: number[] = [];
      const gapTops: number[] = [];
      let opened = 0;
      for (const el of Array.from(body.children) as HTMLElement[]) {
        const r = boxOf(el);
        if (el.classList.contains('paper__gap')) {
          gapTops.push((r.top - paperTop) / s);
          opened += r.height;
          continue;
        }
        kids.push(el);
        bottoms.push((r.bottom - paperTop - opened) / s);
      }
      if (!kids.length) return;
      const naturalH = (paperH - opened) / s;

      // never tear straight after a heading, or just before a list — a list
      // always carries on from whatever introduced it
      const safe = bottoms.filter((_, i) => {
        const next = kids[i + 1]?.tagName;
        return !/^H[1-6]$/.test(kids[i].tagName) && next !== 'OL' && next !== 'UL';
      });
      const breakIdx = new Set(paginate(safe, naturalH, PAGE_TARGET_H).map((y) => bottoms.indexOf(y)));
      if (!sameSet(breakIdx, breakAfter)) {
        setBreakAfter(breakIdx); // the sheets are placed on the pass after the spacers open
        return;
      }

      // 2 — the sheets, placed off where the spacers actually landed rather
      // than worked out, so no margin rule shifting round a tear can put a
      // sheet out of step with the text it carries
      const tops = [0, ...gapTops.map((t) => t + PAGE_AIR_BOTTOM + PAGE_GAP)];
      const ends = [...gapTops.map((t) => t + PAGE_AIR_BOTTOM), paperH / s];
      // the holes run on as one strip: each sheet's place on it is its top
      // less the open gaps above it
      const paperLen = ends[ends.length - 1] - gapTops.length * PAGE_GAP;
      const globalHoles = allHoleYs(paperLen);
      const nextPages: Page[] = tops.map((top, i) => {
        const h = ends[i] - top;
        return { top, h, holes: pageHoleYs(globalHoles, top - i * PAGE_GAP, h) };
      });
      setPages((prev) => (samePages(prev, nextPages) ? prev : nextPages));
    };

    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(paper, { box: 'border-box' });
    return () => ro.disconnect();
  }, [blog.blocks, breakAfter]);

  return (
    <>
      {pages.map((p, i) => (
        <PaperSheet key={i} top={p.top} h={p.h} holes={p.holes} />
      ))}
      <p className="paper__stamp">
        <span aria-hidden="true">·</span> Declassified <span aria-hidden="true">·</span>
      </p>
      {also && (
        <p className="paper__also">
          <span className="paper__also-lead">Also find this on</span>
          <a className="medium" href={also.href} target="_blank" rel="noopener noreferrer">
            <img className="medium__mark" src={also.mark} alt="" draggable={false} />
            <span>{also.name}</span>
          </a>
        </p>
      )}
      <div className="paper__content">
        <h1 className="paper__head">{blog.heading ?? blog.title}</h1>
        {(blog.author || blog.date) && (
          <p className="paper__date">
            {blog.author}
            {blog.author && blog.date && <span className="paper__dot" aria-hidden="true" />}
            {blog.date}
          </p>
        )}
        <ShareButton />
        <span className="paper__hr" aria-hidden="true" />
        <div className="paper__body" ref={bodyRef}>
          {blog.blocks.map((bl, i) => (
            <Fragment key={i}>
              {breakAfter.has(i - 1) && <div className="paper__gap" style={{ height: `calc(${PAGE_BREAK_H}px * var(--s))` }} aria-hidden="true" />}
              {renderBlock(bl, i)}
            </Fragment>
          ))}
        </div>
      </div>
      <p className="paper__end">
        <Spark />
        <span>The End</span>
        <Spark />
      </p>
    </>
  );
}

function Spark() {
  return (
    <svg className="spark" viewBox="0 0 21 21" aria-hidden="true">
      <path
        d="M10.5 0c1 5.5 5 9.5 10.5 10.5C15.5 11.5 11.5 15.5 10.5 21 9.5 15.5 5.5 11.5 0 10.5 5.5 9.5 9.5 5.5 10.5 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

function samePages(a: Page[], b: Page[]) {
  return a.length === b.length && a.every((p, i) => Math.abs(p.top - b[i].top) < 0.5 && Math.abs(p.h - b[i].h) < 0.5);
}
function sameSet(a: Set<number>, b: Set<number>) {
  return a.size === b.size && [...a].every((x) => b.has(x));
}
