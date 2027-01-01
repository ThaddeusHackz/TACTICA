import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { intakeAssets } from "@/db/schema";
import { identify } from "@/lib/file-signature";
import { ownerKey } from "@/lib/owner";
import { rateLimited } from "@/lib/rate-limit";

const RIGHTS = new Set(["club_camera", "user_owned", "licensed_feed", "open_dataset"]);
const MAX_BYTES = 200 * 1024 * 1024;

export async function POST(req: Request) {
  const limited = rateLimited(req, "intake", 20);
  if (limited) return limited;
  const form = await req.formData().catch(() => null);
  const head = form?.get("head");
  const name = String(form?.get("name") ?? "").slice(0, 200);
  const sha256 = String(form?.get("sha256") ?? "");
  const size = Number(form?.get("size"));
  const rights = String(form?.get("rights") ?? "");
  const purpose = String(form?.get("purpose") ?? "").slice(0, 300);
  const fail = (error: string) => NextResponse.json({ ok: false, error }, { status: 400 });

  if (form?.get("attested") !== "true" || !RIGHTS.has(rights)) return fail("Confirm you hold the rights to this file first.");
  if (!(head instanceof Blob) || head.size > 65536 || !name || !/^[0-9a-f]{64}$/.test(sha256)) return fail("Incomplete file details.");
  if (!Number.isInteger(size) || size <= 0 || size > MAX_BYTES) return fail("Files must be between 1 byte and 200 MB.");
  const found = identify(name, new Uint8Array(await head.arrayBuffer()));
  if ("error" in found) return fail(found.error);

  const result = { ok: true, kind: found.kind, label: found.label, sha256, analysis: "not_started" as const };
  const db = getDb();
  if (!db) return NextResponse.json({ ...result, stored: false, duplicate: false });
  try {
    const owner = (await ownerKey(true))!;
    const inserted = await db.insert(intakeAssets)
      .values({ owner, sha256, fileName: name, kind: found.kind, sizeBytes: size, rightsType: rights, purpose })
      .onConflictDoNothing().returning({ id: intakeAssets.id });
    const existing = inserted.length ? null : await db.select({ name: intakeAssets.fileName }).from(intakeAssets)
      .where(and(eq(intakeAssets.owner, owner), eq(intakeAssets.sha256, sha256))).limit(1);
    return NextResponse.json({ ...result, stored: true, duplicate: !inserted.length, firstName: existing?.[0]?.name });
  } catch {
    return NextResponse.json({ ...result, stored: false, duplicate: false });
  }
}
