"use client";

import { useState } from "react";
import Link from "next/link";
import { IntakePanel } from "@/components/IntakePanel";
import { CheckCircle2, FileText, Film, Image as ImageIcon, ShieldAlert, Sparkles, Upload } from "lucide-react";

const RIGHTS_TYPES = [
  { id: "club_camera", label: "Club Fixed Camera (Veo / Pixellot / Spiideo)" },
  { id: "user_owned", label: "Coach / Analyst Owned Footage & Records" },
  { id: "licensed_feed", label: "Licensed Match / Data Provider Feed" },
  { id: "open_dataset", label: "Open Research Dataset (Metrica / StatsBomb Open)" },
];

const QUICK_QUESTIONS = [
  "Spot every player's strengths & exploitable weaknesses from these records",
  "How do we defeat this opponent? Give pressing triggers, buildup lanes & set-piece edges",
  "Audit our rest-defense and goalkeeper shot-stopping blind spots",
  "Create a 60-minute pitch training session with 3 drills to fix our biggest tactical leak",
];

export default function NewMatchUploadStudio() {
  const [title, setTitle] = useState("Club Matchday Analysis");
  const [rightsType, setRightsType] = useState("club_camera");
  const [attested, setAttested] = useState(false);
  const [focus, setFocus] = useState("Player Strengths, Weaknesses & Opponent Counter Plan");
  const [question, setQuestion] = useState(QUICK_QUESTIONS[0]);
  const [recordText, setRecordText] = useState("");
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>("");
  const [videoFileName, setVideoFileName] = useState<string>("");
  const [presignInfo, setPresignInfo] = useState<Record<string, unknown> | null>(null);
  const [analysis, setAnalysis] = useState<{ report: string; provider: string; model: string; usedVision: boolean; provenance: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function onRecordsSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setFileNames((prev) => [...new Set([...prev, ...files.map((f) => f.name)])]);
    for (const file of files) {
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => setScreenshotDataUrl(String(reader.result || ""));
        reader.readAsDataURL(file);
      } else if (file.type.startsWith("video/")) {
        setVideoFileName(`${file.name} (${(file.size / (1024 * 1024)).toFixed(1)} MB)`);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || "").slice(0, 8000);
          setRecordText((prev) => `${prev ? prev + "\n\n" : ""}=== ${file.name} ===\n${text}`);
        };
        reader.readAsText(file);
      }
    }
  }

  async function requestPresign() {
    if (!attested) { setError("Confirm rights attestation first."); return; }
    setError("");
    const res = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: videoFileName || "match_clip.mp4",
        content_type: "video/mp4",
        rights_source_type: rightsType,
        attested_by: "Club Staff",
        rights_confirmed: true,
      }),
    });
    const data = await res.json();
    setPresignInfo(data);
  }

  async function runAIAnalysis(e: React.FormEvent) {
    e.preventDefault();
    if (!attested) {
      setError("You must confirm rights attestation before TACTICA analyzes uploaded club footage or records.");
      return;
    }
    setBusy(true);
    setError("");
    setAnalysis(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          focus,
          question,
          recordText,
          fileNames: videoFileName ? [...fileNames, videoFileName] : fileNames,
          screenshotDataUrl: screenshotDataUrl || undefined,
          rightsAttested: attested,
        }),
      });
      const data = await res.json();
      if (!data.ok) setError(data.error || "Analysis failed.");
      else setAnalysis(data);
    } catch {
      setError("Could not reach /api/analyze.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-gold">
          Intake preview: video is registered, not analysed
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-white">
          Bring Match Records and Tactical Screenshots
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Feed TACTICA your own club videos, CSV/JSON event exports, scouting reports, or freeze-frame tactical screenshots. Ask how to expose opponent weaknesses, fix player habits, or build tomorrow&apos;s training session.
        </p>
      </div>

      <IntakePanel />

      <form onSubmit={runAIAnalysis} className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* Mandatory Rights Attestation */}
          <div className="tactica-glass rounded-2xl border border-gold/40 p-5">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-gold">
              <ShieldAlert className="h-4 w-4 text-crimson" />
              Step 1: Mandatory Rights Attestation
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[11px] text-muted">Match / Dataset Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-white outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] text-muted">Footage / Data Source Rights</label>
                <select
                  value={rightsType}
                  onChange={(e) => setRightsType(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-white outline-none focus:border-gold"
                >
                  {RIGHTS_TYPES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </div>
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-ink">
              <input
                type="checkbox"
                checked={attested}
                onChange={(e) => setAttested(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-gold"
              />
              <span>
                I attest that my club or organization holds lawful rights to analyze this footage, record, or screenshot (zero unlicensed broadcast scraping; U16 minor privacy respected).
              </span>
            </label>
          </div>

          {/* Multimodal Upload Dropzone */}
          <div className="tactica-glass rounded-2xl border border-border p-5">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Step 2: Attach Video, CSV/JSON/TXT Records, or Tactical Screenshot
            </div>
            <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-canvas/70 p-6 text-center transition-colors hover:border-gold">
              <Upload className="h-7 w-7 text-gold" />
              <span className="mt-2 text-sm font-semibold text-white">Drop files or click to browse</span>
              <span className="mt-1 text-xs text-muted">Supports MP4/MOV clips · CSV / JSON / TXT / MD match logs · PNG / JPG tactical screenshots</span>
              <input type="file" multiple accept="video/*,image/*,.csv,.json,.txt,.md" onChange={onRecordsSelected} className="hidden" />
            </label>

            {(videoFileName || fileNames.length > 0 || screenshotDataUrl) && (
              <div className="mt-3 space-y-2">
                {videoFileName && (
                  <div className="flex items-center justify-between rounded-lg border border-emeraldAccent/40 bg-pitch/20 px-3 py-2 font-mono text-xs text-emeraldAccent">
                    <span className="inline-flex items-center gap-2"><Film className="h-4 w-4" /> {videoFileName}</span>
                    <button type="button" onClick={requestPresign} className="rounded bg-gold px-2.5 py-1 text-[11px] font-bold text-canvas">
                      Issue R2 Presign URL
                    </button>
                  </div>
                )}
                {screenshotDataUrl && (
                  <div className="rounded-xl border border-gold/40 bg-canvas p-2">
                    <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] text-gold">
                      <ImageIcon className="h-3.5 w-3.5" /> Tactical frame ready for multimodal vision inspection
                    </div>
                    <img src={screenshotDataUrl} alt="Uploaded tactical frame" className="max-h-56 w-full rounded-lg object-contain" />
                  </div>
                )}
                {fileNames.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {fileNames.map((n) => (
                      <span key={n} className="inline-flex items-center gap-1 rounded border border-border bg-canvas px-2 py-1 font-mono text-[11px] text-ink">
                        <FileText className="h-3 w-3 text-gold" /> {n}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <label className="mt-4 block font-mono text-[11px] text-muted">
              Club Match Records / Event Log / Scouting Notes (auto-filled from uploaded files or paste directly)
            </label>
            <textarea
              rows={5}
              value={recordText}
              onChange={(e) => setRecordText(e.target.value)}
              placeholder="Paste match events, CSV rows, player stats, formation notes, or minute-by-minute observations..."
              className="mt-1 w-full rounded-xl border border-border bg-canvas p-3 font-mono text-xs text-ink outline-none focus:border-gold"
            />
          </div>
        </div>

        {/* Step 3: Tactical Question & Launch */}
        <div className="space-y-5 lg:col-span-5">
          <div className="tactica-glass rounded-2xl border border-border p-5">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-emeraldAccent">
              Step 3: Direct TACTICA&apos;s Analysis
            </div>
            <label className="mt-3 block font-mono text-[11px] text-muted">Focus Area</label>
            <input
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-white outline-none focus:border-gold"
            />
            <label className="mt-3 block font-mono text-[11px] text-muted">Coach Question</label>
            <textarea
              rows={4}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-canvas p-3 text-xs text-white outline-none focus:border-gold"
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuestion(q)}
                  className="rounded-full border border-border bg-canvas px-2.5 py-1 text-left text-[11px] text-muted hover:border-gold hover:text-white"
                >
                  {q.slice(0, 48)}...
                </button>
              ))}
            </div>

            {error && <div className="mt-3 rounded-lg border border-crimson/50 bg-crimson/15 px-3 py-2 text-xs text-crimson">{error}</div>}

            <button
              type="submit"
              disabled={busy}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-crimson px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-gold hover:text-canvas disabled:opacity-45"
            >
              <Sparkles className="h-4 w-4" />
              {busy ? "Dissecting Footage & Records..." : "Run TACTICA Tactical & Player Dissection"}
            </button>

            {presignInfo && (
              <pre className="mt-3 max-h-36 overflow-auto rounded-lg border border-border bg-canvas p-2.5 font-mono text-[10.5px] text-emeraldAccent">
                {JSON.stringify(presignInfo, null, 2)}
              </pre>
            )}
          </div>

          <div className="tactica-glass rounded-2xl border border-border p-4 text-xs text-muted">
            <div className="font-mono text-[11px] font-semibold uppercase text-white">Continue With a Dedicated Agent</div>
            <p className="mt-1">Want deeper position-specific follow-up? Jump straight into any of the 19 specialist rooms:</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/agents/head_coach" className="rounded-md border border-crimson/40 bg-crimson/10 px-2.5 py-1 font-mono text-[11px] text-white hover:border-crimson">Head Coach</Link>
              <Link href="/agents/first_team_coach_attack" className="rounded-md border border-gold/40 bg-gold/10 px-2.5 py-1 font-mono text-[11px] text-gold hover:border-gold">Attacking Coach</Link>
              <Link href="/agents/chief_scout" className="rounded-md border border-emeraldAccent/40 bg-pitch/20 px-2.5 py-1 font-mono text-[11px] text-emeraldAccent hover:border-emeraldAccent">Chief Scout</Link>
              <Link href="/agents/set_piece_coach" className="rounded-md border border-border bg-canvas px-2.5 py-1 font-mono text-[11px] text-ink hover:border-gold">Set Piece Coach</Link>
            </div>
          </div>
        </div>
      </form>

      {analysis && (
        <section className="tactica-glass mt-8 rounded-2xl border border-emeraldAccent/50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2 text-emeraldAccent">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="font-serif text-xl font-semibold text-white">TACTICA Tactical Intelligence Dossier</h2>
            </div>
            <span className="font-mono text-[11px] text-gold">
              {analysis.provider} · {analysis.model} {analysis.usedVision ? "· Vision Active" : ""}
            </span>
          </div>
          <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-ink">{analysis.report}</div>
          <div className="mt-4 border-t border-border pt-3 font-mono text-[11px] text-muted">{analysis.provenance}</div>
        </section>
      )}
    </div>
  );
}
