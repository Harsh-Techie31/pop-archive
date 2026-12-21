'use client';

/* A dev-only panel for settling how a picked folder turns, so it takes dragging
   a number rather than a prompt per value.

   The sequence it edits has two parts (lib/turnVars.ts):
     · the settle — the folders that weren't picked run off the bottom and the
       background fades to a plain #171717, while the picked one sits still
     · the turn — that same folder rotates and lands in the reader's box

   Values are kept in localStorage, so they survive the navigation from the
   home page to the reader, which is where the turn actually plays. Replay goes
   back and picks the same folder again, so a change can be watched without
   clicking twice. Nothing here ships: layout.tsx mounts it only when NODE_ENV
   is 'development', and the panel's own CSS lives in this file rather than in
   globals.css so it leaves the production bundle with the component. */

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { BLOGS } from '@/lib/content';
import {
  EASE_PRESETS,
  TURN_DEFAULTS,
  clearTurnVars,
  easeCss,
  exitSpan,
  readTurnVars,
  scaleToTotal,
  totalMs,
  turnCssText,
  writeTurnVars,
  type Ease,
  type TurnVars,
} from '@/lib/turnVars';

/* The folder the panel replays, and whether the panel was left open. Kept here
   rather than in turnVars because they are about using the panel, not about the
   move being tuned. It starts open: a collapsed pill on a dark page is easy to
   miss, and the point of this is to be found. */
const LAST = 'pop-turn-last';
const OPEN = 'pop-turn-open';

const CSS = `
.tn-pill,
.tn-panel{
  position:fixed;
  left:16px;
  /* clear of Next's dev badge, which sits in the same corner */
  bottom:58px;
  z-index:9999;
  font:12px/1.4 var(--font-figtree,system-ui),system-ui,sans-serif;
  color:#E8E8E8;
}
.tn-pill{
  padding:8px 14px;
  border:1px solid #6E8FD0;
  border-radius:999px;
  background:#2B3C5Bee;
  color:#EAF1FF;
  font-weight:600;
  backdrop-filter:blur(8px);
  box-shadow:0 4px 18px #0007;
  cursor:pointer;
}
.tn-pill:hover{background:#39507A;}
.tn-panel{
  width:272px;
  /* 58 of bottom offset plus 18 of air, so a short window scrolls the panel
     rather than pushing its top off the screen */
  max-height:calc(100vh - 76px);
  overflow:auto;
  padding:10px;
  border:1px solid #303030;
  border-radius:10px;
  background:#161616f2;
  backdrop-filter:blur(10px);
  box-shadow:0 12px 32px #0009;
}
.tn-panel header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin-bottom:6px;
}
.tn-panel header strong{font-weight:600;letter-spacing:.01em;}
.tn-panel header button{
  border:1px solid transparent;
  border-radius:6px;
  background:none;
  color:inherit;
  font:inherit;
  padding:2px 4px;
  cursor:pointer;
}
.tn-panel footer{display:flex;gap:6px;margin-top:9px;}
.tn-panel footer button{
  flex:1 1 auto;
  border:1px solid #333;
  border-radius:6px;
  background:#202020;
  color:inherit;
  font:inherit;
  padding:4px 8px;
  cursor:pointer;
}
.tn-panel footer button:hover{background:#2A2A2A;}
.tn-panel footer button.tn-go{background:#2B3C5B;border-color:#3C557F;}
.tn-panel footer button.tn-go:hover{background:#344970;}
.tn-panel section{border-top:1px solid #282828;padding:7px 0 3px;}
.tn-panel h4{
  margin:0 0 5px;
  font-size:10px;
  font-weight:600;
  letter-spacing:.08em;
  text-transform:uppercase;
  color:#8A8A8A;
}
.tn-row{display:flex;align-items:center;gap:8px;margin-bottom:4px;}
.tn-label{flex:1 1 auto;color:#B4B4B4;}
.tn-scrub{cursor:ew-resize;user-select:none;touch-action:none;}
.tn-field{
  display:flex;
  align-items:center;
  gap:4px;
  flex:0 0 auto;
}
.tn-field input[type=number]{
  width:62px;
  padding:3px 6px;
  border:1px solid #333;
  border-radius:5px;
  background:#0F0F0F;
  color:#EDEDED;
  font:inherit;
  text-align:right;
}
.tn-field i{font-style:normal;color:#7A7A7A;width:20px;}
.tn-pair{display:flex;gap:10px;}
/* Two fields on one line: the label shrinks to its letter and the field takes
   the rest, which is the opposite of a full-width row and needs saying, or the
   inputs collapse to nothing against a 0 flex-basis. */
.tn-pair > label{flex:1 1 0;min-width:0;margin-bottom:4px;}
.tn-pair .tn-label{flex:0 0 auto;}
.tn-pair .tn-field{flex:1 1 auto;min-width:0;}
.tn-pair .tn-field input[type=number]{width:100%;min-width:0;}
.tn-note{
  margin:5px 0 0;
  color:#7D7D7D;
  font-size:10.5px;
  line-height:1.5;
}
.tn-note b{color:#D8D8D8;font-weight:600;}
.tn-ease{
  display:flex;
  gap:6px;
  align-items:center;
  margin-bottom:5px;
}
.tn-ease select{
  flex:1 1 auto;
  padding:3px 6px;
  border:1px solid #333;
  border-radius:5px;
  background:#0F0F0F;
  color:#EDEDED;
  font:inherit;
}
.tn-bez{display:flex;gap:4px;}
.tn-bez input{
  width:100%;
  padding:3px 4px;
  border:1px solid #333;
  border-radius:5px;
  background:#0F0F0F;
  color:#EDEDED;
  font:10px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;
  text-align:center;
}
.tn-curve{
  display:block;
  width:100%;
  height:56px;
  margin:6px 0 2px;
  border:1px solid #282828;
  border-radius:6px;
  background:#0F0F0F;
}
.tn-panel pre{
  margin:8px 0 0;
  max-height:150px;
  overflow:auto;
  padding:7px;
  border-radius:6px;
  background:#0F0F0F;
  color:#9FB8D8;
  font:10px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;
  white-space:pre;
}
`;

const round = (n: number, step: number) => {
  const dp = Math.max(0, -Math.floor(Math.log10(step)));
  return +n.toFixed(Math.min(dp, 4));
};
const clamp = (n: number, min?: number, max?: number) =>
  Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));

/* one numeric field, Figma-style: label on the left, value and unit on the
   right, draggable by the label like Figma's scrubbable inputs */
function Num({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
  unit,
  onStart,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  /* called as an edit begins — a scrub or a focus — before any onChange */
  onStart?: () => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
}) {
  const drag = useRef<{ x: number; from: number } | null>(null);
  return (
    <label className="tn-row">
      <span
        className="tn-label tn-scrub"
        title="drag to scrub"
        onPointerDown={(e) => {
          onStart?.();
          drag.current = { x: e.clientX, from: value };
          (e.target as Element).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          onChange(clamp(round(d.from + (e.clientX - d.x) * step, step), min, max));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        {label}
      </span>
      <span className="tn-field">
        <input
          type="number"
          value={value}
          step={step}
          min={min}
          max={max}
          onFocus={onStart}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            onChange(Number.isFinite(n) ? clamp(n, min, max) : 0);
          }}
        />
        {unit ? <i>{unit}</i> : null}
      </span>
    </label>
  );
}

/* the curve, drawn, because four numbers say very little about how a move will
   feel — the steeper the line at a point, the faster it is moving there */
function Curve({ ease }: { ease: Ease }) {
  const [x1, y1, x2, y2] = ease;
  const W = 240;
  const H = 54;
  const px = (x: number) => 6 + x * (W - 12);
  const py = (y: number) => H - 5 - y * (H - 10);
  return (
    <svg className="tn-curve" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <line x1={px(0)} y1={py(0)} x2={px(1)} y2={py(1)} stroke="#2E2E2E" strokeDasharray="3 3" />
      <path
        d={`M ${px(0)} ${py(0)} C ${px(x1)} ${py(y1)}, ${px(x2)} ${py(y2)}, ${px(1)} ${py(1)}`}
        fill="none"
        stroke="#7FA7E8"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export default function TurnTuner() {
  const [open, setOpen] = useState(true);
  const [v, setV] = useState<TurnVars>(TURN_DEFAULTS);
  const [slug, setSlug] = useState(BLOGS[0].slug);
  const router = useRouter();
  const path = usePathname();
  /* The set the total is rescaled from. Taken when an edit of the total begins,
     so typing 1, 10, 100, 1000 scales the original four times rather than
     compounding three rounded intermediates into the fourth. */
  const totalBase = useRef<TurnVars | null>(null);

  // the saved set, once, on the client
  useEffect(() => {
    setV(readTurnVars());
    try {
      const last = window.localStorage.getItem(LAST);
      if (last && BLOGS.some((b) => b.slug === last)) setSlug(last);
      if (window.localStorage.getItem(OPEN) === '0') setOpen(false);
    } catch {
      /* nothing saved */
    }
  }, []);

  const show = useCallback((next: boolean) => {
    setOpen(next);
    try {
      window.localStorage.setItem(OPEN, next ? '1' : '0');
    } catch {
      /* it just won't be remembered */
    }
  }, []);

  const set = useCallback((patch: Partial<TurnVars>) => {
    setV((prev) => {
      const next = { ...prev, ...patch };
      writeTurnVars(next);
      return next;
    });
  }, []);

  /* Replay: home, then pick the same folder again once it's laid out. The pick
     goes through the card's own click handler, so it is the real sequence and
     not a reconstruction of it. */
  const replay = useCallback(() => {
    try {
      window.localStorage.setItem(LAST, slug);
    } catch {
      /* fine — replay just won't be remembered */
    }
    const pick = () => {
      const i = BLOGS.findIndex((b) => b.slug === slug);
      const card = document.querySelectorAll<HTMLElement>('.view--home .folder')[i];
      if (card) card.click();
      else setTimeout(pick, 90);
    };
    if (path === '/') setTimeout(pick, 60);
    else {
      router.push('/');
      setTimeout(pick, 420);
    }
  }, [path, router, slug]);

  if (!open) {
    return (
      <>
        <style>{CSS}</style>
        <button className="tn-pill" onClick={() => show(true)}>
          ⚙ Selection
        </button>
      </>
    );
  }

  const preset = EASE_PRESETS.find((p) => p.value.every((n, i) => n === v.ease[i]));
  const bez = (i: number, n: number) => {
    const next = [...v.ease] as Ease;
    next[i] = clamp(n, i % 2 === 0 ? 0 : -3, i % 2 === 0 ? 1 : 3);
    set({ ease: next });
  };

  /* what the numbers come to on screen, so a nudge can be read as a position
     rather than only as an offset */
  const landX = round(472.43 + v.endX, 0.01);
  const landY = round(275.87 + v.endY, 0.01);

  return (
    <>
      <style>{CSS}</style>
      <div className="tn-panel">
        <header>
          <strong>Selection</strong>
          <button onClick={() => show(false)} aria-label="close">
            ×
          </button>
        </header>

        <section>
          <h4>Total — click to open</h4>
          <Num
            label="Whole open"
            value={totalMs(v)}
            onStart={() => {
              totalBase.current = v;
            }}
            onChange={(n) => set(scaleToTotal(totalBase.current ?? v, n))}
            step={10}
            min={100}
            max={6000}
            unit="ms"
          />
          <p className="tn-note">
            Settle + turn + hold + cover. Changing this rescales every timing below by the same
            factor, so the feel stays and only the speed moves.
          </p>
        </section>

        <section>
          <h4>Settle — before it turns</h4>
          <Num
            label="Turn begins at"
            value={v.settleMs}
            onChange={(n) => set({ settleMs: n })}
            step={10}
            min={0}
            max={3000}
            unit="ms"
          />
          <Num
            label="Each folder out"
            value={v.exitMs}
            onChange={(n) => set({ exitMs: n })}
            step={10}
            min={60}
            max={2000}
            unit="ms"
          />
          <Num
            label="Gap between them"
            value={v.exitStaggerMs}
            onChange={(n) => set({ exitStaggerMs: n })}
            step={10}
            min={0}
            max={1200}
            unit="ms"
          />
          <Num
            label="Background fade"
            value={v.fadeMs}
            onChange={(n) => set({ fadeMs: n })}
            step={10}
            min={0}
            max={3000}
            unit="ms"
          />
          <Num
            label="Stickers → cover"
            value={v.swapMs}
            onChange={(n) => set({ swapMs: n })}
            step={10}
            min={0}
            max={2000}
            unit="ms"
          />
          <p className="tn-note">
            The two that weren&rsquo;t picked leave one after the other, in a different order each
            time, and the last is clear at <b>{exitSpan(v, BLOGS.length - 1)}ms</b> — set the
            background fade to that and they land together. The picked one holds still while its
            stickers go and its cover comes on, which is the switch to the transition artwork.
          </p>
        </section>

        <section>
          <h4>Rotation</h4>
          <Num
            label="Rotation"
            value={v.rotateDeg}
            onChange={(n) => set({ rotateDeg: n })}
            step={1}
            min={-360}
            max={360}
            unit="°"
          />
          <Num
            label="Duration"
            value={v.rotateMs}
            onChange={(n) => set({ rotateMs: n })}
            step={10}
            min={60}
            max={4000}
            unit="ms"
          />
          <p className="tn-note">
            Turned about the folder&rsquo;s own middle, clockwise as you see it.{' '}
            <b>90°</b> is the quarter that takes the card from landscape to the upright folder the
            reader lands on
            {v.rotateDeg === 90 ? '' : ` — this is ${v.rotateDeg}°, so it won't land square`}.
          </p>
        </section>

        <section>
          <h4>Cover — once it&rsquo;s upright</h4>
          <Num
            label="Hold at 90°"
            value={v.holdMs}
            onChange={(n) => set({ holdMs: n })}
            step={10}
            min={0}
            max={3000}
            unit="ms"
          />
          <Num
            label="Cover opens"
            value={v.openMs}
            onChange={(n) => set({ openMs: n })}
            step={10}
            min={60}
            max={3000}
            unit="ms"
          />
          <p className="tn-note">
            The folder sits upright for the hold, then the cover swings off its fold and the
            document is under it.
          </p>
        </section>

        <section>
          <h4>Position as it turns</h4>
          <div className="tn-pair">
            <Num label="X" value={v.startX} onChange={(n) => set({ startX: n })} step={1} />
            <Num label="Y" value={v.startY} onChange={(n) => set({ startY: n })} step={1} />
          </div>
          <Num
            label="Scale"
            value={v.startScale}
            onChange={(n) => set({ startScale: n })}
            step={0.01}
            min={0.1}
            max={3}
            unit="×"
          />
          <p className="tn-note">
            Design px from the card&rsquo;s own spot, which is wherever that folder was sitting when
            it was picked — so <b>0 / 0</b> is &ldquo;begins exactly where it already is&rdquo;.
          </p>
        </section>

        <section>
          <h4>Position once rotated</h4>
          <div className="tn-pair">
            <Num label="X" value={v.endX} onChange={(n) => set({ endX: n })} step={1} />
            <Num label="Y" value={v.endY} onChange={(n) => set({ endY: n })} step={1} />
          </div>
          <Num
            label="Scale"
            value={v.endScale}
            onChange={(n) => set({ endScale: n })}
            step={0.01}
            min={0.1}
            max={3}
            unit="×"
          />
          <p className="tn-note">
            Design px from the Figma landing, so <b>0 / 0</b> is the frame&rsquo;s own spot. Lands
            at{' '}
            <b>
              {landX} / {landY}
            </b>
            .
          </p>
        </section>

        <section>
          <h4>Curve</h4>
          <div className="tn-ease">
            <select
              value={preset ? preset.name : 'custom'}
              onChange={(e) => {
                const p = EASE_PRESETS.find((q) => q.name === e.target.value);
                if (p) set({ ease: [...p.value] as Ease });
              }}
            >
              {!preset ? <option value="custom">Custom</option> : null}
              {EASE_PRESETS.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="tn-bez">
            {v.ease.map((n, i) => (
              <input
                key={i}
                value={n}
                inputMode="decimal"
                onChange={(e) => {
                  const x = parseFloat(e.target.value);
                  if (Number.isFinite(x)) bez(i, x);
                }}
              />
            ))}
          </div>
          <Curve ease={v.ease} />
          <p className="tn-note">
            {preset ? preset.note : 'custom'} — <b>{easeCss(v.ease)}</b>
          </p>
        </section>

        <section>
          <h4>Replay</h4>
          <div className="tn-ease">
            <select value={slug} onChange={(e) => setSlug(e.target.value)}>
              {BLOGS.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>
          <pre>{turnCssText(v)}</pre>
        </section>

        <footer>
          <button className="tn-go" onClick={replay}>
            Play
          </button>
          <button
            onClick={() => {
              clearTurnVars();
              setV(TURN_DEFAULTS);
            }}
          >
            Reset
          </button>
          <button onClick={() => void navigator.clipboard?.writeText(turnCssText(v))}>Copy</button>
        </footer>
      </div>
    </>
  );
}
