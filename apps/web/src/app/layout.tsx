import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Playfair_Display } from 'next/font/google';
import './globals.css';
import { TopNav } from '@/components/TopNav';
import { SiteFooter } from '@/components/SiteFooter';
import { TacticaCopilot as Copilot } from '@/components/TacticaCopilot';
import { MotionLayer } from '@/components/MotionLayer';
import { SignatureMotion } from '@/components/SignatureMotion';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap', fallback: ['Arial','sans-serif'] });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap', fallback: ['Georgia','serif'] });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap', fallback: ['Consolas','monospace'] });
export const viewport = { themeColor: '#FFFFFF', colorScheme: 'light' as const };
export const metadata: Metadata = {
  title: 'TACTICA | The Football Intelligence Operating System',
  applicationName: 'TACTICA',
  description: 'Review match footage, explore tactics and prepare training with 19 football specialists. Built by TTECHNOLOGIES.',
  icons: { icon: { url: '/brand/crest.png', type: 'image/png' } },
  openGraph: {
    title: 'TACTICA | The Football Intelligence Operating System',
    description: 'Review match footage, explore tactics and prepare training with 19 football specialists.',
    siteName: 'TACTICA',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'TACTICA | The Football Intelligence Operating System',
    description: 'Review match footage, explore tactics and prepare training with 19 football specialists.',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${inter.variable} ${playfair.variable} ${mono.variable}`}>
    <body className="flex min-h-screen flex-col bg-canvas font-sans text-ink antialiased">
      <style>{`
        .tactica-intro { display:none }
        @media screen and (prefers-reduced-motion:no-preference) {
          .tactica-intro { display:grid; place-content:center; justify-items:center; gap:16px; position:fixed; inset:0; z-index:9999; background:#10151b; color:white; pointer-events:none; font:700 1.5rem var(--font-inter),sans-serif; letter-spacing:.18em; visibility:hidden; animation:tacticaReveal 1.2s both }
          body:focus-within .tactica-intro { display:none }
          @keyframes tacticaReveal { 0%,70% { visibility:visible; opacity:1 } 100% { visibility:hidden; opacity:0 } }
        }
      `}</style>
      <div aria-hidden="true" className="tactica-intro">
        <span style={{width:96,height:96,background:'center/contain no-repeat url(/brand/crest.png)'}} />
        TACTICA
      </div>
      <MotionLayer />
      <SignatureMotion />
      <TopNav />
      <main className="relative z-[1] flex-1">{children}</main>
      <SiteFooter />
      <Copilot />
    </body>
  </html>;
}
