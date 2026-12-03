import { z } from "zod";
import { route, parseBody, rateLimit } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadAccessibleCourse } from "@/lib/services/access";
import { buildPracticeExam } from "@/lib/services/practice";

export const maxDuration = 300;

const body = z.object({
  examId: z.string().nullable().optional(),
  courseId: z.string(),
  topicIds: z.array(z.string()).max(50).optional(),
  questionCount: z.number().int().min(4).max(40).default(12),
  timeLimitMin: z.number().int().min(5).max(240).optional(),
  engine: z.enum(["auto", "offline", "claude"]).default("auto"),
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  rateLimit(`practice:${user.id}`, 15, 60 * 60_000);
  const input = await parseBody(req, body);
  loadAccessibleCourse(input.courseId, user.id);
  const id = await buildPracticeExam(user.id, input);
  return { practiceId: id };
});
