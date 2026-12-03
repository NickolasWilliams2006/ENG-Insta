import { z } from "zod";
import { route, parseQuery } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { searchAll } from "@/lib/services/search";

const query = z.object({ q: z.string().max(200).default(""), limit: z.coerce.number().int().min(1).max(60).default(24) });

export const GET = route(async (req) => {
  const user = await requireApiUser();
  const { q, limit } = parseQuery(req, query);
  return searchAll(user.id, q, limit);
});
