'use client';

import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { StickerSpot } from '@/lib/content';
import { NarrowBlank } from './Card';

/* When the stickers are pressed on, once the flap has landed (globals.css,
   "stick"). The order is shuffled on every visit and the gaps between them
   uneven — a hand placing stickers, not a metronome. */
const STICK_LEAD = 40; // after the flap lands, before the first one
const STICK_GAP: [number, number] = [50, 100]; // between one and the next, ms

/* draggable stickers inside the open folder */
export default function Stickers({ list }: { list: StickerSpot[] }) {
  const layer = useRef<HTMLDivElement>(null);
  /* chosen on the client only: a random order in the server render would not
     match the hydrated one */
  const [delays, setDelays] = useState<{ at: number; turn: number }[] | null>(null);
  useLayoutEffect(() => {
    const order = list.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const d: { at: number; turn: number }[] = [];
    let t = STICK_LEAD;
    order.forEach((n, k) => {
      if (k) t += STICK_GAP[0] + Math.round(Math.random() * (STICK_GAP[1] - STICK_GAP[0]));
      // each comes down from its own slight angle, either way, 2–5°
      d[n] = { at: t, turn: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3) };
    });
    setDelays(d);
  }, [list]);
  return (
    <div className={`stickers${delays ? ' is-ready' : ''}`} ref={layer}>
      {list.map((s, i) => (
        <Sticker key={i} spot={s} bounds={layer} stick={delays?.[i]} />
      ))}
    </div>
  );
}

type Grab = { dx: number; dy: number; w: number; h: number; b: DOMRect };

function Sticker({
  spot,
  bounds,
  stick,
}: {
  spot: StickerSpot;
  bounds: React.RefObject<HTMLDivElement | null>;
  stick?: { at: number; turn: number };
}) {
  // null = still at its Figma slot (scales with --s); once dragged it's in real px
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [held, setHeld] = useState(false);
  const grab = useRef<Grab | null>(null);

  function down(e: PointerEvent<HTMLSpanElement>) {
    if (!bounds.current) return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    grab.current = {
      dx: e.clientX - r.left,
      dy: e.clientY - r.top,
      w: r.width,
      h: r.height,
      b: bounds.current.getBoundingClientRect(),
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(true);
  }

  function move(e: PointerEvent<HTMLSpanElement>) {
    const g = grab.current;
    if (!g) return;
    const x = e.clientX - g.b.left - g.dx;
    const y = e.clientY - g.b.top - g.dy;
    setPos({
      left: Math.max(-40, Math.min(x, g.b.width - g.w + 40)),
      top: Math.max(-40, Math.min(y, g.b.height - g.h + 40)),
    });
  }

  function up() {
    grab.current = null;
    setHeld(false);
  }

  /* The shadow is two black silhouettes of the sticker, blurred once — a soft
     far one and a tight near one — that fade and move under it. Animating the
     shadow itself (a drop-shadow filter) made the browser repaint every sticker
     on every frame of its landing, a stall on slower machines; these are
     drawn once and only faded and moved. Hidden in the narrow layout, so none
     of the three is downloaded there. */
  return (
    <span
      className={`sticker${held ? ' is-held' : ''}`}
      style={{
        left: pos ? `${pos.left}px` : `calc(${spot.x}px * var(--s))`,
        top: pos ? `${pos.top}px` : `calc(${spot.y}px * var(--s))`,
        width: `calc(${spot.w}px * var(--s))`,
        ['--stick-delay' as string]: stick ? `${stick.at}ms` : undefined,
        ['--stick-turn' as string]: stick ? `${stick.turn.toFixed(2)}deg` : undefined,
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <StickerArt src={spot.src} />
    </span>
  );
}

function StickerArt({ src }: { src: string }) {
  return (
    <>
      <NarrowBlank>
        <img className="sticker__shadow sticker__shadow--far" src={src} alt="" draggable={false} />
      </NarrowBlank>
      <NarrowBlank>
        <img className="sticker__shadow sticker__shadow--near" src={src} alt="" draggable={false} />
      </NarrowBlank>
      <NarrowBlank>
        <img className="sticker__art" src={src} alt="" draggable={false} />
      </NarrowBlank>
    </>
  );
}

/* The same stickers, still, on the inside of the cover (CoverBack), so they
   swing over with it already stuck on and land exactly where the real ones are
   (globals.css, .stickers-still). Only seen during the opening: once the cover
   lands it is hidden and the real, draggable ones take over. */
export function StickersStill({ list }: { list: StickerSpot[] }) {
  return (
    <div className="stickers-still" aria-hidden="true">
      {list.map((s, i) => (
        <span
          key={i}
          className="sticker"
          style={{ left: `calc(${s.x}px * var(--s))`, top: `calc(${s.y}px * var(--s))`, width: `calc(${s.w}px * var(--s))` }}
        >
          <StickerArt src={s.src} />
        </span>
      ))}
    </div>
  );
}
