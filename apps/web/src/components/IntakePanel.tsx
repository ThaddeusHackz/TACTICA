"use client";

import { useState } from "react";

interface Row { name: string; status: "checking" | "ok" | "error"; detail: string }

/** Real file check: reads the bytes, fingerprints them and verifies the signature on the server. */
export function IntakePanel() {
  const [attested, setAttested] = useState(false);
  const [rights, setRights] = useState("club_camera");
  const [rows, setRows] = useState<Row[]>([]);

  async function check(files: File[]) {
    for (const file of files) {
      const set = (status: Row["status"], detail: string) =>
        setRows((r) => [{ name: file.name, status, detail }, ...r.filter((x) => x.name !== file.name)]);
      if (!file.size || file.size > 200 * 1024 * 1024) { set("error", "Files must be between 1 byte and 200 MB."); continue; }
      set("checking", "Reading the file...");
      try {
        const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
        const sha256 = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
        const body = new FormData();
        body.append("head", file.slice(0, 65536));
        Object.entries({ name: file.name, size: String(file.size), sha256, rights, attested: String(attested) }).forEach(([k, v]) => body.append(k, v));
        const data = await fetch("/api/intake", { method: "POST", body }).then((r) => r.json());
        if (!data.ok) { set("error", data.error); continue; }
        let preview = "";
        if (file.name.toLowerCase().endsWith(".csv")) {
          const lines = (await file.text()).split(/\r?\n/).filter(Boolean);
          const columns = (lines[0] ?? "").split(",");
          const uneven = lines.slice(1).filter((l) => !l.includes('"') && l.split(",").length !== columns.length).length;
          preview = ` Columns: ${columns.slice(0, 12).join(", ")}. ${lines.length - 1} rows, ${uneven} with a different column count.`;
        }
        const saved = data.duplicate ? `Already registered as ${data.firstName}; not counted twice.` : data.stored ? "Registered." : "Checked but not saved: no database configured.";
        set("ok", `${data.label}. SHA-256 ${sha256.slice(0, 12)}. ${saved} Not analysed.${preview}`);
      } catch {
        set("error", "Could not check this file. Try again.");
      }
    }
  }

  return (
    <section aria-labelledby="intake-title" className="no-reveal mx-auto mt-8 max-w-6xl rounded-2xl border border-border bg-white p-5">
      <h2 id="intake-title" className="font-serif text-2xl font-semibold text-ink">Check and register a source file</h2>
      <p className="mt-1 text-sm text-muted">The file&apos;s bytes are verified and fingerprinted. The media stays on your device. Registering is not analysis.</p>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <label className="flex min-h-11 items-center gap-2">
          Source
          <select value={rights} onChange={(e) => setRights(e.target.value)} className="rounded-md border border-border bg-white p-2">
            <option value="club_camera">Club camera</option>
            <option value="user_owned">My own footage or records</option>
            <option value="licensed_feed">Licensed feed</option>
            <option value="open_dataset">Open dataset</option>
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={attested} onChange={(e) => setAttested(e.target.checked)} /> I hold the rights to use this file</label>
      </div>
      <input
        type="file"
        multiple
        disabled={!attested}
        aria-label="Choose files to check"
        accept=".mp4,.mov,.webm,.png,.jpg,.jpeg,.webp,.pdf,.csv,.json,.txt,.md"
        onChange={(e) => { check(Array.from(e.target.files ?? [])); e.target.value = ""; }}
        className="mt-3 block w-full text-sm disabled:opacity-40"
      />
      <ul aria-live="polite" className="mt-3 space-y-2 text-sm">
        {rows.map((r) => (
          <li key={r.name} className={`rounded-lg border p-3 ${r.status === "error" ? "border-crimson" : "border-border"}`}>
            <strong className="break-all">{r.name}</strong>
            <span className="block text-muted">{r.status === "error" ? "Rejected: " : ""}{r.detail}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
