'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const links = [
  ['/demo', 'Pilot match'], ['/agents', 'Backroom staff'], ['/players', 'Players'], ['/numbers', 'Numbers'], ['/evidence', 'Evidence'],
  ['/matches/new', 'Bring a match'], ['/matches', 'Match Lab'], ['/qa', 'QA Console'],
  ['/notebook', 'Notebook'], ['/architecture', 'Architecture'], ['/settings', 'Settings'],
];

export function TopNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = links.find(([url]) => pathname === url || pathname.startsWith(url + '/'))?.[0];
  const close = () => setOpen(false);
  return <header className="no-print sticky top-0 z-40 border-b border-border bg-canvas/90 backdrop-blur-xl">
    <div className="tricolor-bar" aria-hidden="true" />
    <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
      <Link href="/" onClick={close} className="flex items-center gap-2 font-mono text-sm font-bold tracking-[0.22em] text-ink">
        <img src="/brand/crest.png" width={32} height={32} alt="" />TACTICA
      </Link>
      <button type="button" className="rounded-md border border-border p-2 2xl:hidden" aria-controls="primary-nav" aria-expanded={open} aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>
      <nav id="primary-nav" aria-label="Primary" className={`${open ? 'flex' : 'hidden'} max-h-[75vh] w-full flex-col gap-1 overflow-y-auto text-sm font-medium 2xl:flex 2xl:w-auto 2xl:flex-row 2xl:items-center 2xl:text-xs`}>
        {links.map(([href, label]) => <Link key={href} href={href} onClick={close} aria-current={active === href ? 'page' : undefined} className={`rounded-md px-2 py-2 ${active === href ? 'bg-surfaceAlt text-ink' : 'text-muted hover:bg-surface hover:text-ink'}`}>{label}</Link>)}
        <a href="https://github.com/ThaddeusHackz/TACTICA" target="_blank" rel="noreferrer" className="p-2 text-muted hover:text-ink">GitHub</a>
        <Link href="/matches/new" onClick={close} className="rounded-md bg-crimson px-3 py-2 font-semibold text-white hover:bg-gold hover:text-canvas">Analyze Footage</Link>
      </nav>
    </div>
  </header>;
}
