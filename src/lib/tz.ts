import "server-only";
import { cookies } from "next/headers";

/** The viewer's timezone offset (Date.getTimezoneOffset() minutes), stored in a cookie by the client shell. */
export async function getTzOffset(): Promise<number> {
  const v = Number((await cookies()).get("tz")?.value);
  return Number.isFinite(v) && Math.abs(v) <= 900 ? Math.round(v) : 0;
}
