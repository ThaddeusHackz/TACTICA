import { cookies } from "next/headers";

const NAME = "tactica_owner";
const UUID = /^[0-9a-f-]{36}$/;

/** Anonymous per-browser key so one visitor can never read another's rows. Not a user account. */
export async function ownerKey(create: boolean): Promise<string | null> {
  const jar = await cookies();
  const existing = jar.get(NAME)?.value;
  if (existing && UUID.test(existing)) return existing;
  if (!create) return null;
  const id = crypto.randomUUID();
  jar.set(NAME, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return id;
}
