'use client';

import { ArtImg, NarrowBlank } from './Card';
import { COVER_SIZES, coverSrcSet } from '@/lib/art';
import { useFromCard } from './ReaderShell';

/* The turn's two big pictures: the folder's body and its cover. Only the turn
   shows them. Visited directly, the open sheet lies over the body from the
   first frame and the cover is hidden, so there they are not downloaded
   (~600KB that used to hold back what is on screen). */
export function BodyArt({ src }: { src: string }) {
  return useFromCard() ? <ArtImg src={src} wideOnly /> : null;
}

export function CoverArt({ src }: { src: string }) {
  if (!useFromCard()) return null;
  return (
    <NarrowBlank>
      <img className="folder-cover__art" src={src} srcSet={coverSrcSet(src)} sizes={COVER_SIZES} alt="" draggable={false} />
    </NarrowBlank>
  );
}
