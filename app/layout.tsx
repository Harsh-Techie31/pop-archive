import type { Metadata, Viewport } from 'next';
import { awesomeSerif, figtree } from './fonts';
import Scale from '@/components/Scale';
import StitchTuner from '@/components/StitchTuner';
import TurnTuner from '@/components/TurnTuner';
import { HandoffTuner, ResultTuner, TvTuner } from '@/components/SizeTuner';
import { fitScript } from '@/lib/fit';
import { BLOGS } from '@/lib/content';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'POP Writes', template: '%s — POP Writes' },
};

/* The home page is kept unseen until its fonts and pictures are in, so it
   arrives whole rather than building up in pieces (dashed outlines, then
   stickers floating on nothing, then one folder at a time). Plain script, not
   React, so it lets the page in as soon as they are ready rather than once the
   app's own script has loaded. Capped at 3s, so it can never leave it blank. */
const HOME_GATE = `if(location.pathname==='/'){var g=document.documentElement,done=false;g.classList.add('home-pending');
function show(){if(done)return;done=true;g.classList.remove('home-pending');g.classList.add('home-arriving');setTimeout(function(){g.classList.remove('home-arriving')},400)}
setTimeout(show,3000);
document.addEventListener('DOMContentLoaded',function(){void document.body.offsetHeight;
var p=[].slice.call(document.querySelectorAll('.view--home img')).filter(function(i){return !i.classList.contains('folder__cover-art')}).map(function(i){return i.decode?i.decode().catch(function(){}):0});
if(document.fonts)p.push(document.fonts.ready);Promise.all(p).then(show)})}`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // --s / --mshift / --mk are written onto <html> before hydration, so React must not flag them
    <html lang="en" className={`${figtree.variable} ${awesomeSerif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: fitScript(BLOGS.length) + HOME_GATE }} />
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
