import Link from 'next/link';

const workspace = [
  ['/demo', '3D Pilot Match Explorer'], ['/agents', '19 Specialist Rooms'],
  ['/players', 'Player Cards'], ['/numbers', 'Numbers Desk'], ['/replay', 'Replay the Press'],
  ['/evidence', 'Evidence Workspace'], ['/matches/new', 'Upload Film & Records'],
  ['/matches', 'Match Library'], ['/qa', 'Analyst QA Console'],
];

export function SiteFooter() {
  return <footer className="no-print border-t border-border bg-charcoal text-muted">
    <div className="tricolor-bar" aria-hidden="true" />
    <div className="mx-auto max-w-7xl px-4 py-12 text-xs sm:px-6 lg:px-8">
      <div className="grid gap-8 md:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2 font-mono text-sm font-bold tracking-[0.2em] text-white">
            <img src="/brand/crest.png" alt="" width={28} height={28} />TACTICA
          </Link>
          <p className="mt-3 leading-relaxed">Explore the pilot match in 3D or bring your own images and club records to a football specialist.</p>
          <p className="mt-4 border-l-2 border-crimson pl-3 text-white">Built by Thaddeus Tagoe · Founder of TTECHNOLOGIES</p>
        </div>
        <div>
          <h3 className="font-mono uppercase tracking-wider text-gold">Workspace</h3>
          <ul className="mt-3 space-y-2">{workspace.map(([href, label]) => <li key={href}><Link href={href} className="hover:text-white">{label}</Link></li>)}</ul>
        </div>
        <div>
          <h3 className="font-mono uppercase tracking-wider text-emeraldAccent">Engineering</h3>
          <ul className="mt-3 space-y-2">
            <li><Link href="/architecture" className="hover:text-white">System Architecture</Link></li>
            <li><Link href="/settings" className="hover:text-white">Runtime &amp; RLS Status</Link></li>
            <li><a href="https://github.com/ThaddeusHackz/TACTICA" target="_blank" rel="noreferrer" className="hover:text-white">GitHub Repository</a></li>
          </ul>
        </div>
        <div>
          <h3 className="font-mono uppercase tracking-wider text-crimson">Governance &amp; Ethics</h3>
          <p className="mt-3"><Link href="/legal" className="hover:text-white">Compliance &amp; Legal Boundaries</Link></p>
          <p className="mt-3 leading-relaxed">Use only footage and records you have permission to share. Not for medical advice or betting tips.</p>
        </div>
      </div>
      <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-border/80 pt-6 text-[11px]">
        <p>&copy; 2026 TTECHNOLOGIES · Thaddeus Tagoe</p><p>Independent platform · No FIFA/UEFA affiliation</p>
      </div>
    </div>
  </footer>;
}
