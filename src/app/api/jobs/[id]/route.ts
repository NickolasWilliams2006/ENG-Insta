import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadPostViews } from "@/lib/posts/view";

type Ctx = { params: Promise<{ id: string }> };
const STALE_MS = 20 * 60_000;

/** Job status for polling; includes the generated drafts once the job reaches review. */
export const GET = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  let job = db.select().from(schema.generationJobs).where(eq(schema.generationJobs.id, id)).get();
  if (!job || job.ownerId !== user.id) throw new ApiError(404, "Job not found");
  // A job can be orphaned if the server restarted mid-run (after() is best-effort).
  if ((job.status === "running" || job.status === "queued") && Date.now() - job.createdAt > STALE_MS) {
    db.update(schema.generationJobs)
      .set({ status: "failed", error: "Generation was interrupted (server restarted). Start it again.", finishedAt: Date.now() })
      .where(eq(schema.generationJobs.id, id))
      .run();
    job = db.select().from(schema.generationJobs).where(eq(schema.generationJobs.id, id)).get()!;
  }
  const withPosts = new URL(req.url).searchParams.get("posts") === "1";
  let posts = undefined;
  if (withPosts && (job.status === "review" || job.status === "completed")) {
    const rows = db
      .select()
      .from(schema.posts)
      .where(and(eq(schema.posts.generationJobId, id), eq(schema.posts.authorId, user.id)))
      .orderBy(asc(schema.posts.createdAt))
      .all();
    posts = loadPostViews(rows, user.id);
  }
  return { job, posts };
});
