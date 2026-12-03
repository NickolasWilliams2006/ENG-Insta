import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { getFeedPage } from "@/lib/recommender";
import { POST_TYPES } from "@/lib/posts/schema";

const body = z.object({
  exclude: z.array(z.string()).max(2000).default([]),
  limit: z.number().int().min(1).max(20).default(8),
  filters: z
    .object({
      courseId: z.string().optional(),
      topicId: z.string().optional(),
      difficulty: z.enum(["easy", "medium", "hard"]).optional(),
      types: z.array(z.enum(POST_TYPES)).optional(),
      mode: z.enum(["mix", "review", "questions", "learn"]).optional(),
    })
    .default({}),
  recentTopics: z.array(z.string()).max(10).default([]),
  recentTypes: z.array(z.string()).max(10).default([]),
  session: z.object({ startedAt: z.number(), acknowledged: z.array(z.string()).max(10) }).optional(),
  tzOffset: z.number().int().min(-900).max(900).default(0),
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, body);
  return getFeedPage({ userId: user.id, ...input });
});
