import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { submitPracticeExam, applySelfGrades } from "@/lib/services/practice";

export const maxDuration = 300;

const body = z.object({
  responses: z
    .record(z.string(), z.object({ selected: z.number().int().optional(), boolean: z.boolean().optional(), text: z.string().max(4000).optional() }))
    .optional(),
  selfGrades: z.record(z.string(), z.number().min(0).max(1)).optional(),
  tzOffset: z.number().int().min(-900).max(900).default(0),
});
type Ctx = { params: Promise<{ id: string }> };

/** First call grades the exam; a follow-up call with selfGrades scores free-response items offline. */
export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const input = await parseBody(req, body);
  if (input.selfGrades) return applySelfGrades(user.id, id, input.selfGrades, input.tzOffset);
  return submitPracticeExam(user.id, id, input.responses ?? {}, input.tzOffset);
});
