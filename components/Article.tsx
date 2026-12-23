import type { CSSProperties } from 'react';
import type { Block } from '@/lib/content';
import Tv from './Tv';
import TvPlayer from './TvPlayer';
import BentoGrid from './BentoGrid';
import ReferenceDiagram from './ReferenceDiagram';
import ResultPhone from './ResultPhone';

/* **bold** and *italic*, the only inline marks an article uses */
function rich(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, i) => {
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

/* the blog itself — one element per content block */
export default function Article({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((bl, i) => {
        switch (bl.type) {
          case 'h2':
            return <h2 key={i}>{bl.text}</h2>;
          case 'h3':
            return <h3 key={i}>{bl.text}</h3>;
          case 'quote':
            return <blockquote key={i}>{rich(bl.text)}</blockquote>;
          case 'aside':
            return (
              <aside key={i} className="aside">
                <p className="aside__title">{rich(bl.title)}</p>
                <p>{rich(bl.text)}</p>
              </aside>
            );
          case 'ol':
          case 'ul': {
            const List = bl.type;
            return (
              <List key={i}>
                {bl.items.map((it, j) => (
                  <li key={j}>{rich(it)}</li>
                ))}
              </List>
            );
          }
          case 'image':
            return (
              <figure
                key={i}
                className={[bl.onPaper && 'figure--on-paper', bl.flat && 'figure--flat', bl.tune && 'figure--tuned'].filter(Boolean).join(' ') || undefined}
                style={bl.tune ? ({ '--tune': `var(--size-${bl.tune}, 1)` } as CSSProperties) : undefined}
              >
                {/* width/height reserve its space before it arrives, so the page
                    never jumps (and the paper never redraws) as it loads */}
                <img
                  src={bl.src}
                  alt={bl.alt ?? ''}
                  width={bl.width}
                  height={bl.height}
                  loading="lazy"
                  decoding="async"
                />
                {bl.caption && <figcaption>{bl.caption}</figcaption>}
              </figure>
            );
          case 'slot':
            /* held open for media still to come: the frame it will fill, at its
               proportions (16:9 unless told), saying what goes in it */
            return (
              <figure
                key={i}
                className={`slot slot--${bl.media}`}
                style={{ aspectRatio: String(bl.ratio ?? 16 / 9) }}
                aria-hidden="true"
              >
                <span className="slot__kind">{bl.media === 'video' ? 'Video' : 'Image'}</span>
                <span className="slot__label">{bl.label}</span>
              </figure>
            );
          case 'resultPhone':
            return <ResultPhone key={i} label={bl.label} />;
          case 'refDiagram':
            return <ReferenceDiagram key={i} label={bl.label} />;
          case 'bento':
            return <BentoGrid key={i} clips={bl.clips} label={bl.label} />;
          case 'tvVideo':
            return <TvPlayer key={i} src={bl.src} poster={bl.poster} label={bl.label} />;
          case 'tv':
            return <Tv key={i} caption={bl.caption} />;
          case 'video':
            return (
              <figure key={i}>
                <video
                  src={bl.src}
                  poster={bl.poster}
                  controls={!bl.autoplay}
                  playsInline
                  autoPlay={bl.autoplay}
                  muted={bl.autoplay}
                  loop={bl.loop}
                />
                {bl.caption && <figcaption>{bl.caption}</figcaption>}
              </figure>
            );
          default:
            return <p key={i}>{rich(bl.text)}</p>;
        }
      })}
    </>
  );
}
