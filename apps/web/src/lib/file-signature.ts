export type FileKind = "video" | "image" | "pdf" | "records";

/** Identify a file from its first bytes. The extension alone is never trusted. */
export function identify(name: string, head: Uint8Array): { kind: FileKind; label: string } | { error: string } {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  const ascii = (from: number, to: number) => String.fromCharCode(...head.subarray(from, to));
  const match = (kind: FileKind, label: string, exts: string[]) =>
    exts.includes(ext) ? { kind, label } : { error: `The contents are ${label} but the name ends in .${ext}.` };
  if (ascii(4, 8) === "ftyp") return match("video", "MP4/MOV video", ["mp4", "mov", "m4v"]);
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return match("video", "WebM video", ["webm"]);
  if (head[0] === 0x89 && ascii(1, 4) === "PNG") return match("image", "a PNG image", ["png"]);
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return match("image", "a JPEG image", ["jpg", "jpeg"]);
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return match("image", "a WebP image", ["webp"]);
  if (ascii(0, 5) === "%PDF-") return match("pdf", "a PDF", ["pdf"]);
  if (["csv", "json", "txt", "md"].includes(ext)) {
    const text = new TextDecoder("utf-8", { fatal: false }).decode(head);
    if (!head.length || /[\u0000-\u0008\u000e-\u001f]/.test(text)) return { error: "This is empty or binary, not a text record." };
    return { kind: "records", label: `${ext.toUpperCase()} records` };
  }
  return { error: "Unsupported or corrupt file. Use MP4, MOV, WebM, PNG, JPEG, WebP, PDF, CSV, JSON, TXT or MD." };
}
