/* A page arrives whole: it is held unseen until everything on its first screen
   is loaded and decoded, then faded in at once (globals.css, "pending" and
   "arriving"). Used for every way into a page that has no folder turn: a fresh
   load, "Back to home", and the browser's own back and forward.

   holdPage and firstScreen are also stringified into the inline <head> script
   (gateScript), so they can hold a page before its first paint. That is why
   each is self-contained, and why they don't call one another. */

type Kind = 'home' | 'reader';
type GateWindow = Window & {
  /* the hold the <head> script put on, until the page's own code picks it up */
  __popBoot?: Kind | null;
  __popShow?: () => void;
  __popHold?: number;
};

/* Hides the page; returns what shows it again. It can never stay hidden: past
   the cap it is shown with whatever it has. A page that was ready straight
   away (all of it in memory) just appears, with no fade. */
export function holdPage(kind: 'home' | 'reader'): () => void {
  var CAP = 8000;
  var INSTANT = 80;
  var w = window as GateWindow;
  var c = document.documentElement.classList;
  c.remove('home-pending', 'home-arriving', 'reader-pending', 'reader-arriving');
  c.add(kind + '-pending');
  var id = (w.__popHold = (w.__popHold || 0) + 1);
  var t0 = performance.now();
  var show = function () {
    clearTimeout(cap);
    // a newer hold has taken over, or this one is already off
    if (w.__popHold !== id || !c.contains(kind + '-pending')) return;
    c.remove(kind + '-pending');
    if (performance.now() - t0 < INSTANT) return;
    c.add(kind + '-arriving');
    setTimeout(function () {
      if (w.__popHold === id) c.remove(kind + '-arriving');
    }, 400);
  };
  var cap = setTimeout(show, CAP);
  w.__popShow = show;
  return show;
}

/* Resolves once the fonts, every picture within `reach` screens of the top of
   the window, and `extra` (what the CSS and SVG draw, which has no <img>) are
   ready to draw. A picture that fails counts as done. */
export function firstScreen(selector: string, reach: number, extra: string[]): Promise<unknown> {
  var settle = function (img: HTMLImageElement): Promise<unknown> {
    return img.decode().catch(function () {
      if (img.complete) return;
      return new Promise(function (r) {
        img.addEventListener('load', r, { once: true });
        img.addEventListener('error', r, { once: true });
      });
    });
  };
  void document.body.offsetHeight; // the fonts are only asked for once text is laid out
  var waits: Promise<unknown>[] = [document.fonts.ready];
  document.querySelectorAll<HTMLImageElement>(selector + ' img').forEach(function (img) {
    if (!img.getAttribute('src')) return; // the covers, filled in later (HomeView's loadCovers)
    var r = img.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > window.innerHeight * reach) return;
    if (getComputedStyle(img).visibility === 'hidden') return;
    waits.push(settle(img));
  });
  extra.forEach(function (src) {
    var img = new Image();
    img.src = src;
    waits.push(settle(img));
  });
  return Promise.all(waits);
}

export const HOME_VIEW = '.view--home:not(.view--ghost)';
const HOME_REACH = 2; // all of it: the stickers below the edge come up on hover

/* Home needs none of the app's code to be complete, so the script lets it in by
   itself. The reader does (the folder and the paper are measured and drawn on
   mount), so there the script only holds it and ReaderShell lets it in. */
export const gateScript = (slugs: string[]) =>
  `(function(){var hold=(${holdPage.toString()}),ready=(${firstScreen.toString()}),p=location.pathname.replace(/\\/$/,'');` +
  `if(p===''){window.__popBoot='home';var show=hold('home');document.addEventListener('DOMContentLoaded',function(){ready(${JSON.stringify(HOME_VIEW)},${HOME_REACH},[]).then(show,show)})}` +
  `else if(${JSON.stringify(slugs)}.indexOf(p.slice(1))>=0){window.__popBoot='reader';hold('reader')}})();`;

/* true once: this page is the one the <head> script held, not one navigated to */
export function takeBoot(kind: Kind): boolean {
  const w = window as GateWindow;
  const mine = w.__popBoot === kind;
  w.__popBoot = null;
  return mine;
}

export function showPage() {
  (window as GateWindow).__popShow?.();
}

export function arriveHome() {
  const show = holdPage('home');
  void firstScreen(HOME_VIEW, HOME_REACH, []).then(show, show);
}

/* Runs `cb` once the page is on screen and no folder is turning; at once if
   that is already so. Whatever isn't on the first screen waits for this, so it
   never takes bandwidth from what is. Returns a cancel. */
export function onPageReady(cb: () => void): () => void {
  const root = document.documentElement;
  const held = () =>
    root.classList.contains('home-pending') || root.classList.contains('reader-pending') || root.hasAttribute('data-turning');
  if (!held()) {
    cb();
    return () => {};
  }
  const mo = new MutationObserver(() => {
    if (held()) return;
    mo.disconnect();
    cb();
  });
  mo.observe(root, { attributes: true, attributeFilter: ['class', 'data-turning'] });
  return () => mo.disconnect();
}
