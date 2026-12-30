/* ──────────────────────────────────────────────────────────────
   POP Writes — content
   Edit this file to change blogs. Nothing else needs to change.

   Each blog:
     slug       url path, e.g. /motion-to-code
     title      folder tab + reader header
     dek        one-line summary shown next to the header
     readTime   "5m read"
     heading    the article heading printed on the paper (falls back to title)
     date       the line under it, e.g. "October 20, 2026"
     medium     link for "Also find this on Medium" — leave it out to hide the row
     substack   link for "Also find this on Substack", used when there's no medium
     theme      "blue" | "orange" | "green"  (folder colour, inside + out)
     stickers   draggable stickers, design px from the sticker layer's top-left
                — x from the opened cover's far edge, y from the folder's top
     blocks     the article itself, in order

   Block types:
     { type: 'h2',    text }                     section heading
     { type: 'h3',    text }                     sub heading
     { type: 'p',     text }                     paragraph
     { type: 'ol',    items: [] }                numbered list
     { type: 'ul',    items: [] }                bulleted list
     { type: 'image', src, alt, caption }        drop files in public/assets/media/
     { type: 'video', src, poster, caption,
                      autoplay: true, loop: true } .mp4 / .webm
     { type: 'quote', text }                     pulled-out line
     { type: 'aside', title, text }              a boxed side note
     { type: 'tv', caption }                     the retro TV illustration

   In p, list items, quotes and asides, **bold** and *italic* work.
     { type: 'tvVideo', src, poster, label }    a video on the retro TV set
     { type: 'slot', media, label }              space kept for an image or video
                                                 still to come — swap it for an
                                                 'image' / 'video' block
   ────────────────────────────────────────────────────────────── */

export type BentoClip = {
  area: 'orb' | 'number' | 'nav' | 'pay' | 'swipe';
  src: string;
  poster?: string;
  label: string;
};

export type Block =
  | { type: 'h2' | 'h3' | 'p' | 'quote'; text: string }
  | { type: 'ol' | 'ul'; items: string[] }
  | { type: 'aside'; title: string; text: string }
  /* onPaper: a diagram on a flat light background, drawn as if on the page
     itself: no shadow, and its background melts into the paper.
     flat: no shadow, for art that keeps its own background but should lie
     flat on the page rather than float off it (a card, a screenshot).
     tune: names a size, --size-<tune> on :root (0.3 – 1 of the column), with
     a dev slider in components/SizeTuner.tsx */
  | { type: 'image'; src: string; alt?: string; caption?: string; onPaper?: boolean; flat?: boolean; tune?: string; width?: number; height?: number }
  | { type: 'tv'; caption?: string }
  /* a video played on the retro TV set (components/TvPlayer.tsx) */
  /* posterPlay: the poster draws its own play button, so the TV shows it at
     full strength and leaves its own play mark off while it is up */
  | { type: 'tvVideo'; src: string; poster?: string; posterPlay?: boolean; label: string }
  /* space held for media that hasn't arrived: drawn as an empty frame the
     size of the coming piece, labelled with what goes there */
  | { type: 'slot'; media: 'image' | 'video'; label: string; ratio?: number }
  /* a grid of silent looping clips; area places each one (see BentoGrid) */
  | { type: 'bento'; label: string; clips: BentoClip[] }
  /* the from-a-reference-video diagram, with its two clips (ReferenceDiagram) */
  | { type: 'refDiagram'; label: string }
  /* the codebase, an arrow, and the orb screen playing on a phone (ResultPhone) */
  | { type: 'resultPhone'; label: string }
  | {
      type: 'video';
      src: string;
      poster?: string;
      caption?: string;
      autoplay?: boolean;
      loop?: boolean;
    };

/** a sticker slot, in design px */
export type StickerSpot = { src: string; x: number; y: number; w: number };

export type Blog = {
  slug: string;
  title: string;
  dek: string;
  readTime: string;
  /** the heading printed on the paper; falls back to the title */
  heading?: string;
  date?: string;
  author?: string; // the byline before the date, "Author name • date"
  /** "Also find this on Medium" — leave out to hide the row */
  medium?: string;
  /** "Also find this on Substack", for a blog that isn't on Medium */
  substack?: string;
  theme: 'blue' | 'orange' | 'green';
  /** design px inside the opened folder */
  stickers: StickerSpot[];
  blocks: Block[];
};

/* ── Figma UI to Code — from the Notion write-up "Figma UI to Code (medium
      article)". Images in public/assets/media/figma-ui/ */
const F = '/assets/media/figma-ui/';
const FIGMA_UI: Block[] = [
  {
    type: 'p',
    text: 'The designer says: “It’s all in Figma.” The developer says: “Cool! But what’s the loading state? What happens on a 320px screen?”',
  },
  {
    type: 'p',
    text: 'Somewhere between those two sentences, deadlines slip, pixels drift, and both sides go home a little more frustrated than they should. Not because anyone did a bad job, but because the gap between a great design and a production build has always been a process problem, and the industry has quietly accepted it as the cost of shipping.',
  },
  { type: 'p', text: 'We didn’t do that.' },
  {
    type: 'p',
    text: 'We built a UI-to-Code platform that connects our POP design system directly to our production codebase, so the gap between what a designer hands off and what a developer ships gets smaller, every single time.',
  },

  { type: 'h2', text: 'Every great design comes with a tax' },
  {
    type: 'p',
    text: 'Every pixel in a design carries intent. A shadow isn’t just for decoration – it’s elevation. A spacing value isn’t random – it’s emphasis. A toggle that switches from alphabets to numbers when a user types a phone number isn’t a nice-to-have, it’s the product understanding its user.',
  },
  { type: 'p', text: 'And then it ships.' },
  {
    type: 'p',
    text: 'Somewhere in production, a card component has the wrong padding. The top bar doesn’t align with the page margins. That toggle doesn’t switch. Small things. Nuanced things. Things that were designed with intention, reviewed with care, and then lost somewhere between the handoff and the final build.',
  },
  {
    type: 'p',
    text: 'Then comes another cycle of QA, another round of bug bashes, another delay on a timeline that was already tight, while existing UI issues stack up as design debt.',
  },

  { type: 'h2', text: 'The gap between design and development' },
  {
    type: 'p',
    text: 'As designers, we make hundreds of decisions per screen. Spacing, hierarchy, type scale, colors, gradients, motion, density. We apply heuristics and UI principles informed by weeks of UX research. We run usability tests, watch where users hesitate, iterate, and then iterate again. By the time a screen leaves design, it has survived product reviews, rounds of feedback, and sometimes full rethinks before being declared production-ready.',
  },
  {
    type: 'p',
    text: 'On the other side of the table, a developer picks up that design file. The deadline is real. The sprint is already running. They build what they see. And what they see is rarely the whole picture.',
  },
  { type: 'p', text: 'Two teams working hard, both under pressure, both making their best decisions with the information they have.' },
  { type: 'p', text: 'The gap between them isn’t a people problem. It’s a process problem.' },
  {
    type: 'image',
    src: `${F}design-vs-build.webp`,
    width: 2000,
    height: 1953,
    onPaper: true,
    alt: 'A “Link your bank account” screen as designed in Figma next to the same screen as developed, with a list of issues observed: the title bar is missing its padding, the bank icon is missing on the bottom end, the avatar variant is the profile one, an “s” is in lowercase, and the banner image on the top bar is missing.',
    caption: 'The same screen in Figma and as built, and what got lost on the way.',
  },
  {
    type: 'p',
    text: 'The rise of AI has only increased that pressure. What once took days can now be generated in hours. What once required a team can now be prototyped by a single person. Expectations around delivery speed have fundamentally changed.',
  },
  {
    type: 'p',
    text: 'Developers are expected to move faster. Designers are expected to ship more. Yet the handoff between them still relies on screenshots, annotations, and unwritten knowledge. As delivery cycles shrink, the cost of missing context grows.',
  },
  { type: 'quote', text: 'Speed without intention is just noise.' },
  {
    type: 'p',
    text: 'What separates the products users return to, the ones they prefer, are the details. The delight 🤌. The thoughtful flow that understands its users so well it feels like it was built just for them. These aren’t decorative choices. They’re what drives retention, preference, and ultimately, business.',
  },

  { type: 'h2', text: 'The north star' },
  { type: 'p', text: 'We wanted to introduce a layer of validation, review and testing directly within the design phase.' },
  {
    type: 'p',
    text: 'The goal: reduce the gap between Figma and production by preserving design decisions accurately from the very start. Not as a documentation exercise. As a system.',
  },

  { type: 'h2', text: 'How we approached the problem' },
  { type: 'p', text: 'A UI-to-Code platform that connects our POP design system directly to our production codebase.' },
  {
    type: 'image',
    src: `${F}figma-to-android.webp`,
    width: 2000,
    height: 960,
    flat: true,
    alt: 'The Figma logo and the Android Studio logo on a purple stage, joined by arrows running both ways.',
    caption: 'Our Figma design system on one side, our Android codebase on the other.',
  },
  { type: 'p', text: 'The premise was straightforward. We already had two things in our hands:' },
  {
    type: 'ol',
    items: [
      'A design system library with every component we had ever built, refined, and approved.',
      'A codebase with the coded equivalent of those same components, structured the way our team builds and thinks.',
    ],
  },
  {
    type: 'p',
    text: 'The problem was never that these things didn’t exist. The problem was that nothing connected them. So we set out to build that connection.',
  },

  { type: 'h2', text: 'Our first attempt didn’t survive contact with reality' },
  { type: 'p', text: 'Our first iteration explored a multi-agent architecture using the Claude API directly:' },
  {
    type: 'image',
    src: `${F}first-attempt.webp`,
    width: 2000,
    height: 1302,
    flat: true,
    alt: 'A flow from Figma URL input through a component and token fetcher agent (with Figma MCP), a mapping agent (with the POP component library MCP: components, icons, tokens), an output formatter and code generation to a preview, marked “Didn’t work out”.',
    caption: 'The first attempt: a chain of agents, from Figma URL to preview. It didn’t work out.',
  },
  {
    type: 'ul',
    items: [
      '**Agent 1:** Fetches and extracts components from the Figma screen',
      '**Agent 2:** Processes and analyses the extracted data for frontend code generation',
      '**Agent 3:** Handles backend logic generation',
      '**Agent 4:** Coordinates between agents and resolves errors in the pipeline',
    ],
  },
  { type: 'p', text: 'Theoretically sound. In practice, it ran into three walls fast.' },
  {
    type: 'p',
    text: 'Managing multiple agent calls through the Claude API became complex and unreliable. The frontend was built on Next.js, but our codebase at POP uses Kotlin, so the generated code was targeting the wrong language entirely. And there was no way to view or verify the output, meaning the system was generating into a void with no feedback loop.',
  },
  {
    type: 'p',
    text: 'We abandoned the approach. Not because multi-agent architectures are wrong, but because we were building complexity before we had established correctness.',
  },
  { type: 'p', text: 'So we simplified.' },

  { type: 'h2', text: 'The solution: Claude desktop app + context files' },
  {
    type: 'image',
    src: `${F}component-mapping.webp`,
    width: 2000,
    height: 1292,
    onPaper: true,
    alt: 'An orange button rendered in a preview next to ButtonSpecs.kt, the Kotlin file holding its exact heights and paddings taken from Figma’s spacing tokens.',
    caption: 'A design system component next to the code that defines it.',
  },
  { type: 'p', text: 'The new approach works in three movements:' },
  {
    type: 'p',
    text: '**Component-to-code mapping.** Every design system component is explicitly linked to its coded counterpart, like states, behaviours, properties, all of it. No interpretation required.',
  },
  {
    type: 'p',
    text: '**Screens to code.** When a designed screen comes in, the platform assembles it using those mapped components. The same way a developer would. Just without the guesswork.',
  },
  {
    type: 'p',
    text: '**New components to code.** When something new appears that isn’t in the design system yet, the platform doesn’t break. It has learned how components are built at our scale and replicates the patterns, the conventions, and the architecture.',
  },
  {
    type: 'p',
    text: 'For **V1**, we kept it focused. Of the three movements, we built two: the Markdown documentation that maps components to code, and the screen-to-code setup. The third one, generating code for new components, gets easier once these two are in place. So we started there.',
  },
  { type: 'p', text: 'The approach was straightforward:' },
  {
    type: 'image',
    src: `${F}the-approach.webp`,
    width: 2000,
    height: 1174,
    flat: true,
    alt: 'A flow from Figma URL input (with Figma annotations) into the Claude desktop app (with context files: the Bridge file, the component library and the codebase tree), producing a screen preview and production-ready Kotlin code.',
    caption: 'V1: the Claude desktop app with context files, from a Figma URL to production-ready Kotlin.',
  },
  {
    type: 'ol',
    items: [
      'Prepare high-quality context files, a Bridge File that maps the design system and codebase together.',
      'Load the Claude Desktop App with a system prompt and all context files attached.',
      'Run Figma-to-code generation through Claude with the full POP codebase as context.',
    ],
  },
  {
    type: 'aside',
    title: '🤔 Why not just generate fresh code with Cursor or Claude from scratch?',
    text: 'Because that would create a parallel codebase that nobody trusts. Our developers already have a codebase they’ve built, reviewed, and own. The components in it are battle-tested. What we needed wasn’t new code – it was accurate translation of design decisions into the code that already exists. That way the generated output slots directly into the real project, developers can actually use it, and the boring part, replicating components from design, gets automated. What’s left for the developer is the logic: the part that actually requires human judgment.',
  },

  { type: 'h2', text: 'Building context files (aka agentic documentation)' },
  { type: 'h3', text: 'What are context files and why are they needed?' },
  {
    type: 'p',
    text: 'Normal design system documentation is written for humans. It explains why a component exists, when to use it, how it looks. It lives in Storybook, Notion, or a Figma page, and it assumes the reader can look at a picture and infer context.',
  },
  { type: 'p', text: 'AI agents can’t do that.' },
  { type: 'p', text: 'When an agent reads your documentation, it needs:' },
  {
    type: 'ul',
    items: [
      'Exact import paths (the precise file location of each component in the codebase): not “import from the component library”',
      'Exact prop names (the specific settings each component accepts, like size="large" or enabled=false): not “the button has a size option”',
      'Explicit constraints: what is forbidden, not just what is preferred',
      'Machine-parseable structure: consistent Markdown or JSON, not prose',
      'Figma-to-code mappings: which Figma component ID links to which code import',
    ],
  },
  {
    type: 'p',
    text: 'When documentation has these properties, we call it agentic documentation: structured, explicit, and designed to be consumed by an AI as input context.',
  },
  { type: 'p', text: 'We created five agentic documentation files that form the backbone of V1:' },
  {
    type: 'image',
    src: `${F}context-files.webp`,
    width: 2000,
    height: 1231,
    flat: true,
    alt: 'A table of the five context files: POP design system documentation (Markdown, per component), the component library (Kotlin), the Bridge file (Markdown), Figma annotations (a Figma artboard) and the codebase tree (Markdown), each with its purpose.',
    caption: 'The five context files behind V1.',
  },

  { type: 'h3', text: 'POP design system documentation' },
  {
    type: 'p',
    text: 'These are Markdown documentation files that describe the Figma design system: its components, variants, tokens, usage rules, and patterns. Claude cannot directly read Figma files at the time of code generation in the Claude Desktop App setup. These MD files serve as a structured, readable snapshot of the design system that Claude can reference.',
  },
  { type: 'p', text: '**What they contain:**' },
  {
    type: 'ul',
    items: [
      'Component inventory: all components available in the Figma design system (e.g., Button, Badge, TextField, Card)',
      'Variants and props for each component',
      'Token definitions: colors, spacing, typography scales, elevation',
      'Usage guidelines and do/don’t patterns from the design system',
    ],
  },

  { type: 'h3', text: 'Bridge file' },
  {
    type: 'p',
    text: 'Without it, an AI reading isDisabled = True from Figma would likely write isDisabled = true in code, which doesn’t exist. The correct codebase parameter is enabled = false: an inverted boolean with a completely different name.',
  },
  {
    type: 'p',
    text: 'A file that maps Figma design tokens and component names to their corresponding definitions in the codebase. The Design System MD files were used as input, along with manual review of the codebase, to produce the correct mappings.',
  },
  { type: 'p', text: 'What it contains:' },
  {
    type: 'ul',
    items: [
      'Token mappings: e.g., Figma color token surface/background/gray/subtle → the corresponding Kotlin variable or hex value used in the codebase',
      'Component name mappings: e.g., Figma component name Badge/Subtle → the Kotlin class or composable name and its usage pattern',
      'Any deviations or overrides where the design system and codebase diverge',
    ],
  },
  {
    type: 'image',
    src: `${F}bridge-file.webp`,
    width: 2000,
    height: 991,
    onPaper: true,
    alt: 'An excerpt of the Bridge file: section A, parent color token mapping, the grey palette, a table mapping each Figma colour token (Greys/Grey-1000 to Grey-100) to its hex value, Kotlin file, codebase variable and code pattern.',
    caption: 'A slice of the Bridge File: Figma colour tokens mapped to the codebase.',
  },
  {
    type: 'p',
    text: 'In Figma, a TextField has an Is Active: True / False property, a boolean property you flip on the frame to preview the active state. In the codebase, there is no isActive parameter anywhere. The active/focused visual state is derived internally from isFocused, which fires when the user actually taps the field. You cannot force-render the active state from outside the composable.',
  },
  {
    type: 'p',
    text: 'A Bridge File doesn’t just map design properties to code, it pre-resolves the three things an AI needs to avoid hallucinating:',
  },
  {
    type: 'ol',
    items: [
      'The exact parameter name',
      'The polarity of the value',
      'Whether a property is something you pass in or something the component derives internally',
    ],
  },

  { type: 'h3', text: 'Codebase tree' },
  {
    type: 'p',
    text: 'When Claude generates code that needs to fit into an existing project, it needs to know where to import from, how files are named, and how the project is organised. Without this, it either reads every file in the repository (slow and token-expensive) or invents import paths. (An import path is simply the address of a file or component in your codebase.)',
  },
  {
    type: 'p',
    text: 'The codebase tree is a single Markdown file that solves this: directory structure, key file paths, import conventions, and any POP-specific patterns that differ from standard Kotlin. It’s the navigation layer. It tells Claude “here is where everything lives”, so generated code lands correctly the first time.',
  },

  { type: 'h3', text: 'Figma Annotations' },
  { type: 'p', text: 'For each component in the design system, an annotation documents:' },
  {
    type: 'ul',
    items: ['Component name and Figma node ID', 'Code import path', 'When to use / when not to use', 'Variants and tokens used', 'AI agent rules'],
  },
  {
    type: 'p',
    text: 'When Claude reads a Figma file via MCP, it reads all pages, including the annotation page. If annotations are structured consistently, Claude can cross-reference every component it finds in the design against the spec written for it. This is what closes the loop between “Claude sees a component” and “Claude knows exactly how to render it in code.”',
  },

  { type: 'h2', text: 'The workflow, step by step' },
  {
    type: 'ol',
    items: [
      'A user opens the Claude Desktop App and starts a new conversation.',
      'The system prompt is loaded, setting Claude’s role as a Figma-to-code assistant with full knowledge of the POP design system and codebase conventions.',
      'All context files are attached: Bridge File, Design System MD files, Codebase and the Codebase Tree.',
      'The user provides the Figma screen URL.',
      'Claude reads the screen via Figma MCP, identifies components and layout, cross-references against the Bridge File and design system docs, and generates Kotlin frontend code.',
      'The production-ready Kotlin code is generated in Android Studio and uses correct tokens, component names, and import paths because it has the full context to do so.',
      'Output is previewed on an Android mobile device.',
    ],
  },
  {
    type: 'image',
    src: `${F}result.webp`,
    width: 2000,
    height: 1397,
    onPaper: true,
    alt: 'A “Choose a plan” screen as input from Figma next to the Android preview generated from it, nearly identical.',
    caption: 'In: the Figma screen. Out: the Android preview generated from it.',
  },

  { type: 'h2', text: 'V1 result analysis' },
  {
    type: 'p',
    text: '**~90% of generated screens match the Figma design without manual correction. The generated code achieved an 88% match with our existing codebase.**',
  },
  {
    type: 'p',
    text: 'The remaining 10% typically involves incorrect token color on the back chevron in the app bar, overflow issues in the tab stack, or minor button padding misalignments.',
  },

  { type: 'h2', text: 'Where things still break' },
  {
    type: 'ul',
    items: [
      'The Bridge File requires manual maintenance whenever the design system or codebase changes. Right now that’s a person’s job. We plan to automate this process in V2.',
      '10% inaccuracy is still meaningful for production use. It’s not a blocker, but it’s not done.',
    ],
  },

  { type: 'h2', text: 'What’s next' },
  { type: 'p', text: 'V1 is live. We’re still breaking it, learning from it, and tightening the parts that aren’t right yet.' },
  {
    type: 'p',
    text: 'The 90% is useful. The 10% is interesting because it’s telling us exactly where the context is thin, where the Bridge File has gaps, and where the architecture needs to evolve.',
  },
  {
    type: 'p',
    text: 'Currently, this process is executed through the Claude application. In V2, we plan to develop a dedicated platform powered by the Claude API, enabling designers to submit Figma links directly and initiate the workflow from a centralized interface.',
  },
  { type: 'p', text: 'We plan to add support for behaviors, frame navigation, and full workflow execution.' },
  { type: 'p', text: 'There’s more to share. We’ll be back with it.' },
  {
    type: 'p',
    text: 'This came together because of great collaboration. Special thanks to all who guided, challenged, and built this alongside.',
  },
  {
    type: 'image',
    src: `${F}the-team.webp`,
    width: 2000,
    height: 750,
    flat: true,
    alt: 'The team: Ritik Gupta, Design Technologist; Deepanshi Sharma, Product Designer; Kushagra Swami, AI Lead Product Designer; Arpit Bhatia, Head of Design; and Sneha, Senior Android Developer.',
    caption: 'The team behind it.',
  },
];

/* ── AI Image Pipeline — condensed from the Substack write-up:
      harsh3101.substack.com/p/end-to-end-e-commerce-catalogue-image */
const CATALOGUE: Block[] = [
  { type: 'h2', text: '1 lakh images, one look' },
  {
    type: 'p',
    text: 'An apparel catalogue looks effortless from the outside: every hoodie on the same clean background, in the same light, at the same crop. Behind it are vendor photos shot in a hundred different studios. Before a SKU goes live, someone has to clean each one up, and at 1 lakh+ images, “someone” stops being a plan.',
  },
  {
    type: 'p',
    text: 'One AI editing script wasn’t the answer either. A good prompt gets you a great demo, not a catalogue: at this volume some edits come back with a blurred logo or a warped sleeve, and nobody can eyeball every one. So we built a loop instead. Edit, check, fix what failed, check again, all in n8n, with Gemini doing the visual work.',
  },
  {
    type: 'image',
    src: '/assets/media/catalogue/three-phases.webp',
    width: 1436,
    height: 382,
    onPaper: true,
    alt: 'Three pipelines: core editing, automated QC, and failure re-editing, feeding a production-ready catalogue',
    caption: 'Three pipelines, one loop: edit → QC → re-edit what failed.',
  },

  { type: 'h2', text: 'Phase 1: Edit' },
  {
    type: 'p',
    text: 'It all runs off a Google Sheet. One tab holds the master editing prompt (lighting, fit, background rules), the other holds the inventory: SKU, style code, image URL and an empty “edit status” column. For each row, n8n downloads the vendor photo and our standard background, hands both to Gemini with the prompt, uploads the result to Supabase and writes the link, plus a live preview, back into the sheet.',
  },
  { type: 'p', text: 'Three small decisions are what let it run at scale:' },
  {
    type: 'ol',
    items: [
      'An empty status is the gate. Only rows with no edit status get picked up, so a crash or a rerun never edits (or pays for) the same image twice.',
      '500 images per run, max. Holding hundreds of 5 MB images in memory crashed the n8n worker; capping the batch kept it steady.',
      'One image at a time. Download, edit, upload and write-back add up to about 3.8 s per image, roughly 15 a minute, which keeps us under every rate limit without a single sleep node.',
    ],
  },
  {
    type: 'image',
    src: '/assets/media/catalogue/phase-1-edit.webp',
    width: 2048,
    height: 668,
    flat: true,
    alt: 'The Phase 1 n8n workflow',
    caption: 'Phase 1: sheet → filter → loop → fetch both images → Gemini edit → Supabase → back to the sheet.',
  },

  { type: 'h2', text: 'Phase 2: Let AI check AI' },
  {
    type: 'p',
    text: 'Every row marked “Success” moves on to quality control. A faster model, Gemini 2.5 Flash, looks at the vendor photo and the edit side by side and answers PASS or FAIL: did the logo survive, is the garment distorted, are the edges against the background clean?',
  },
  {
    type: 'p',
    text: 'A fail has to come with a reason. The reply is split on “REASON:” and written straight into a QC remark column, things like “Sleeve logo blurred during compositing”. And as in Phase 1, only rows that haven’t been checked get picked up, so nothing is inspected twice.',
  },
  {
    type: 'image',
    src: '/assets/media/catalogue/phase-2-qc.webp',
    width: 1700,
    height: 440,
    flat: true,
    alt: 'The Phase 2 QC workflow in n8n',
    caption: 'Phase 2: one Gemini check per image, split into passed and failed.',
  },

  { type: 'h2', text: 'Phase 3: Fix what failed' },
  {
    type: 'p',
    text: 'Failed rows get a second attempt, with more context and a stronger model. Gemini 3 Pro sees three images (the background, the original and the failed edit), and the prompt carries the QC remark: “The qc failure reason being: …”. It knows exactly what went wrong and is told to fix that.',
  },
  {
    type: 'p',
    text: 'If the failed image can’t be fetched, the flow falls back to the original photo instead of stopping. The old link and remark are kept in history columns, the status becomes “Success-1”, and the row goes back through QC like everything else.',
  },
  {
    type: 'image',
    src: '/assets/media/catalogue/phase-3-re-edit.webp',
    width: 2100,
    height: 724,
    flat: true,
    alt: 'The Phase 3 re-editing workflow in n8n',
    caption: 'Phase 3: the failure reason goes back into the prompt.',
  },
  {
    type: 'quote',
    text: 'The trick wasn’t one perfect prompt. It was a loop that catches its own mistakes and tells the next model what they were.',
  },
  {
    type: 'p',
    text: 'That loop took 1 lakh+ catalogue images from raw vendor shots to production-ready. The spreadsheet doubles as the dashboard: every row shows its status, its preview and, if it failed, why.',
  },
];

/* front-most folder on the home stack first */
export const BLOGS: Blog[] = [
  {
    slug: 'ai-image-catalogue-cleaning',
    title: 'AI Image Pipeline',
    dek: 'An AI automation that cleaned 1 lakh+ catalogue images, with AI checking AI’s work',
    readTime: '3m read',
    heading: 'Catalogue Image Editing, End to End',
    date: 'September 8, 2026',
    substack: 'https://harsh3101.substack.com/p/end-to-end-e-commerce-catalogue-image',
    theme: 'green',
    /* in the strip left of the paper (0 → 207 design px); drag them anywhere */
    stickers: [
      { src: '/assets/stickers/gemini.webp', x: 516, y: 56,  w: 166 },
      { src: '/assets/stickers/bloom.webp',  x: 508, y: 270, w: 180 },
      { src: '/assets/stickers/n8n.webp',    x: 500, y: 492, w: 192 },
    ],
    blocks: CATALOGUE,
  },
  {
    slug: 'motion-to-code',
    title: 'Motion to Code',
    dek: 'Our dig into how we cracked a workflow to turn motion into production - ready code',
    readTime: '5m read',
    heading: 'Motion to Code',
    date: 'October 20, 2026',
    medium: 'https://medium.com/@deepanshi.sharma2722/figma-motion-to-code-closing-the-gap-between-design-and-delivery-a9ccad8e8c14',
    theme: 'blue',
    /* design px from the folder's top-left, in the strip left of the paper
       (0 → 207) since the page was widened; drag them anywhere */
    stickers: [
      { src: '/assets/stickers/bloom.webp',  x: 500, y: 52,  w: 193.35 },
      { src: '/assets/stickers/motion.webp', x: 518, y: 282, w: 161.02 },
      { src: '/assets/stickers/figma.webp',  x: 536, y: 492, w: 125.44 },
    ],
    blocks: [
      {
        type: 'tvVideo',
        src: '/assets/media/motion/intro.mp4',
        poster: '/assets/media/motion/intro-cover.webp',
        posterPlay: true,
        label: 'Motion to Code',
      },
      { type: 'h2', text: 'The 800 decisions' },
      { type: 'p', text: 'Designers make about 800 decisions while building a user journey. I’m not counting the big journey calls here, like using a bottom sheet or taking someone into an immersive flow to upload a profile photo. Those are judgement calls shaped by the designer’s thesis and by heuristics. The 800 are the micro decisions: auto-layout, spacing, padding, sizing, and showing every edge case with as much fidelity as we can. This has always been part of a designer’s day.' },
      { type: 'p', text: 'Then the handoff happens, and a frontend engineer is expected to understand and implement those 800 decisions while building the flow and platform work around it with a deadline on their head.' },
      { type: 'p', text: 'And chasing this deadline some decisions gets lost. It’s not anyones faults in-fact its a process problem. In the age of AI everyone wants to spend more time on things that are important for them.' },
      { type: 'p', text: 'That’s the idea behind our UI-to-Code approach. UX designers own the 800 decisions, which is the visual hygiene. Earlier, getting that hygiene involved rounds of bug bashes, another cycle of QA adding to the delay in timeline. Now the system gives it to us by default. Designers like crafting experiences, and they’re making those 800 decisions anyway.' },
      { type: 'h3', text: 'But, we wanted more' },
      { type: 'p', text: 'Once we started shipping UI code, our wants outran what we had again. Most of the app started to feel static. Our visual language at POP is Future-Retro Noir, and it’s distinctive enough that it practically asks to move. So the conversation became: could we ship motion design code too?' },
      { type: 'p', text: 'In a conventional bootstrapped organisation, even basic motion takes at least 2 Design Engineers (DEs) and an in-house Motion Designer (MD). For us it was 2 MDs and 2 DEs. The workload wasn’t a steady stream, so the DEs kept getting pulled onto other work, and getting their time back was a hassle.' },
      { type: 'p', text: 'We decided to lock in, and that’s how Motion-to-Code started.' },
      { type: 'h2', text: 'Problem: motion gets lost in handoff' },
      { type: 'h3', text: 'What motion design is?' },
      {
        type: 'bento',
        label: 'Motion we built in-house',
        clips: [
          { area: 'orb', src: '/assets/media/motion/bento/orb.mp4', poster: '/assets/media/motion/bento/orb.webp', label: 'A glowing orb of dots that ripples as it breathes' },
          { area: 'number', src: '/assets/media/motion/bento/number-input.mp4', poster: '/assets/media/motion/bento/number-input.webp', label: 'Typing an amount to pay, the rupee figure animating in' },
          { area: 'nav', src: '/assets/media/motion/bento/bottom-nav.mp4', poster: '/assets/media/motion/bento/bottom-nav.webp', label: 'The home screen’s bottom navigation moving between tabs' },
          { area: 'pay', src: '/assets/media/motion/bento/slide-to-pay.mp4', poster: '/assets/media/motion/bento/slide-to-pay.webp', label: 'Slide to pay: the handle springs forward, inviting the drag' },
          { area: 'swipe', src: '/assets/media/motion/bento/swipe-to-refine.mp4', poster: '/assets/media/motion/bento/swipe-to-refine.webp', label: 'Swipe to refine: product cards swiped left and right' },
        ],
      },
      { type: 'p', text: 'Is motion design just movement? No! Motion design is movement, timing and transitions used to show how an interface behaves. Take the slide-to-pay motion. The forward bounce and spring on the button nudges the user to drag the white handle the right way and complete the action.' },
      { type: 'p', text: 'Software has no physical feedback of its own, so it borrows from physical things: a button that gives when pressed, a toggle that slides on. Take that away and a working app feels static and a bit broken, because nothing shows cause and effect. Copying a visual design is easy now. How an interface behaves is what sets it apart.' },
      { type: 'p', text: 'Pull-to-refresh is a good example. Before it, refreshing a feed meant tapping a small button crammed into the navbar. In Tweetie, the Twitter client Loren Brichter built in 2009, adding other controls left no room for that button. He didn’t look for more screen space. He asked why refreshing couldn’t be part of the scroll gesture people were already making. Motion design earns its place when it makes an interaction understandable at the moment someone needs to understand it.' },
      { type: 'h3', text: 'Why most apps still don’t have it' },
      {
        type: 'image',
        src: '/assets/media/motion/lost-in-handoff.webp',
        width: 2000,
        height: 560,
        tune: 'handoff',
        alt: 'A design pen tool on the left and a code symbol on the right, joined by a single line that frays into many tangled strands in the middle, with a red warning sign where they tangle.',
        onPaper: true,
      },
      { type: 'p', text: 'A lot of motion never survives handoff. It competes with higher-priority engineering work, and the gap between what was designed and what ships keeps growing. The problem is what an idea has to get through to reach production, because motion competes with everything else that needs to ship, not just the design timeline.' },
      { type: 'h3', text: 'Where it breaks' },
      { type: 'p', text: 'Design teams are making more motion than ever. Ideas aren’t the bottleneck. Getting them into code is. These are the problems we kept running into:' },
      {
        type: 'ol',
        items: [
          'Priorities collide. A designer thinks “this transition is essential” while engineering thinks “we need to fix the payment failure”. Motion ends up as a nice-to-have.',
          'Design tools and code don’t map 1:1. Figma shows how something should look, and code has to describe how it behaves. The properties used in Rive, Figma Motion or LottieFiles differ a lot from how the same motion is written in code.',
          'It gets translated by interpretation. The design becomes a rough guide. Developers get as close as they can, and details get lost on the way.',
          'Iteration is slow. Every tweak means rebuilding, retesting, watching it and adjusting again. Small changes turn into several cycles, and this is where our workflow comes in.',
          'Rive helps but doesn’t cover everything. Exported animation files skip hand-coding, but they cost load time before anything renders and extra overhead when a component repeats across a feed or list. They also take engineering time to integrate, and they fit poorly with interactions tied to native gestures or haptics.',
        ],
      },
      { type: 'h3', text: 'What we did' },
      { type: 'p', text: 'We built an AI workflow where you give it a motion reference and get the animation integrated in the app. It has two stages: capture the motion, then integrate it. We feed the reference video and values to Google AI Studio, which generates a single React motion code file. We then give that file, our existing codebase and a system prompt to Claude Code, and it returns the codebase with the motion integrated.' },
      {
        type: 'image',
        src: '/assets/media/motion/workflow.webp',
        width: 2000,
        height: 862,
        alt: 'The workflow: Motion Input (video and values) goes through Google AI Studio to Motion Code, a single React.js file. Claude Code combines that with the Existing Codebase, in any language, into a Motion Integrated Codebase.',
        onPaper: true,
      },
      { type: 'h2', text: 'Step 1: Capture the motion' },
      { type: 'h3', text: 'A: From an existing Figma motion' },
      {
        type: 'ol',
        items: [
          'Start with the motion in Figma. We iterate in the design tool, since our assets already live there. Once we settle on a version, Claude exports its values: each element’s timeframe, the property that changes (position, opacity and so on), and its interpolator value, which sets the curve and flow of the transition. One caution: it isn’t good at exporting positions. If you move an object along the x axis from A to B, it won’t give you exact values, so that part is still manual. We’re working on a skill file for it.',
          'Turn motion into code. We give Google AI Studio the reference video and the values with a system prompt, and it generates the coded animation.',
          'Review the output. We get coded output with tunable values.',
        ],
      },
      {
        type: 'image',
        src: '/assets/media/motion/capture-workflow.webp',
        width: 2000,
        height: 650,
        onPaper: true,
        alt: 'Motion Input (Figma motion and values) goes to Google AI Studio with a system prompt, which gives Google AI Studio Output: coded output with tuned values.',
      },
      { type: 'h3', text: 'B: From a reference video' },
      {
        type: 'refDiagram',
        label: 'A motion reference (a soft purple blob turning) and a still of the look we want (a red dotted orb) go through Gemini and come out as the coded animation: the orb, glowing and rippling, running in an app window.',
      },
      { type: 'p', text: 'Some motion can’t be built in a design tool, because it’s imagined or just a reference, or because designers don’t have the bandwidth to build it.' },
      {
        type: 'ol',
        items: [
          'Pair a reference video with the Figma design. The video shows how things move, and the Figma design shows the look and layout of the interaction.',
          'Turn motion into code. Same as Route A: we give Google AI Studio the video with a system prompt and get back a single coded file of the animation.',
        ],
      },
      { type: 'h2', text: 'Step 2: Integrate the motion' },
      {
        type: 'image',
        src: '/assets/media/motion/integrate.webp',
        width: 2000,
        height: 788,
        alt: 'Integrating the motion: the Motion Code (a single React.js file) and the Existing Codebase both go into Claude Code, which gives the Motion Integrated Codebase.',
        onPaper: true,
      },
      { type: 'p', text: 'We give Claude Code the motion code file, our existing codebase and a system prompt. It returns the codebase with the motion merged in.' },
      { type: 'h2', text: 'Results' },
      { type: 'p', text: 'This is the generated result after integration. The orb now lives on the POPgenie landing screen.' },
      {
        type: 'resultPhone',
        label: 'The Motion Integrated Codebase becomes the app: on a phone, the POPgenie screen shows the glowing orb rippling above the POPgenie name.',
      },
      { type: 'p', text: 'We didn’t only replicate one animation. We built it on parameters and tunable values, and those values are our token system. So the work comes down to picking the right tokens and wiring up the state. An interaction that used to take weeks of design review, estimation and correction rounds now ships in a day or two.' },
      { type: 'p', text: 'The animation itself didn’t get simpler. The slow part was turning intent into precise values, and the token system handles that. The pipeline doesn’t make animation any easier to design. It makes a well designed interaction cheap enough to build, so the good ones stop sitting in the backlog.' },
    ],
  },
  {
    slug: 'figma-ui-to-code',
    title: 'Figma UI to Code',
    dek: 'Designers shouldn’t have to choose between beautiful and buildable anymore',
    readTime: '10m read',
    heading: 'Figma UI to Code',
    date: 'October 20, 2026',
    medium: 'https://medium.com/@deepanshi.sharma2722/figma-ui-to-android-code-e54718fb7286',
    theme: 'orange',
    stickers: [
      { src: '/assets/stickers/figma.webp', x: 522, y: 56,  w: 149.49 },
      { src: '/assets/stickers/arc.webp',   x: 518, y: 290, w: 159.14 },
      { src: '/assets/stickers/bloom.webp', x: 534, y: 500, w: 125.44 },
    ],
    blocks: FIGMA_UI,
  },
];

export function getBlog(slug: string): Blog | undefined {
  return BLOGS.find((b) => b.slug === slug);
}

/** the blog after this one, wrapping round to the first */
export function nextBlog(blog: Blog): Blog {
  return BLOGS[(BLOGS.indexOf(blog) + 1) % BLOGS.length];
}
