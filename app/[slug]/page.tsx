import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BLOGS, getBlog, nextBlog } from '@/lib/content';
import { cardArt } from '@/lib/art';
import { COVER_STRETCH, READER_WIDEN } from '@/lib/reader';
import OpenFolderArt, { CoverBack } from '@/components/OpenFolderArt';
import Article from '@/components/Article';
import Stickers, { StickersStill } from '@/components/Stickers';
import { CoverStitch } from '@/components/Stitch';
import { NarrowBlank } from '@/components/Card';
import PaperSheet from '@/components/PaperSheet';
import ReaderShell from '@/components/ReaderShell';
import GlyphText from '@/components/GlyphText';
import ShareButton from '@/components/ShareButton';
import NextCard from '@/components/NextCard';

type Props = { params: Promise<{ slug: string }> };

// every blog is built ahead of time; anything else is a 404
export const dynamicParams = false;

export function generateStaticParams() {
  return BLOGS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const blog = getBlog((await params).slug);
  return blog ? { title: blog.title, description: blog.dek } : {};
}

/* Geometry is the Figma frame "Frame 2 → when user selects one folder to read"
   (2143:73443) and the article page (2186:83608), measured at 1512 × 951 — see
   the reader section of app/globals.css. */
export default async function ReaderPage({ params }: Props) {
  const blog = getBlog((await params).slug);
  if (!blog) notFound();
  const next = nextBlog(blog);
  const art = cardArt(blog.slug);

  return (
    // keyed so moving to the next blog remounts it and plays the turn again
    <ReaderShell key={blog.slug} slug={blog.slug}>
      {/* the open sheet's grain, wide screens only (components/OpenFolderArt.tsx) */}
      <link rel="preload" as="image" href="/assets/folder/grain.webp" media="(min-width: 901px)" />
      {/* the black bar above the folder */}
      <header className="reader__bar">
        {/* fetched once the folder has opened (components/NextCard.tsx) */}
        <Link className="back" href="/" prefetch={false}>
          <img src="/assets/ui/chevron.svg" alt="" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <GlyphText as="h2" className="reader__title" text={blog.title} />
        <GlyphText className="reader__dek" text={blog.dek} />
        <span className="reader__rule" aria-hidden="true" />
        <GlyphText className="reader__read" text={blog.readTime} />
      </header>

      {/* --widen: how much wider than the frame the folder is drawn (lib/reader.ts) */}
      <div className="sheet" data-theme={blog.theme} style={{ '--widen': READER_WIDEN, '--cover-stretch': COVER_STRETCH } as CSSProperties}>
        {/* everything that turns: the folder, its stickers and the paper inside */}
        <div className="sheet__stage">
          {/* the same illustration the closed card uses, laid on its side: the
              art sits in a landscape box that is then turned a quarter clockwise */}
          {/* the art stops at 2097; a longer article carries the folder on with it */}
          <OpenFolderArt src={art.fold} />
          {/* The cover, in the stage's own coordinates rather than the turned
              box: it rides round with the stage during the turn and, once that
              is done, its fold is a real vertical line to hinge about. */}
          <div className="folder-cover" aria-hidden="true">
            <div className="folder-cover__face">
              {/* outside: the flap, its own thread, square at the fold */}
              <div className="folder-cover__front">
                <NarrowBlank>
                  <img className="folder-cover__art" src={art.cover} alt="" draggable={false} />
                </NarrowBlank>
                <CoverStitch src={art.base} orient="reader" />
              </div>
              {/* inside: the open sheet's left half (components/OpenFolderArt.tsx) */}
              <CoverBack src={art.fold}>
                <StickersStill list={blog.stickers} />
              </CoverBack>
            </div>
          </div>
          <p className="sheet__tab">{blog.title}</p>
          <Stickers list={blog.stickers} />
          <NarrowBlank>
            <img className="paper__clip" src="/assets/ui/clip.webp" alt="" aria-hidden="true" />
          </NarrowBlank>

          <article className="paper">
            <PaperSheet />
            <p className="paper__stamp">
              <span aria-hidden="true">·</span> Declassified <span aria-hidden="true">·</span>
            </p>
            {blog.medium && (
              <p className="paper__also">
                <span className="paper__also-lead">Also find this on</span>
                <a className="medium" href={blog.medium} target="_blank" rel="noopener noreferrer">
                  <img className="medium__mark" src="/assets/ui/medium.webp" alt="" draggable={false} />
                  <span>Medium</span>
                </a>
              </p>
            )}
            <div className="paper__content">
              <h1 className="paper__head">{blog.heading ?? blog.title}</h1>
              {(blog.author || blog.date) && (
                <p className="paper__date">
                  {blog.author}
                  {blog.author && blog.date && <span className="paper__dot" aria-hidden="true" />}
                  {blog.date}
                </p>
              )}
              <ShareButton />
              <span className="paper__hr" aria-hidden="true" />
              <div className="paper__body">
                <Article blocks={blog.blocks} />
              </div>
            </div>
            <p className="paper__end">
              <Spark />
              <span>The End</span>
              <Spark />
            </p>
          </article>
        </div>
      </div>

      <footer className="next">
        <img className="next__rule" src="/assets/ui/divider.svg" alt="" aria-hidden="true" />
        <NextCard next={next} />
      </footer>
    </ReaderShell>
  );
}

function Spark() {
  return (
    <svg className="spark" viewBox="0 0 21 21" aria-hidden="true">
      <path
        d="M10.5 0c1 5.5 5 9.5 10.5 10.5C15.5 11.5 11.5 15.5 10.5 21 9.5 15.5 5.5 11.5 0 10.5 5.5 9.5 9.5 5.5 10.5 0Z"
        fill="currentColor"
      />
    </svg>
  );
}
