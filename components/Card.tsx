/* plain <img>: the art is positioned in % of the card, not sized by next/image */
import type { StickerSpot } from '@/lib/content';
import { ART_BOX, ART_SIZES, BLANK_GIF, CARD_H, CARD_W, NARROW, artSrcSet, cardArt, coverFlatBox } from '@/lib/art';
import Stitch, { CoverStitch } from './Stitch';

/* where an export's canvas sits on the card box — the stitch overlay is laid
   out from the same numbers, so it lands on the artwork to the pixel rather
   than on the card box, which is 0.04% smaller */
export function artBoxStyle(src: string) {
  const [cw, ch, ox, oy] = ART_BOX[src];
  return {
    left: `${((-ox / CARD_W) * 100).toFixed(4)}%`,
    top: `${((-oy / CARD_H) * 100).toFixed(4)}%`,
    width: `${((cw / CARD_W) * 100).toFixed(4)}%`,
    height: `${((ch / CARD_H) * 100).toFixed(4)}%`,
  };
}

/* one export, placed so its panel lands exactly on the card box */
export function ArtImg({
  src,
  className = '',
  sizes = ART_SIZES,
  wideOnly = false,
  lazy = false,
}: {
  src: string;
  className?: string;
  sizes?: string;
  /* not drawn in the narrow layout, so not downloaded there either */
  wideOnly?: boolean;
  lazy?: boolean;
}) {
  const srcSet = artSrcSet(src);
  const img = (
    <img
      className={`folder__art ${className}`.trim()}
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading={lazy ? 'lazy' : undefined}
      style={artBoxStyle(src)}
    />
  );
  return wideOnly ? <NarrowBlank>{img}</NarrowBlank> : img;
}

/* <picture> whose narrow source is a 1px gif: the browser picks it under 900px
   and never fetches the real file */
export function NarrowBlank({ children }: { children: React.ReactNode }) {
  return (
    <picture>
      <source media={NARROW} srcSet={BLANK_GIF} />
      {children}
    </picture>
  );
}

/* a card's two pictures: the closed folder, and the one opened a little,
   which cross-fades in on hover, with the dashed border drawn over them.

   The border is components/Stitch.tsx and NOT the one the exports came with.
   Each panel export carried its own: a <g opacity="0.4"> holding a soft-light
   blurred copy and a crisp drop-shadowed one. Drawing this overlay on top of
   that put two dashed strokes a hair apart, which read as one soft, blurred
   border — so that group has been taken out of the three panel SVGs (the copy
   inside their grain mask stays, or the texture loses its edge).

   Having it here rather than in the file is what makes it tunable: the weight
   is pinned to real px with non-scaling-stroke, and the colours, the layer blur
   and the drop shadow are the --stitch-* variables, which are Figma's stroke
   and effects fields one for one. */
export function CardArt({ slug, hover = true }: { slug: string; hover?: boolean }) {
  const art = cardArt(slug);
  return (
    <>
      <ArtImg src={art.base} />
      {hover && <ArtImg src={art.hover} className="folder__art--hover" />}
      <Stitch src={art.base} />
    </>
  );
}

/* The front cover, lying on the card in the card's own orientation — the one
   layer that tells "<Colour> folder transition in 2nd screen.svg" apart from
   the panel underneath it. Off by default; a pick fades it on, and because the
   panel it covers is the very same picture the composite is built from, there
   is nothing to see in the switch itself. */
export function CardCover({ slug, theme }: { slug: string; theme: string }) {
  const art = cardArt(slug);
  const [y, w, h] = coverFlatBox(theme);
  return (
    <span
      className="folder__cover"
      aria-hidden="true"
      style={{
        left: 0,
        top: `${((y / CARD_H) * 100).toFixed(4)}%`,
        width: `${((w / CARD_W) * 100).toFixed(4)}%`,
        height: `${((h / CARD_H) * 100).toFixed(4)}%`,
      }}
    >
      {/* Only seen once a card is picked, so it is not fetched with the page:
         its source waits in data-* until HomeView's loadCovers() fills it in,
         once the page has appeared (or on a press, if that comes first).
         Fetched with the page, the three covers (~565KB) took bandwidth from
         the folders themselves and held the first reveal back. */}
      <img
        className="folder__cover-art"
        data-src={art.coverFlat}
        data-srcset={[1024, 1536].map((w) => `${art.coverFlat.replace(/\.webp$/, `-${w}.webp`)} ${w}w`).concat(`${art.coverFlat} 2048w`).join(', ')}
        data-sizes={ART_SIZES}
        alt=""
        draggable={false}
        fetchPriority="low"
      />
      {/* the same thread the reader's cover carries, turned with it */}
      <CoverStitch src={art.base} orient="card" />
    </span>
  );
}

/* `box` is the design size the coordinates were measured against, so the same
   list works on the full card and on the smaller end-section card */
export function StickerLayer({ list, box = [CARD_W, CARD_H] }: { list: StickerSpot[]; box?: [number, number] }) {
  const [W, H] = box;
  return (
    <div className="folder__stickers">
      {list.map((s, i) => (
        <img
          key={i}
          src={s.src}
          alt=""
          draggable={false}
          style={{ left: `${(s.x / W) * 100}%`, top: `${(s.y / H) * 100}%`, width: `${(s.w / W) * 100}%` }}
        />
      ))}
    </div>
  );
}
