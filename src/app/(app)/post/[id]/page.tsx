import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { loadViewablePost } from "@/lib/services/access";
import { loadPostViews } from "@/lib/posts/view";
import { SinglePost } from "@/components/post/SinglePost";

export default async function PostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string; challenge?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  let post;
  try {
    post = loadViewablePost(id, user.id);
  } catch {
    notFound();
  }
  const view = loadPostViews([post], user.id)[0];
  const topics = db.select({ id: schema.topics.id, name: schema.topics.name }).from(schema.topics).where(eq(schema.topics.courseId, post.courseId)).all();
  const challenge = sp.challenge
    ? db.select().from(schema.challenges).where(eq(schema.challenges.id, sp.challenge)).get()
    : undefined;
  const challenger = challenge ? db.select().from(schema.users).where(eq(schema.users.id, challenge.fromUserId)).get() : undefined;
  return (
    <div className="mx-auto max-w-[520px] py-0 sm:py-8">
      <SinglePost
        post={view}
        topics={topics}
        startEditing={sp.edit === "1" && view.viewer.isOwner}
        challenge={
          challenge && challenge.toUserId === user.id && challenge.postId === post.id
            ? { id: challenge.id, from: challenger?.username ?? "a friend", message: challenge.message, status: challenge.status }
            : undefined
        }
      />
    </div>
  );
}
