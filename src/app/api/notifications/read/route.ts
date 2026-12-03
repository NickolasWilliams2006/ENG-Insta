import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";

const body = z.object({ ids: z.array(z.string()).max(200).optional() });

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const { ids } = await parseBody(req, body);
  const where = ids?.length
    ? and(eq(schema.notifications.userId, user.id), inArray(schema.notifications.id, ids))
    : eq(schema.notifications.userId, user.id);
  db.update(schema.notifications).set({ read: true }).where(where).run();
  return { ok: true };
});
