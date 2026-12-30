# POP Archive

The blog archive site, built with Next.js (App Router) and TypeScript. Every page is
prerendered at build time — `/` is the home stack and each blog lives at `/<slug>`.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:4178. (In Claude Code, the `pop-archive` launch config does the same.)
For a production build: `npm run build && npm start`.

## Project layout

| Path | What it is |
| --- | --- |
| `lib/content.ts` | The blogs — the only file you need for copy changes |
| `lib/art.ts` | Folder artwork, `ART_BOX` offsets, sticker positions on the closed cards |
| `lib/fit.ts` | Page scale (`--s`) and the home stack's fit to the window height |
| `lib/transition.ts` | Hands a pick from one page to the next |
| `lib/gate.ts` | Holds a page unseen until its first screen is loaded, then shows it whole |
| `lib/warm.ts` | Fetches a page's pictures before it is opened |
| `lib/turnVars.ts` | Every timing and curve of opening a folder (`TURN_DEFAULTS`) |
| `lib/useLoopingVideos.ts` | Plays article clips only while on screen, muted, like GIFs |
| `app/page.tsx` | Home (renders `components/HomeView.tsx`) |
| `app/[slug]/page.tsx` | The reader, one static page per blog |
| `app/globals.css` | All the styles, with the Figma measurements in the comments |
| `components/` | `HomeView`, `ReaderShell`, `Card`, `NextCard`, `ShareButton`, `Article`, `Stickers`, `PaperSheet`, `TvPlayer`, `BentoGrid`, `ReferenceDiagram`, `ResultPhone`, `Scale`, plus the dev-only tuners (`TurnTuner`, `SizeTuner`, `StitchTuner`) |
| `public/assets/` | Folder art, stickers, UI vectors, media |
| `app/fonts/` | Figtree and Awesome Serif, loaded with `next/font/local` |

## Where the content lives

Everything you'll want to change is in **`lib/content.ts`**. One entry per blog, front-most
folder first:

```ts
{
  slug: 'motion-to-code',             // becomes /motion-to-code
  title: 'Motion to Code',            // folder tab + the serif header in the black bar
  dek: 'Our dig into how we cracked a workflow…',
  readTime: '5m read',
  heading: 'Motion Design to Code',   // the heading printed on the paper (falls back to title)
  date: 'October 20, 2026',
  medium: 'https://medium.com/…',     // leave it out to hide the "Also find this on Medium" row
  theme: 'blue',                      // 'blue' | 'orange' | 'green'
  stickers: [...],                    // draggable, design px from the open folder's top-left
  blocks: [...]                       // the article
}
```

The "· File # ·" stamp numbers itself from the blog's place in `BLOGS`. Old `#slug` links
from the static version still work: the home page redirects them to `/slug`.

### Block types

| Type | Shape |
| --- | --- |
| Heading | `{ type: 'h2', text }` / `{ type: 'h3', text }` |
| Paragraph | `{ type: 'p', text }` |
| List | `{ type: 'ol' \| 'ul', items: ['…'] }` |
| Pull quote | `{ type: 'quote', text }` |
| Image | `{ type: 'image', src, alt, caption, width?, height?, onPaper?, tune? }` — `width`/`height` reserve its space; `onPaper` drops the shadow and multiplies it into the paper (for diagrams on white); `tune: 'name'` sizes it by `--size-<name>` |
| Bento grid | `{ type: 'bento', label, clips }` — five looping clips, laid out from Figma 2535:6053 |
| Reference diagram | `{ type: 'refDiagram', label }` — the animated "from a reference video" diagram |
| Result | `{ type: 'resultPhone', label }` — integration diagram plus the phone mockup playing a clip |
| TV video | `{ type: 'tvVideo', src, poster?, label }` — the retro TV whose picture lifts out and plays nearly full screen (see below) |
| Video | `{ type: 'video', src, poster, caption, autoplay: true, loop: true }` |
| TV | `{ type: 'tv', caption? }` — the retro TV illustration (`components/Tv.tsx`) |

**The TV's zoom** (`components/TvPlayer.tsx`). Only clicking the TV (or Enter / Space on it)
lifts its picture out of the set and grows it to nearly the whole window (600ms), playing with
sound and a speaker button; scrolling past the TV never does. Scrolling the page, ✕, Esc or
the dark backdrop stops it and shrinks it back into the set (450ms); so does the video ending.
The cover stays up and the sound off until the video's first frame is
really on screen, with a ring turning meanwhile. Every close rewinds it to the start and the TV to its cover, so each open plays from the
beginning. It shrinks with its proportions kept and its outline morphing into the glass's (read off
`tv-screen.webp`, so it follows new TV art), the cover fading in over the frame it stopped on;
the rewind waits until it has landed. Clicking the big picture pauses or resumes it in place. Along its bottom edge is a
bar — play / pause, the time, a seek track (click or drag anywhere on it; arrow keys step 5s)
and sound — that stays up while it is paused and, while it plays, shows when the pointer moves
over the picture and fades after 2.5s still. The ✕ sits just outside the picture's right edge,
halfway down it (inside, top right, on narrow screens). Space and ←/→ work anywhere while it is open. With "reduce motion" on it
fades instead of zooming. `ZOOM_LOOK` at the top of the file picks the look while it is out:
`'clean'` (the default: the plain video, no grain, scanlines or glass shape, keeping
only the glass's smoothed corners — the screen's corners on a straight-sided rectangle,
built in code for the video's own proportions, which it is shown at whole) or `'tv'` (keeps
all of it). A `posterPlay: true` poster has its own play button drawn in, so it shows at full
strength with the TV's play mark off. In the set it always wears the TV look.

Drop images and video into **`public/assets/media/`** and reference them from the site root
(`/assets/media/…`). `autoplay: true` plays muted with no controls.

## The artwork

`public/assets/folder/`, from the Figma hand-off:

| File | What it is |
| --- | --- |
| `panel-<colour>-{1444,2166,2888}.webp` | the folder with its tab — the closed card (what the site loads) |
| `panel-<colour>-fold-{1444,2166,2888}.webp` | the same with a square fold, turned into the reader's folder |
| `panel-<colour>.svg`, `panel-<colour>-fold.svg` | the hand-off sources the WebPs are flattened from |
| `panel-<colour>-hover.svg` | the designer's composite: cover dropped a little, the paper's edge in the gap |
| `flap-<colour>.svg` | the front cover on its own (for the cover-lift beat, switched off) |

**The site never loads the panel SVGs.** Each one carries a 2731 × 4096 grain bitmap
plus masks, blurs and a colour-burn blend, so the browser spent 25–275ms (and ~45MB of
memory) redrawing each one at every new size — the main cause of the choppy hover and
open. They are flattened by Chrome itself to WebP at 1×, 1.5× and 2× (identical pixels)
and served with `srcset`, so a phone downloads the 1444 one. **After re-exporting a panel
SVG, re-flatten it** (render the SVG in Chrome at 1444 × 962 at device scale 1, 1.5 and 2
with a transparent background, save WebP q86) — editing the SVG alone changes nothing on
the site. The same goes for `pop-logo.svg` → `pop-logo-{496,991}.webp`.

The panel is **1443.43 × 961.78** with a **79.02** tab. Each export pads its canvas
differently for its shadow, which is what `ART_BOX` in `lib/art.ts` carries, so the default
and hover pictures line up to the pixel. Keep `preserveAspectRatio="none"` on the SVG roots
when re-exporting — the reader stretches the art into a box and would letterbox without it.

The **green** set is the orange one recoloured: the panel's gradient stops and the cover
bitmap are hue-rotated orange → green (+130°) and darkened to sit with the blue and orange.
Per the hand-off, the orange set is itself a recoloured stand-in until the real export exists.

**No text is baked into any of them** — titles, summaries and stickers are laid over.

## Home

- **Background.** A sunburst of thin rays from the "pop" logo behind the masthead
  (`.view--home::after` in `app/globals.css`) that fades out before the folders. It follows the
  logo when the masthead trims and scales on short windows, and fades with the masthead when a
  folder is picked.
- **The stack.** The front folder is `BLOGS[0]`. The Figma hover: the picked card lifts 57.71,
  any card in front of it drops 76.29. Two CSS rules do it for any number of cards.
- **Hover art.** Cards keep their default art on hover and just lift. The hover composites
  (`panel-*-hover.svg`) and the cross-fade are still there — `<CardArt hover>` in `HomeView` turns them back on.
- **Fitting the window.** `lib/fit.ts` runs inline in `<head>` before first paint and on every
  resize. At rest the masthead may give up at most 20% (`GROW`) more of the stack than the
  Figma layout shows. Hovering the front folder raises it until `FRONT_CONTENT` of it is on
  screen, and the folders behind rise with it so each keeps a `STRIP` (its title) showing,
  never over "Archive". On a very short window the front folder shows less, down to
  `FRONT_MIN` (its full summary), before the strips thin down to `STRIP_MIN`.

- **Appearing whole.** On a slow line pages used to build up in pieces (outlines, then the
  logo, then stickers floating over nothing, then one folder at a time). Now every page that
  opens without a folder turn — a fresh load of home or an article, Back to home, the browser's
  back and forward — is held unseen until its first screen's fonts and pictures are decoded,
  then fades in at once over 360ms (`lib/gate.ts`; `*-pending` / `*-arriving` in
  `app/globals.css`). If everything is already in memory it just appears. A thin ring shows
  after 600ms, and it never waits more than 8s. What a page draws from CSS or SVG has no
  `<img>` to wait for, so it is listed in `readerHidden()` in `lib/warm.ts`: **add new ones there.**
- **The next page is fetched ahead** (`lib/warm.ts`), once the current one is on screen: from
  home, each folder in turn (the hovered one first); from an article, its own lower pictures,
  then home, then the next blog. A pick made before its folder's pictures are in keeps the card
  standing until they are, for 4s at most.

## Opening a folder — the rotation

The folder starts turning the instant it's clicked:

- The picked folder **holds exactly still — no movement at all** — for a 300ms settle, while
  the other two leave and the background fades (below). Only once both of those have finished
  does it turn, from 0° to 90°, growing out of the card it was into the reader's folder
  (620ms). It is one rigid turn with one uniform scale: the open folder is the
  1443.43 × 961.78 panel rotated (1397.396 × 2097.2 at 1512 wide), so its box is the card's
  box on its side and nothing warps — `spin()` in `components/ReaderShell.tsx`.
- The folders that weren't picked **slide out through the bottom edge** in a random order,
  50ms apart, each over 250ms on a gentle ease-in (`--exit-ease`), with no fade — the last of
  the two is clear of the edge right as the 300ms settle ends, so neither is still falling
  when the turn starts. Each falls exactly as far as it needs to clear the edge. The reader
  is a different page, so `HomeView` floats a copy of the home page over the reader while
  they go. The copy is built on the press (pointerdown, ~100ms before the click lands), not
  kept in the page: kept up, it doubled every folder's layers and was composited over the
  page on every hover frame. Its art is the same already-decoded bitmaps as the page's, so
  it is drawn from its first frame. Whatever hover had moved the cards to is copied onto it
  on the click, so nothing snaps back.
- The masthead and the rays **fade together where they stand**, 300ms ease-out (`--fade-ease`),
  landing together with the exit as the settle ends.
- On the picked card itself, the stickers fade off and the front cover fades on together,
  over 240ms starting at the click — finishing 60ms before the turn, well inside the settle.
- The reader's header (back link, title, summary, divider, read time) **fades in as one**, from
  0 to 100% on a soft ease-out, as the folder comes round to 90° (`head-in` in
  `app/globals.css`). The old letter-by-letter reveal is switched off.
- **The reader is built during the settle**, the frame after the click, so the work of
  rendering it lands while the picked folder is standing still, not as the turn starts.
  `ReaderShell` starts the turn once the reader has been drawn as well as the settle being
  over (with a cap so it can never hang). Everything the open folder draws — the paper's clip
  and speckle, the grain, the TV, the stickers — is fetched and decoded while the home page
  sits idle (`warmReader()` in `lib/warm.ts`), and the reader's links (Back, the next blog) only
  prefetch once the open has finished (`NextCard`, `prefetch={false}` on Back).
- **The swing reveals a finished page.** As the cover swings off, the paper — clip, stamp,
  Medium row, heading and article — is already there under it, so the cover moving away is
  the whole reveal. The stickers ride over on the inside of the cover, already stuck on: a
  still copy of them (`StickersStill` in `components/Stickers.tsx`) sits on `CoverBack` at
  exactly the spot the real ones have once it lies flat, and on the frame it lands the cover
  goes and the real, draggable ones show over the same pixels. So after a flip there is no
  sticker drop-in; a direct visit still plays it.
- Picking the next blog at the end of an article turns its little card open the same way.
- Opened directly from a link there is no turn and the text is simply there. Under
  `prefers-reduced-motion` the whole thing is skipped.

The whole open — click to the document uncovered — is **1680ms**: a 300ms settle, the 620ms
turn on a quad ease-out `cubic-bezier(.22,.61,.36,1)`, then the 760ms cover swing straight
away. The timings live in `TURN_DEFAULTS` in `lib/turnVars.ts`; the hover lift curves are
`--lift-*` and `--settle-*` at the top of `app/globals.css`. In development the **Selection** panel (bottom left) has a **Whole open**
field that rescales every timing at once, keeping their proportions, plus each beat on its own.
Panel values are only saved in your browser; to ship a set, press **Copy** and paste the
timings line into `TURN_DEFAULTS`.

## The reader

Everything is the Figma frame "Frame 2 → when user selects one folder to read" (2143:73443)
and the article page (2186:83608), at 1512 × 951 — the numbers are in `app/globals.css`.

- **Wider than the frame.** `READER_WIDEN` in `lib/reader.ts` (200 design px) widens the
  folder body, the paper (843 → 1043) and its text column to the left: the spine moves left,
  the tab, the paperclip, the stamp and the paper's right edge stay put, and the strip of
  opened cover on the left gets thinner, with the stickers re-centred in it. The cover is the
  same amount wider, and the open sheet gets twice it inserted at the spine (`lib/stitch.ts`,
  `SPINE_X`), so the body half is still the export to the pixel. The folder is that wide for
  the whole open: the card's art is stretched to it, and the flip starts squeezed back to the
  home card's exact shape and eases out to full width as it turns (`spin()` in
  `components/ReaderShell.tsx`), so the home page is untouched and nothing moves after it
  lands. Set it to 0 to get the frame's original widths back.
- **The black bar**: back link, serif title, summary, divider, read time at the frame's positions.
- **Back to home stays on screen.** It is fixed at its spot on the bar (`components/BackLink.tsx`),
  outside the bar so it can sit above the folder. Once the bar has scrolled out from under it a
  dark pill fades in behind it, and fades out again back at the top. While the TV plays full
  screen it stays where it is, dimmed with the rest of the page: the picture is in a popover,
  drawn over the whole page, so nothing on the page changes for it.
- **The open folder** is the card's own illustration laid on its side, so its stitching is
  the cards' stitching. The art is 2097 long; a longer article gets more of the art itself
  (`components/OpenFolderArt.tsx`): it's cut just above its bottom edge, a slice of its plain
  lower body repeats with every other copy mirrored (so colour, grain and stitching run on
  without a seam), and the art's real bottom edge closes the folder off below the article.
  During the opening turn it's just the one picture, since the turn is measured off its box.
- **The tab label** is the card's title carried in: the same size (39.75), weight and tracking,
  starting on the same spot along the tab. During the turn it's scaled against the folder's own
  growth, so it stays exactly the size it was on the card from the click to the open folder.
- **The paper** sits 76 below the folder's top and 64 clear of the tab. It's 1011.65 wide, 20%
  wider than the frame's 843 (and its text column 815 against 679) so long articles don't run
  too long; the stickers start in the 207-wide strip to its left. Perforated top and bottom edges, punch holes (first at 68, then every 119), a dashed
  margin rule, the File # stamp, the Medium row, the heading, date, Share, a rule, the article
  and ✦ The End ✦.
- **The paperclip** hooks over the folder's top edge (its tip cut away behind it) and lies flat
  down onto the paper, 31.8 in from its right edge, with a contact shadow.
- **Stickers** can be dragged anywhere on the open folder, over the article too.
- **Share** uses the system share sheet where there is one, otherwise copies the link.

### Type on the paper — the POP type-scale (2234:85202)

| Role | Figtree | Size / line | Tracking |
| --- | --- | --- | --- |
| Article heading | Bold | 44 / 52 | −2% |
| Paragraph heading (`h2`) | Semibold | 32 / 40 | −1.5% |
| Paragraph subheading (`h3`) | Semibold | 24 / 32 | −1% |
| Body (`p`, lists) | Regular | 18 / 30 | 0 |
| Body small (date, captions) | Regular | 16 / 24 | 0 |
| Highlighted paragraph (`quote`) | American Typewriter | 16 / 24 | 0 |

30 between blocks, 31 under a section heading. American Typewriter is a macOS system font and
falls back to Courier elsewhere; self-host it if the site needs to match off a Mac.

## Adding another blog

1. Add an entry to `BLOGS` in `lib/content.ts` — first entry is the front folder.
2. In `lib/art.ts`, add its `CARD_ART` set and `HOME_STICKERS` (design px on the 1443.43 ×
   961.78 panel). For a new colour, recolour a panel / hover / flap set and add its `ART_BOX`
   rows, then a `[data-theme]` `--bed` colour and hole colour in `app/globals.css`.
3. The home stack, the reader and the next-blog card all read from `BLOGS`; the next-blog card
   wraps round to the first blog after the last.

## Keeping it light

The site has to open smoothly on any phone. These are the rules that keep it there (each one
fixed a measured stall or a wasted download):

- **No SVG with embedded bitmaps, filters, masks or blend modes in an `<img>`.** Flatten it to
  WebP (see The artwork). Plain vector SVGs (icons, the TV set) are fine.
- **Images as WebP, at no more than 2× their largest display size.** Stickers and the clip are
  WebP; PNGs were 4–6× heavier.
- **Article images get `width`/`height` and `loading="lazy"`** (Article.tsx does this) — the
  size stops the page jumping (and the paper redrawing) when they arrive.
- **Looping clips use `preload="none"`**; `useLoopingVideos` starts them, never before the page is on screen, a screen and a half
  before they scroll in, which is what loads them.
- **Anything the narrow layout (≤900px) hides is not downloaded there**: wrap its `<img>` in
  `NarrowBlank` (components/Card.tsx), which serves a 1px gif under 900px.
- **Don't keep hidden copies of the page around** (the pick's copy is built on the press), and
  **only write CSS variables on `:root` when they change** (lib/fit.ts) — every write restyles
  the whole page.
- **`/assets/` is cached for an hour** (`next.config.ts`), and the old copy may show for up to a
  day more while a new one is fetched. The names carry no hash, so to make a swapped file show
  for everyone at once, give it a new name.
- Fonts are WOFF2.
- **Never animate `filter`** — it is redrawn on the main thread every frame. The stickers'
  drop shadows are static pre-blurred copies of each sticker (`.sticker__shadow` in
  `app/globals.css`) whose opacity and position animate instead; the old animated
  `drop-shadow` was the one dropped frame left after a folder landed.
- **Anything that scales during an animation gets `will-change: transform` for its length**
  (the turning folder, cover and tab label, under `.is-spinning`) — without it the browser
  re-rasters them at the new scale on the turn's first frame, a 100ms+ freeze with no GPU.
- **Draw what is about to be uncovered before it is seen.** The paper is fully drawn under the
  cover from the swing's first frame (`.is-opening` in `app/globals.css`); something left at
  opacity 0 or hidden until the moment it shows is drawn on that frame instead.
- **Nothing loads during the turn.** No route prefetches, no new pictures; warm them first.

## Dev-only tuners

Running `npm run dev` puts pills in the bottom corners: **Selection** (opening timings),
**TV**, **Handoff** and **Result** (image sizes on the Motion to Code page) and **Border**.
They save to your browser only. To ship a value, press Copy and paste it into the code
(`TURN_DEFAULTS`, or the `--tv-scale`, `--size-handoff`, `--size-result` defaults in
`app/globals.css`). They don't appear in a production build.

## Handoff — where things stand (December 2026)

**Test at full width.** The design is 1512 × 951. Below 900px the reader switches to its
single-column fallback, where there is no open folder, so the folder turn is skipped (the
picked card just fades out). Claude's preview pane is often narrower than that, so check
motion in a real browser at desktop width before judging it.

**Open decision:** should narrow windows also play the full desktop turn? It would mean
showing a scaled-down desktop reader on phones instead of the readable single column.

**Motion to Code page**: content and media are in. Its clips are in
`public/assets/media/motion/` (encoded copies in `bento/`, `reference/`, `result/`). The
original source recordings (the `.mov`/`.mp4` files with long names at the top of that
folder) are no longer used by the page and can be deleted if nobody needs them.

**Don't commit** `public/assets/folder/New folder images/` (about 164MB of source images).

## Known gaps

1. **Motion to Code and Figma UI to Code share placeholder text.** Real copy is the main thing left.
2. **The orange (and so the green) folder art is a recoloured stand-in** until the real Figma
   UI export exists.
3. **The Medium links are placeholders** (`https://medium.com/`); AI Image Pipeline has none,
   so its row is hidden.
4. **The compass "A" sticker** (`arc.png`) is a screenshot of the Figma node, not a clean export.
5. **No designed mobile layout.** Under 900px the reader falls back to a single column and the
   folder turn is skipped (see Handoff).
6. **Testing motion in Claude's preview pane** is unreliable: hovering can fire a click, and a
   hidden pane freezes animations. Test in a real browser.
7. **Unused files left in place**: `components/OpenFolder.tsx`, `components/SvgDefs.tsx` and
   `public/assets/folder/card-*.svg` belong to the previous folder art and can be deleted.
8. **`components/GlyphText.tsx`** still splits the header into letters, but the letter
   animation is off; it could be simplified back to plain text.
