import { z } from "zod";
import { route, parseQuery, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { buildStudyPlan } from "@/lib/services/progress";

const query = z.object({ examId: z.string(), tz: z.coerce.number().int().min(-900).max(900).default(0) });

export const GET = route(async (req) => {
  const user = await requireApiUser();
  const { examId, tz } = parseQuery(req, query);
  const plan = buildStudyPlan(user.id, examId, tz);
  if (!plan) throw new ApiError(404, "Exam not found");
  return plan;
});
