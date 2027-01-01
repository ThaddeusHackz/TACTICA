"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { describe, mediaClock, PILOT_WINDOWS, type WindowKey } from "@/lib/landing/moments";
import { saveDecision } from "@/lib/notebook";
import { openAsk } from "@/lib/ask-context";
import { MatchStage } from "./MatchStage";
import { PitchSvg } from "./PitchSvg";
import "./landing.css";

export interface BenchRoom { id: string; name: string; locked: boolean }
export interface BenchBay { label: string; rooms: BenchRoom[] }

const OPTIONS = [
  { id: "hold", title: "Hold the pivot", gain: "Keeps the central lane screened behind the first presser.", concede: "Gives their ball carrier time to turn and pick the pass.", falsify: "The next sample shows the counter still arriving through the middle with the pivot held." },
  { id: "step", title: "Step to the ball", gain: "Takes away time on the first pass after the turnover.", concede: "Opens the space behind the pivot for a third runner.", falsify: "The first pass goes beyond the stepping player and no one covers it." },
];

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) { setSeen(true); return; }
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

export function Landing({ bays }: { bays: BenchBay[] }) {
  const [selected, setSelected] = useState<WindowKey>("A");
  const [bay, setBay] = useState(0);
  const [choice, setChoice] = useState("hold");
  const [saved, setSaved] = useState("");
  const [tableRef, tableSeen] = useInView<HTMLElement>();
  const [benchRef, benchSeen] = useInView<HTMLElement>();
  const w = PILOT_WINDOWS[selected];
  const end = w.events.at(-1)!;

  async function save() {
    const chosen = OPTIONS.find((o) => o.id === choice)!;
    const rejected = OPTIONS.find((o) => o.id !== choice)!;
    setSaved("Saving...");
    const where = await saveDecision({
      question: "Where did our press break?",
      cue: "Tag the first presser, the covering player and the spare opponent",
      chosen: chosen.title,
      rejected: rejected.title,
      falsifier: chosen.falsify,
      evidence: `${PILOT_WINDOWS.A.clipId} @ 35:22, ${PILOT_WINDOWS.B.clipId} @ 49:19`,
    });
    setSaved(where === "server" ? "Saved to your notebook." : "Saved in this browser only.");
  }

  return (
    <div className="tl no-reveal">
      <section className="tl-hero" aria-labelledby="tl-title">
        <div className="tl-copy">
          <p className="tl-eyebrow">TACTICA · Pilot replay: Metrica Sample Game 2</p>
          <h1 id="tl-title">Where did our press break?</h1>
          <p className="tl-sub">Compare two match moments, hear what each specialist sees, and take one cue into training.</p>
          <div className="tl-cta">
            <Link href="/demo" className="tl-primary">Explore the pilot match</Link>
            <Link href="/agents" className="tl-secondary">Open the backroom</Link>
          </div>
          <p className="tl-minor"><Link href="/matches/new">Bring a match</Link> · Files are checked and registered. Video analysis is not yet automated.</p>
        </div>
        <MatchStage selected={selected} onSelect={setSelected} />
      </section>

      <section ref={tableRef} className={`tl-chapter ${tableSeen ? "is-in" : ""}`} aria-labelledby="tl-evidence">
        <h2 id="tl-evidence">Open the moment behind the answer</h2>
        <p>Two recorded sequences. They do not establish which defender was at fault, or that a high press is generally better.</p>
        <div className="tl-table">
          <div className="tl-layer tl-base"><PitchSvg window={w} /></div>
          <div className="tl-layer tl-card" key={selected}>
            <h3>{selected}: {w.title} <code>{w.clipId}</code></h3>
            <p className="tl-note">Event record only. No playable media is attached to this clip.</p>
            <ol>
              {w.events.map((e) => (
                <li key={e.id}><span>{mediaClock(e.videoMs)}</span> {describe(e)} <code>{e.id}</code></li>
              ))}
            </ol>
            <button type="button" onClick={() => setSelected(selected === "A" ? "B" : "A")}>Show window {selected === "A" ? "B" : "A"}</button>
            <Link href="/agents/performance_analyst">Film Room</Link>
            <Link href="/agents/data_analyst">Numbers Desk</Link>
          </div>
        </div>
      </section>

      <section ref={benchRef} className={`tl-chapter ${benchSeen ? "is-in" : ""}`} aria-labelledby="tl-bench">
        <h2 id="tl-bench">The backroom: 19 specialist rooms</h2>
        <p>Same evidence, different jobs. A room you can see is not permission to run it.</p>
        <div className="tl-bays">
          {bays.map((b, i) => (
            <div key={b.label} className={`tl-bay ${bay === i ? "is-front" : ""}`} style={{ transitionDelay: `${i * 60}ms` }}>
              <h3><button type="button" aria-pressed={bay === i} onClick={() => setBay(i)}>{b.label} <small>{b.rooms.length}</small></button></h3>
              <ul>
                {b.rooms.map((r) => (
                  <li key={r.id}>
                    <Link href={`/agents/${r.id}`}>{r.name}{r.locked && <small>Locked: needs clinician approval</small>}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="tl-chapter is-in" aria-labelledby="tl-decide">
        <h2 id="tl-decide">Leave with one decision to test</h2>
        <p>Coaching options, not findings. Keep the one you reject so the next match can change your mind. Last viewed: {mediaClock(end.videoMs)}.</p>
        <fieldset className="tl-options">
          <legend>What do we try when the first press is beaten?</legend>
          {OPTIONS.map((o) => (
            <label key={o.id} className={choice === o.id ? "is-chosen" : ""}>
              <input type="radio" name="option" checked={choice === o.id} onChange={() => { setChoice(o.id); setSaved(""); }} />
              <strong>{o.title}</strong>
              <span>{o.gain}</span>
              <span>Concedes: {o.concede}</span>
              <span>Wrong if: {o.falsify}</span>
            </label>
          ))}
        </fieldset>
        <div className="tl-drill">
          <h3>Practice card · review owner: assistant manager</h3>
          <p>6v4 in a 40 x 35 m area. The four press on a coach&apos;s pass. The six score by finding the spare player beyond the first line within five passes. Coaching point: cover moves as the first presser jumps. Progression: add a target goal for a five-second counter.</p>
        </div>
        <div className="tl-actions">
          <button type="button" className="tl-primary" onClick={save}>Save choice and rejected option</button>
          <button type="button" onClick={() => openAsk("Turn my press cue into a training practice and say what would change the decision.")}>Ask TACTICA</button>
          <Link href="/agents/first_team_coach_defence">Defending Coach</Link>
          <Link href="/notebook">Notebook</Link>
        </div>
        <p role="status">{saved}</p>
      </section>
    </div>
  );
}
