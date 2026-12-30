import { ART_SIZES, COVER_SIZES, HOME_STICKERS, NARROW, artSrcSet, cardArt, coverSrcSet } from './art';
import { BLOGS, getBlog } from './content';

/* Fetching and decoding a page's pictures before it is opened, so that it
   opens whole. The reader is warmed from home, home from the reader. */

/* Kept, not just loaded: while an Image is referenced the browser hands the
   next <img> with the same source the same bitmap, with no request at all. */
const kept = new Map<string, { img: HTMLImageElement; ready: Promise<void> }>();

type Pic = { src: string; srcSet?: string; sizes?: string };

function load({ src, srcSet, sizes }: Pic, urgent: boolean): Promise<void> {
  const had = kept.get(src);
  if (had) {
    if (urgent) had.img.fetchPriority = 'high';
    return had.ready;
  }
  const img = new Image();
  img.fetchPriority = urgent ? 'high' : 'low';
  if (srcSet) {
    // the same candidate the page's own <img> will pick, not the largest
    img.sizes = sizes ?? '';
    img.srcset = srcSet;
  }
  img.src = src;
  const ready = img.decode().catch(() => {
    kept.delete(src); // try again next time it is wanted
  });
  kept.set(src, { img, ready });
  return ready;
}

const all = (pics: Pic[], urgent: boolean) => Promise.all(pics.map((p) => load(p, urgent))).then(() => {});
const art = (src: string): Pic => ({ src, srcSet: artSrcSet(src), sizes: ART_SIZES });
const plain = (src: string): Pic => ({ src });

export const LOGO = {
  src: '/assets/folder/pop-logo-991.webp',
  srcSet: '/assets/folder/pop-logo-496.webp 496w, /assets/folder/pop-logo-991.webp 991w',
  sizes: '17vw',
};

/* what the open folder draws whichever blog is in it */
const READER_UI = ['/assets/folder/grain.webp', '/assets/ui/paper-noise.svg'];
const READER_BITS = [
  '/assets/ui/clip.webp',
  '/assets/ui/medium.webp',
  '/assets/ui/substack.svg',
  '/assets/ui/chevron.svg',
  '/assets/ui/arrow.svg',
  '/assets/ui/divider.svg',
];
const TV_UI = ['/assets/ui/tv-set.webp', '/assets/ui/tv-screen.webp', '/assets/ui/play.svg', '/assets/ui/tv-grain.webp'];

/* The pictures the CSS and the SVGs draw on a reader's first screen: they have
   no <img> to wait for, so the gate is told about them (ReaderShell). */
export function readerHidden(slug: string): string[] {
  const narrow = window.matchMedia(NARROW).matches;
  const tv = getBlog(slug)?.blocks.some((b) => b.type === 'tvVideo');
  return [...(narrow ? READER_UI.slice(1) : READER_UI), ...(tv ? TV_UI : [])];
}

/* everything a folder shows as it turns and opens; resolves when it can */
export function warmReader(slug: string, urgent = false): Promise<void> {
  const blog = getBlog(slug);
  // the narrow reader has no folder to turn, so there is nothing to warm
  if (!blog || window.matchMedia(NARROW).matches) return Promise.resolve();
  const { fold, cover } = cardArt(slug);
  const tv = blog.blocks.flatMap((b) => (b.type === 'tvVideo' ? [...TV_UI, ...(b.poster ? [b.poster] : [])] : []));
  return all(
    [art(fold), { src: cover, srcSet: coverSrcSet(cover), sizes: COVER_SIZES }, ...[...READER_UI, ...READER_BITS, ...blog.stickers.map((s) => s.src), ...tv].map(plain)],
    urgent,
  );
}

export function warmHome(): Promise<void> {
  return all(
    [
      LOGO,
      ...BLOGS.map((b) => art(cardArt(b.slug).base)),
      ...BLOGS.flatMap((b) => (HOME_STICKERS[b.slug] ?? []).map((s) => plain(s.src))),
    ],
    false,
  );
}

/* `ready`, or `ms`, whichever is first */
export const atMost = (ms: number, ready: Promise<void>) =>
  Promise.race([ready, new Promise<void>((r) => setTimeout(r, ms))]);

/* how long a pick waits for its folder's pictures before opening without them */
export const ART_WAIT_MS = 4000;
