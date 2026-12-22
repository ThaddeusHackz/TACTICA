import { NextRequest, NextResponse } from "next/server";

const VALID_SOURCES = new Set([
  "club_camera",
  "user_owned",
  "licensed_feed",
  "open_dataset",
  "host_club_loan_share",
  "youtube_demo",
]);

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json(
      { type: "https://tactica.ttechnologies.dev/errors/invalid_body", title: "INVALID_BODY", status: 400, detail: "Expected JSON payload." },
      { status: 400 }
    );
  }
  const { match_title, filename, source_type, attested, licence_ref, org_id } = body as Record<string, unknown>;
  if (!match_title || !filename) {
    return NextResponse.json(
      { type: "https://tactica.ttechnologies.dev/errors/validation", title: "VALIDATION_ERROR", status: 400, detail: "match_title and filename are required." },
      { status: 400 }
    );
  }
  if (!source_type || typeof source_type !== "string" || !VALID_SOURCES.has(source_type)) {
    return NextResponse.json(
      { type: "https://tactica.ttechnologies.dev/errors/invalid_rights_source", title: "INVALID_RIGHTS_SOURCE", status: 400, detail: "Unsupported media rights source_type." },
      { status: 400 }
    );
  }
  if (attested !== true) {
    return NextResponse.json(
      {
        type: "https://tactica.ttechnologies.dev/errors/missing_rights_attestation",
        title: "MISSING_RIGHTS_ATTESTATION",
        status: 400,
        detail: "Upload rejected: explicit signed rights_attestation is mandatory before issuing presigned storage URLs.",
      },
      { status: 400 }
    );
  }

  const tenant = typeof org_id === "string" && org_id.trim() ? org_id.trim() : "org_pilot_tactica_demo";
  const isYoutubeDemo = source_type === "youtube_demo";
  const attestationId = `att_${Date.now().toString(36)}`;
  const storageKey = `${tenant}/uploads/${String(filename).replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  return NextResponse.json({
    attestation_id: attestationId,
    org_id: tenant,
    bucket: "tactica-media",
    region: "eu",
    storage_key: storageKey,
    rights_verdict: {
      valid: true,
      source_type,
      licence_ref: licence_ref || null,
      confidence_cap: isYoutubeDemo ? 0.62 : 1.0,
      optical_tracking_allowed: !isYoutubeDemo,
      watermarked_hls_ttl_sec: 900,
    },
    pipeline_target: process.env.API_BASE_URL ? `${process.env.API_BASE_URL}/v1/uploads/presign` : "local-attestation-recorded",
  });
}
