'use client';

/* A dev-only panel for settling the dashed border's look, so it takes dragging
   a number rather than a prompt per value.

   It writes the --stitch-* variables straight onto <html>, so every folder on
   the page — the cards, the reader's turned folder, the pieces past the art's
   end — restyles as you type. Nothing here ships: layout.tsx mounts it only
   when NODE_ENV is 'development', so it is absent from a production build.

   The fields are Figma's, with Figma's units: lengths in px, opacities in
   percent. Copy CSS gives the block to paste into :root in globals.css, which
   is what makes a choice permanent — the panel itself only overrides. */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  STITCH_DEFAULTS,
  stitchCssText,
  stitchCssVars,
  type StitchVars,
} from '@/lib/stitchVars';

const STORE = 'pop-stitch-vars';

/* Saved values are stamped with the defaults they were tuned against. When the
   committed border changes in globals.css the stamp no longer matches and the
   old values are dropped, so a finalised look is never masked by whatever was
   left in someone's panel. */
const SIG = JSON.stringify(STITCH_DEFAULTS);

/* The panel's own styles live here rather than in globals.css so that they are
   dropped from a production build along with the component. Deliberately
   plain: this is an instrument, not part of the site. */
const CSS = `
.st-pill,
.st-panel{
  position:fixed;
  right:16px;
  bottom:16px;
  z-index:9999;
  font:12px/1.4 var(--font-figtree,system-ui),system-ui,sans-serif;
  color:#E8E8E8;
}
.st-pill{
  padding:7px 12px;
  border:1px solid #333;
  border-radius:999px;
  background:#1A1A1Aee;
  backdrop-filter:blur(8px);
  cursor:pointer;
}
.st-pill:hover{background:#242424ee;}
.st-panel{
  width:248px;
  padding:10px;
  border:1px solid #303030;
  border-radius:10px;
  background:#161616f2;
  backdrop-filter:blur(10px);
  box-shadow:0 12px 32px #0009;
}
.st-panel header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin-bottom:6px;
}
.st-panel header strong{font-weight:600;letter-spacing:.01em;}
.st-panel header button,
.st-panel footer button{
  border:1px solid #333;
  border-radius:6px;
  background:#202020;
  color:inherit;
  font:inherit;
  padding:3px 8px;
  cursor:pointer;
}
.st-panel header button{border-color:transparent;background:none;padding:2px 4px;}
.st-panel section{border-top:1px solid #282828;padding:7px 0 3px;}
.st-panel h4{
  margin:0 0 5px;
  font-size:10px;
  font-weight:600;
  letter-spacing:.08em;
  text-transform:uppercase;
  color:#8A8A8A;
}
.st-row{display:flex;align-items:center;gap:8px;margin-bottom:4px;}
.st-label{flex:1 1 auto;color:#B4B4B4;}
.st-scrub{cursor:ew-resize;user-select:none;touch-action:none;}
.st-field{
  display:flex;
  align-items:center;
  gap:3px;
  flex:0 0 86px;
  padding:3px 6px;
  border:1px solid #333;
  border-radius:5px;
  background:#1E1E1E;
}
.st-field:focus-within{border-color:#4D8BF0;}
.st-field input[type=number],
.st-field input[type=text]{
  width:100%;
  min-width:0;
  border:0;
  background:none;
  color:inherit;
  font:inherit;
  padding:0;
  outline:none;
}
.st-field i{color:#777;font-style:normal;}
.st-field input[type=number]::-webkit-outer-spin-button,
.st-field input[type=number]::-webkit-inner-spin-button{appearance:none;margin:0;}
.st-colour input[type=color]{
  flex:0 0 14px;
  width:14px;
  height:14px;
  padding:0;
  border:0;
  border-radius:3px;
  background:none;
  cursor:pointer;
}
.st-colour input[type=color]::-webkit-color-swatch-wrapper{padding:0;}
.st-colour input[type=color]::-webkit-color-swatch{border:1px solid #444;border-radius:3px;}
.st-panel footer{display:flex;gap:6px;justify-content:flex-end;padding-top:8px;}
.st-panel footer .st-primary{background:#2B6CD4;border-color:#2B6CD4;}
.st-field em{color:#777;font-style:normal;flex:1 1 auto;}
.st-clear{
  flex:0 0 auto;
  border:0;
  background:none;
  color:#777;
  font:inherit;
  padding:0 0 0 2px;
  cursor:pointer;
}
.st-clear:hover{color:#D8D8D8;}
.st-slide{display:flex;align-items:center;gap:8px;margin:2px 0 8px;}
.st-slide input[type=range]{
  flex:1 1 auto;appearance:none;height:4px;border-radius:2px;
  background:#3A3A3A;outline:none;margin:0;
}
.st-slide input[type=range]::-webkit-slider-thumb{
  appearance:none;width:14px;height:14px;border-radius:50%;
  background:#4D8BF0;border:none;cursor:pointer;
}
.st-live{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  margin:6px 0 2px;padding:6px 8px;border-radius:4px;
  background:#1C1C1C;border:1px solid #333;font-size:11px;
}
.st-live code{color:#9FD2A0;font-family:ui-monospace,monospace;}
.st-live.is-off code{color:#F0A882;}
.st-live span{color:#8A8A8A;}
.st-note{
  margin:8px 0 0;
  padding:6px 7px;
  border-radius:6px;
  background:#1C1C1C;
  color:#9A9A9A;
  line-height:1.5;
}
.st-note b{color:#D8D8D8;font-weight:600;}
.st-panel pre{
  margin:8px 0 0;
  max-height:132px;
  overflow:auto;
  padding:7px;
  border-radius:6px;
  background:#0F0F0F;
  color:#9FB8D8;
  font:10px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;
  white-space:pre;
}
`;


/* one numeric field, Figma-style: label on the left, value and unit on the
   right, draggable by the label like Figma's scrubbable inputs */
/* A plain range next to the number field. The number is exact, the range is
   for finding the value by eye — which is the whole job here, since a border
   this fine can only be judged by looking at it, not by reading a figure. */
function Slide({
  value,
  onChange,
  max,
  curve = 1,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  max: number;
  curve?: number;
  label: string;
}) {
  /* The useful band for a border this fine is the bottom tenth — by 0.1 the
     blur has already eaten the dash. A linear 0 → max put ten steps in there
     and the rest of the travel somewhere nobody wants. So the slider carries a
     curve: position p maps to max * p^curve, which at curve 2.5 spends about
     40% of its length under 0.1 and still reaches max at the far end. The
     readout is the real px value, so the curve is invisible except as feel. */
  const pos = Math.pow(Math.min(value, max) / max, 1 / curve);
  return (
    <div className="st-slide">
      <input
        type="range"
        min={0}
        max={1}
        step={0.001}
        value={pos}
        onChange={(e) => {
          const p = Number(e.target.value);
          onChange(Math.round(max * Math.pow(p, curve) * 1000) / 1000);
        }}
        aria-label={label}
      />
    </div>
  );
}

function Num({
  label,
  value,
  onChange,
  step = 0.1,
  min,
  max,
  unit,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
}) {
  const drag = useRef<{ x: number; from: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, from: value };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const next = d.from + (e.clientX - d.x) * step;
    onChange(clamp(round(next, step), min, max));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <label className="st-row">
      <span
        className="st-label st-scrub"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        title="drag to scrub"
      >
        {label}
      </span>
      <span className="st-field">
        <input
          type="number"
          value={value}
          step={step}
          min={min}
          max={max}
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

/* A colour the panel can force onto all three folders, or leave alone. Null is
   not "no colour" but "each folder keeps its own", so it needs a way back. */
function Colour({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string;
  value: string | null;
  fallback: string;
  onChange: (v: string | null) => void;
}) {
  return (
    <label className="st-row">
      <span className="st-label">{label}</span>
      <span className="st-field st-colour">
        <input
          type="color"
          value={value ?? fallback}
          onChange={(e) => onChange(e.target.value)}
        />
        {value === null ? (
          <em>per folder</em>
        ) : (
          <input
            type="text"
            value={value.replace('#', '').toUpperCase()}
            onChange={(e) => {
              const hex = e.target.value.replace(/[^0-9a-f]/gi, '').slice(0, 6);
              if (hex.length === 6) onChange(`#${hex}`);
            }}
          />
        )}
        {value === null ? null : (
          <button
            type="button"
            className="st-clear"
            title="back to each folder's own colour"
            onClick={() => onChange(null)}
          >
            ✕
          </button>
        )}
      </span>
    </label>
  );
}

const round = (n: number, step: number) => {
  const dp = (String(step).split('.')[1] || '').length;
  return parseFloat(n.toFixed(Math.max(dp, 2)));
};
const clamp = (n: number, min?: number, max?: number) =>
  min != null && n < min ? min : max != null && n > max ? max : n;

/* The folder is drawn at a design width of 1443.43 units and scaled to fit the
   window, so one Figma unit is only a fraction of a CSS px. Every length in
   this panel is CSS px — the stroke is deliberately pinned there so it cannot
   wash out when the folder is small — which means the same number means
   different things in Figma and here. This reports the conversion so a value
   can be carried between the two. */
const DESIGN_W = 1443.43;

function useDesignScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const read = () => {
      const svg = document.querySelector('.folder-stitch');
      if (svg) setScale(svg.getBoundingClientRect().width / DESIGN_W);
    };
    read();
    const t = setTimeout(read, 300);   // after the fit script has settled
    addEventListener('resize', read);
    return () => {
      clearTimeout(t);
      removeEventListener('resize', read);
    };
  }, []);
  return scale;
}

export default function StitchTuner() {
  const [v, setV] = useState<StitchVars>(STITCH_DEFAULTS);
  const [live, setLive] = useState('—');
  const scale = useDesignScale();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  /* restore the last session's numbers, and open straight away for ?tune */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved) {
        const { sig, vars } = JSON.parse(saved);
        if (sig === SIG && vars) setV({ ...STITCH_DEFAULTS, ...vars });
        else localStorage.removeItem(STORE);
      }
    } catch {
      /* ignore a bad or blocked store — the defaults are fine */
    }
    if (new URLSearchParams(location.search).has('tune')) setOpen(true);
  }, []);

  /* push every change onto <html>, where the folders read it */
  useEffect(() => {
    const el = document.documentElement;
    const vars = stitchCssVars(v);
    for (const [k, val] of Object.entries(vars)) {
      if (val === null) el.style.removeProperty(k);
      else el.style.setProperty(k, val);
    }
    try {
      localStorage.setItem(STORE, JSON.stringify({ sig: SIG, vars: v }));
    } catch {
      /* ignore */
    }
    /* read the layer blur back off the document — the computed value, whatever
       set it, so the panel reports the page rather than itself */
    setLive(getComputedStyle(el).getPropertyValue('--stitch-filter').trim() || 'none');
  }, [v]);

  const set = useCallback(
    <K extends keyof StitchVars>(k: K) =>
      (n: StitchVars[K]) =>
        setV((p) => ({ ...p, [k]: n })),
    [],
  );

  const reset = () => {
    setV(STITCH_DEFAULTS);
    try {
      localStorage.removeItem(STORE);
    } catch {
      /* ignore */
    }
    const el = document.documentElement;
    for (const k of Object.keys(stitchCssVars(STITCH_DEFAULTS))) el.style.removeProperty(k);
    /* the [v] effect runs straight after this and puts the defaults back on
       inline, so report what the page ends up with rather than assuming */
    requestAnimationFrame(() =>
      setLive(getComputedStyle(el).getPropertyValue('--stitch-filter').trim() || 'none'),
    );
  };

  const copy = async () => {
    await navigator.clipboard.writeText(stitchCssText(v));
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  if (!open) {
    return (
      <>
        <style>{CSS}</style>
        <button className="st-pill" onClick={() => setOpen(true)}>
          Border
        </button>
      </>
    );
  }

  return (
    <aside className="st-panel">
      <style>{CSS}</style>
      <header>
        <strong>Dashed border</strong>
        <button onClick={() => setOpen(false)} aria-label="Close">
          ✕
        </button>
      </header>

      <section>
        <h4>Stroke</h4>
        <Num label="Weight" value={v.weight} onChange={set('weight')} step={0.1} min={0} unit="px" />
        <Num
          label="Opacity"
          value={v.opacity}
          onChange={set('opacity')}
          step={1}
          min={1}
          max={100}
          unit="%"
        />
        <Colour
          label="Colour"
          value={v.colorOverride}
          fallback="#D8652B"
          onChange={set('colorOverride')}
        />
      </section>

      <section>
        <h4>Effects</h4>
        <Num label="Layer blur" value={v.blur} onChange={set('blur')} step={0.005} min={0} unit="px" />
        <Slide value={v.blur} onChange={set('blur')} max={1} curve={2.5} label="Layer blur" />
        {/* What is ACTUALLY on the folders, read back off the document rather
            than from this panel's own state. The two can disagree: the panel
            writes its numbers inline on <html>, which beats the defaults in
            globals.css, so a value changed in code looks inert while a stored
            panel value is still sitting on top of it. That is what made the
            blur seem not to work. This line settles it at a glance, and the
            reset below is how you hand control back to the stylesheet. */}
        <div className={`st-live${live === 'none' ? ' is-off' : ''}`}>
          <span>on the folders now</span>
          <code>{live}</code>
        </div>
      </section>

      <section>
        <h4>Drop shadow</h4>
        <Num label="X" value={v.shadowX} onChange={set('shadowX')} step={0.01} unit="px" />
        <Num label="Y" value={v.shadowY} onChange={set('shadowY')} step={0.01} unit="px" />
        <Num label="Blur" value={v.shadowBlur} onChange={set('shadowBlur')} step={0.01} min={0} unit="px" />
        <Num label="Spread" value={v.shadowSpread} onChange={set('shadowSpread')} step={0.01} min={0} unit="px" />
        <Colour
          label="Colour"
          value={v.shadowColorOverride}
          fallback="#9C1700"
          onChange={set('shadowColorOverride')}
        />
        <Num
          label="Opacity"
          value={v.shadowOpacity}
          onChange={set('shadowOpacity')}
          step={1}
          min={1}
          max={100}
          unit="%"
        />
        <Num
          label="Evenness"
          value={v.shadowEven}
          onChange={set('shadowEven')}
          step={1}
          min={0}
          max={100}
          unit="%"
        />
        <Slide value={v.shadowEven} onChange={set('shadowEven')} max={100} label="Evenness" />
      </section>

      <p className="st-note">
        Lengths are CSS px. The folder is at <b>{Math.round(scale * 100)}%</b> of its
        design size here, so <b>1 px = {(1 / scale).toFixed(2)} Figma px</b> — a blur of{' '}
        {v.blur || 1} px reads like Figma&rsquo;s {((v.blur || 1) / scale).toFixed(2)}.
      </p>

      <footer>
        <button onClick={reset}>Reset</button>
        <button className="st-primary" onClick={copy}>
          {copied ? 'Copied' : 'Copy CSS'}
        </button>
      </footer>
      <pre>{stitchCssText(v)}</pre>
    </aside>
  );
}
