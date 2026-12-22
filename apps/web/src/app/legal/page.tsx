export const metadata = {
  title: "Compliance & Legal Boundaries — TACTICA OS",
};

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="font-mono text-xs uppercase tracking-widest text-brass">
        Regulatory &amp; Rights Architecture
      </p>
      <h1 className="mt-2 font-serif text-4xl font-medium text-parchment">
        Hard Compliance Boundaries
      </h1>
      <p className="mt-3 text-sm text-muted">
        TACTICA enforces legal and sporting-governance constraints in code — not merely in documentation.
      </p>

      <div className="mt-8 space-y-5">
        {[
          {
            title: "1. Media Rights & Zero Broadcast Scraping",
            body: "TACTICA processes club-owned camera recordings (Veo, Pixellot, Spiideo), user-owned footage with signed rights attestations, open research datasets (Metrica Sports, StatsBomb Open Data), and customer-licensed data feeds. Pirated IPTV feeds and broadcast scraping are strictly prohibited.",
          },
          {
            title: "2. GDPR Article 9 Medical Fail-Closed Boundary",
            body: "FEATURE_MEDICAL defaults to false across MVP and V1. Medical tools (get_injury_history) and clinical agents (club_doctor, head_of_sports_science, physiotherapist) return HTTP 403 until formal GDPR Art. 9 DPIA, signed DPA/BAA, isolated ENCRYPTION_KEY_MEDICAL, penetration testing, and Responsible Clinician sign-off are completed.",
          },
          {
            title: "3. FIFA RSTP Article 19 Minor Protection",
            body: "Scouting search, similarity profiling, and recruitment shortlists refuse to profile players under age 16 without verified parental/guardian consent and club safeguarding attestation.",
          },
          {
            title: "4. EU AI Act Provenance & Human Sign-Off",
            body: "Every generated tactical report section is explicitly tagged with AI provenance (AI-generated · human-reviewed vs unreviewed) and requires coach sign-off before publication.",
          },
          {
            title: "5. Independent Trademark & Zero-Betting Policy",
            body: "TACTICA is created by Thaddeus Tagoe / TTECHNOLOGIES under the Apache-2.0 License. TACTICA is not affiliated with, endorsed by, or licensed by FIFA, UEFA, or any domestic league. TACTICA never generates betting odds or match-winner gambling tips.",
          },
        ].map((item) => (
          <section key={item.title} className="rounded-lg border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-parchment">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
