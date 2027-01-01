import { NextResponse } from "next/server";
import { rateLimited } from "@/lib/rate-limit";
import { runTacticaLLM, type ChatMessage } from "@/lib/llm";

export async function POST(req: Request) {
  const limited = rateLimited(req, "analyze", 6);
  if (limited) return limited;
  try {
    const body = (await req.json()) as {
      title?: string;
      focus?: string;
      question?: string;
      recordText?: string;
      fileNames?: string[];
      screenshotDataUrl?: string;
      rightsAttested?: boolean;
    };

    if (!body.rightsAttested) {
      return NextResponse.json(
        { ok: false, error: "Mandatory rights attestation is required before analyzing club footage or records." },
        { status: 400 }
      );
    }

    const question = String(
      body.question || "Identify key player strengths, exploitable weaknesses, tactical breakdown, how to defeat the opponent, and 3 concrete training drills."
    ).trim();
    const recordText = String(body.recordText || "").slice(0, 14000);
    const hasImage = Boolean(body.screenshotDataUrl && body.screenshotDataUrl.startsWith("data:image/"));

    const systemPrompt = `You are TACTICA Match Intelligence Engine (Performance Analyst + Head Coach + Chief Scout + Set Piece Coach combined).
You dissect uploaded club match records (CSV/JSON events, match reports, notes, video metadata) and tactical screenshots with surgical precision.
Deliver a structured, high-craft coaching dossier with these exact sections:
1. Executive Tactical Diagnosis
2. Player Strengths & Exploitable Weaknesses (micro-details: body shape, weak-foot press traps, recovery speed, decision tempo)
3. How to Defeat This Opponent (exact pressing triggers, buildup lanes, rest-defense fixes, set-piece edges)
4. 60-Minute Training Pitch Prescription (3 specific drills with dimensions, constraints, and coaching cues)
5. Data Gaps & Verification Notes (be 100% honest about what cannot be measured from static uploads alone)
Never fabricate statistics not present in the uploaded data. Never generate betting odds. Never use em-dashes.`;

    const textBlock = [
      `Match / Dataset: ${body.title || "Club Upload"}`,
      `Analysis Focus: ${body.focus || "Full Tactical & Player Audit"}`,
      `Attached Files: ${(body.fileNames || []).join(", ") || "Inline notes / screenshot"}`,
      `Coach Question: ${question}`,
      recordText ? `\n--- UPLOADED CLUB RECORDS / DATA ---\n${recordText}` : "\n(No text/CSV data provided; rely strictly on image & question and flag any missing telemetry.)",
    ].join("\n");

    const userContent: ChatMessage["content"] = hasImage
      ? [
          { type: "text", text: textBlock },
          { type: "image_url", image_url: { url: body.screenshotDataUrl! } },
        ]
      : textBlock;

    const out = await runTacticaLLM({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      needsVision: hasImage,
      maxTokens: 1500,
    });

    if (!out.ok) {
      return NextResponse.json({ ok: false, error: out.error || "Analysis failed." }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      provider: out.provider,
      model: out.model,
      usedVision: hasImage,
      report: out.text,
      provenance: "AI-generated from rights-attested club upload · human coach sign-off required",
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Analysis error" },
      { status: 500 }
    );
  }
}
