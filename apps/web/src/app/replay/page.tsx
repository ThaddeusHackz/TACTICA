import { Landing, type BenchBay } from "@/components/landing/Landing";
import { agentsRegistry } from "@/lib/pilot";

const BAYS: Array<[label: string, department: RegExp]> = [
  ["Coaching", /coaching/i],
  ["Performance and medical", /performance|medical/i],
  ["Player welfare", /welfare/i],
  ["Analysis", /analysis/i],
  ["Recruitment and loans", /recruit/i],
];

export const metadata = { title: "Replay the press | TACTICA" };

export default function ReplayPage() {
  const bays: BenchBay[] = BAYS.map(([label, pattern]) => ({
    label,
    rooms: agentsRegistry.agents
      .filter((a) => pattern.test(a.department))
      .map((a) => ({ id: a.id, name: a.name, locked: !!a.medical_gated && process.env.FEATURE_MEDICAL !== "true" })),
  }));
  return (
    <>
      <Landing bays={bays} />
      <section aria-labelledby="film-title" className="no-reveal bg-[#101510] px-4 pb-16">
        <div className="mx-auto max-w-3xl">
          <h2 id="film-title" className="mb-3 font-serif text-xl font-semibold" style={{ color: "#FAF8F0" }}>The TACTICA brand film</h2>
          <video className="aspect-video w-full rounded-xl bg-black" controls muted playsInline preload="none" poster="/brand/poster.webp" aria-label="TACTICA brand film: the club crest and wordmark in motion">
            <source src="/brand/reel.mp4" type="video/mp4" />
            <a href="/brand/reel.mp4">Watch the TACTICA brand film</a>
          </video>
        </div>
      </section>
    </>
  );
}
