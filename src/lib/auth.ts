
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_NAME = "notes_session";
const SESSION_DURATION = 24 * 60 * 60;

function sign(value: string) {
  const secret = process.env.NOTES_SESSION_SECRET;
  if (!secret) throw new Error("Missing session secret");

  return createHmac("sha256", secret)
    .update(value)
    .digest("hex");
}

export function createSession() {
  const expires = String(
    Math.floor(Date.now() / 1000) + SESSION_DURATION
  );
  return `${expires}.${sign(expires)}`;
}

export async function isLoggedIn() {
  const cookieStore = await cookies();
  const session = cookieStore.get(SESSION_NAME)?.value;
  if (!session) return false;

  const [expires, signature, extra] = session.split(".");
  if (!expires || !signature || extra) return false;

  const expiry = Number(expires);
  if (!Number.isSafeInteger(expiry)) return false;
  if (expiry <= Math.floor(Date.now() / 1000)) return false;

  const expected = Buffer.from(sign(expires), "hex");
  const actual = Buffer.from(signature, "hex");

  return (
    expected.length === actual.length &&
    timingSafeEqual(expected, actual)
  );
}
