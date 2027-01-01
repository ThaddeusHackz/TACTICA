import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { decisions } from "@/db/schema";
import { ownerKey } from "@/lib/owner";
import { rateLimited } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const unavailable = () => NextResponse.json({ ok: false, error: "No notebook database configured." }, { status: 503 });
const bad = (error: string) => NextResponse.json({ ok: false, error }, { status: 400 });

export async function GET() {
  const db = getDb();
  if (!db) return unavailable();
  try {
    const owner = await ownerKey(false);
    const rows = owner ? await db.select().from(decisions).where(eq(decisions.owner, owner)).orderBy(desc(decisions.createdAt)).limit(100) : [];
    return NextResponse.json({ ok: true, items: rows.map(({ owner: _owner, ...row }) => row) });
  } catch {
    return unavailable();
  }
}

export async function POST(req: Request) {
  const limited = rateLimited(req, "notebook", 30);
  if (limited) return limited;
  const db = getDb();
  if (!db) return unavailable();
  const b = await req.json().catch(() => null);
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const entry = {
    question: text(b?.question, 300), cue: text(b?.cue, 500), chosen: text(b?.chosen, 200),
    rejected: text(b?.rejected, 200), falsifier: text(b?.falsifier, 500), evidence: text(b?.evidence, 500),
  };
  if (!entry.question || !entry.cue || !entry.chosen || !entry.rejected) return bad("A question, cue, choice and rejected option are required.");
  try {
    const owner = (await ownerKey(true))!;
    await db.insert(decisions).values({ owner, ...entry });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return unavailable();
  }
}

export async function PATCH(req: Request) {
  const limited = rateLimited(req, "notebook", 60);
  if (limited) return limited;
  const db = getDb();
  if (!db) return unavailable();
  const b = await req.json().catch(() => null);
  const field = (["confirmations", "reversals", "missing"] as const).find((f) => f === b?.field);
  if (!Number.isInteger(b?.id) || !field) return bad("Unknown update.");
  const owner = await ownerKey(false);
  if (!owner) return bad("Nothing to update.");
  try {
    const rows = await db.update(decisions).set({ [field]: sql`${decisions[field]} + 1` })
      .where(and(eq(decisions.id, b.id), eq(decisions.owner, owner))).returning({ id: decisions.id });
    return rows.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  } catch {
    return unavailable();
  }
}
