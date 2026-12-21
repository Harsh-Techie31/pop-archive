'use client';

/* A dev-only slider for the size of one thing in the article. It writes a
   scale (0.3 – 1) to a CSS variable on <html>, so the thing resizes as you
   drag. 100% is the full text column — the largest it goes; smaller sits
   centred. Used for the TV (--tv-scale) and the handoff image
   (--size-handoff); see the bottom of this file.

   Like the other tuners, layout.tsx mounts these only in development, and they
   only override: Copy CSS gives the line to put in :root in globals.css, which
   is what makes a size permanent. Your last value is kept in this browser. */

import { useEffect, useState } from 'react';

type Props = {
  /* pill and panel title, e.g. "TV" */
  label: string;
  /* the CSS variable it writes */
  cssVar: string;
  /* localStorage key */
  store: string;
  /* the committed size in %, the value of cssVar in globals.css */
  initial: number;
  /* stacking: the pill's distance from the bottom of the window */
  bottom: number;
  min?: number;
  max?: number;
};

const CSS = `
.tv-pill,.tv-panel{
  position:fixed;right:16px;z-index:9999;
  font:12px/1.4 var(--font-figtree,system-ui),system-ui,sans-serif;color:#E8E8E8;
}
.tv-pill{
  padding:7px 12px;border:1px solid #333;border-radius:999px;
  background:#1A1A1Aee;backdrop-filter:blur(8px);cursor:pointer;
}
.tv-pill:hover{background:#242424ee;}
.tv-panel{
  width:232px;padding:10px;border:1px solid #303030;border-radius:10px;
  background:#161616f2;backdrop-filter:blur(10px);box-shadow:0 12px 32px #0009;
}
.tv-panel header{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;}
.tv-panel header strong{font-weight:600;}
.tv-panel button{
  border:1px solid #333;border-radius:6px;background:#202020;color:inherit;
  font:inherit;padding:3px 8px;cursor:pointer;
}
.tv-panel header button{border-color:transparent;background:none;padding:2px 4px;}
.tv-row{display:flex;align-items:center;gap:8px;}
.tv-row input[type=range]{
  flex:1 1 auto;appearance:none;height:4px;border-radius:2px;background:#3A3A3A;outline:none;margin:0;
}
.tv-row input[type=range]::-webkit-slider-thumb{
  appearance:none;width:14px;height:14px;border-radius:50%;background:#4D8BF0;border:none;cursor:pointer;
}
.tv-num{
  display:flex;align-items:center;gap:2px;flex:0 0 58px;padding:3px 6px;
  border:1px solid #333;border-radius:5px;background:#1E1E1E;
}
.tv-num:focus-within{border-color:#4D8BF0;}
.tv-num input{width:100%;min-width:0;border:0;background:none;color:inherit;font:inherit;padding:0;outline:none;}
.tv-num input::-webkit-outer-spin-button,.tv-num input::-webkit-inner-spin-button{appearance:none;margin:0;}
.tv-num i{color:#777;font-style:normal;}
.tv-note{margin:8px 0 0;color:#8A8A8A;line-height:1.5;}
.tv-panel footer{display:flex;gap:6px;justify-content:flex-end;padding-top:8px;}
.tv-panel footer .tv-primary{background:#2B6CD4;border-color:#2B6CD4;}
`;

function SizeTuner({ label, cssVar, store, initial, bottom, min = 30, max = 100 }: Props) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const [open, setOpen] = useState(false);
  const [pct, setPct] = useState(initial);
  const [copied, setCopied] = useState(false);

  // pick up the last value used in this browser
  /* stamped with the size it was tuned against: once a size is committed in
     globals.css (DEFAULT moves), a value left over from before is dropped, so
     it can't mask the real one */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(store) ?? 'null') as { sig: number; pct: number } | null;
      if (saved && saved.sig === initial) setPct(clamp(saved.pct));
      else localStorage.removeItem(store);
    } catch {
      localStorage.removeItem(store);
    }
  }, []);

  // apply, and remember
  useEffect(() => {
    const root = document.documentElement;
    if (pct === initial) {
      root.style.removeProperty(cssVar);
      localStorage.removeItem(store);
    } else {
      root.style.setProperty(cssVar, String(pct / 100));
      localStorage.setItem(store, JSON.stringify({ sig: initial, pct }));
    }
  }, [pct]);

  const css = `${cssVar}:${pct / 100};`;
  const copy = () => {
    void navigator.clipboard?.writeText(css).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  };

  if (!open) {
    return (
      <>
        <style>{CSS}</style>
        <button className="tv-pill" style={{ bottom }} onClick={() => setOpen(true)}>
          {label} {pct}%
        </button>
      </>
    );
  }

  return (
    <div className="tv-panel" style={{ bottom }} role="dialog" aria-label={`${label} size`}>
      <style>{CSS}</style>
      <header>
        <strong>{label} size</strong>
        <button onClick={() => setOpen(false)} aria-label="Close">
          ✕
        </button>
      </header>
      <div className="tv-row">
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={pct}
          onChange={(e) => setPct(clamp(Number(e.target.value)))}
          aria-label={`${label} size, percent of the text column`}
        />
        <label className="tv-num">
          <input
            type="number"
            min={min}
            max={max}
            value={pct}
            onChange={(e) => setPct(clamp(Number(e.target.value) || min))}
          />
          <i>%</i>
        </label>
      </div>
      <p className="tv-note">
        Of the text column. {max > 100 ? 'Past 100% it runs into the margins.' : '100% is the full column, the largest.'}
      </p>
      <footer>
        <button onClick={() => setPct(initial)}>Reset</button>
        <button className="tv-primary" onClick={copy}>
          {copied ? 'Copied' : 'Copy CSS'}
        </button>
      </footer>
    </div>
  );
}

/* the TV the article's video plays on (components/TvPlayer.tsx) */
export function TvTuner() {
  return <SizeTuner label="TV" cssVar="--tv-scale" store="pop-tv-scale" initial={61} bottom={58} />;
}

/* the result diagram (components/ResultPhone.tsx). It can also grow past the
   text column, out into the paper's margins, up to 113%: past that its right side
   runs off the sheet (the column sits right of the sheet's centre) */
export function ResultTuner() {
  return (
    <SizeTuner label="Result" cssVar="--size-result" store="pop-size-result" initial={81} max={113} bottom={142} />
  );
}

/* the "lost in handoff" image (tune: 'handoff' in lib/content.ts) */
export function HandoffTuner() {
  return (
    <SizeTuner label="Handoff" cssVar="--size-handoff" store="pop-size-handoff" initial={76} bottom={100} />
  );
}
