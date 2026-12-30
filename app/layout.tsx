import type { Metadata, Viewport } from 'next';
import { awesomeSerif, figtree } from './fonts';
import Scale from '@/components/Scale';
import StitchTuner from '@/components/StitchTuner';
import TurnTuner from '@/components/TurnTuner';
import { HandoffTuner, ResultTuner, TvTuner } from '@/components/SizeTuner';
import { fitScript } from '@/lib/fit';
import { gateScript } from '@/lib/gate';
import { BLOGS } from '@/lib/content';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'POP Writes', template: '%s — POP Writes' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // --s / --mshift / --mk are written onto <html> before hydration, so React must not flag them
    <html lang="en" className={`${figtree.variable} ${awesomeSerif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: fitScript(BLOGS.length) + gateScript(BLOGS.map((b) => b.slug)) }} />
      </head>
      <body>
        <Scale folders={BLOGS.length} />
        {children}
        {/* the dashed-border tuner, development only — never in a build */}
        {process.env.NODE_ENV === 'development' ? <StitchTuner /> : null}
        {process.env.NODE_ENV === 'development' ? <TurnTuner /> : null}
        {process.env.NODE_ENV === 'development' ? <TvTuner /> : null}
        {process.env.NODE_ENV === 'development' ? <HandoffTuner /> : null}
        {process.env.NODE_ENV === 'development' ? <ResultTuner /> : null}
      </body>
    </html>
  );
}
