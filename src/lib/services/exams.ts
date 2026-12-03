import "server-only";
import { z } from "zod";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { ApiError } from "@/lib/api";

export const examBody = z.object({
  courseId: z.string(),
  name: z.string().trim().min(2).max(100),
  examDate: z.number().int(),
  topicIds: z.array(z.string()).max(50).default([]),
  difficulty: z.enum(["easier", "balanced", "harder"]).default("balanced"),
  goals: z.string().max(500).default(""),
});

export function checkTopics(courseId: string, topicIds: string[]) {
  if (!topicIds.length) return;
  const rows = db.select().from(schema.topics).where(inArray(schema.topics.id, topicIds)).all();
  if (rows.length !== topicIds.length || rows.some((t) => t.courseId !== courseId)) {
    throw new ApiError(400, "Topics must belong to the exam's course");
  }
}
