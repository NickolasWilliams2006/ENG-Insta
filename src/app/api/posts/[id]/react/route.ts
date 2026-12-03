import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadViewablePost } from "@/lib/services/access";
import { toggleLike, toggleSave } from "@/lib/services/posts";
import { notify } from "@/lib/services/gamify";

const body = z.object({ action: z.enum(["like", "save"]), on: z.boolean() });
type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const post = loadViewablePost(id, user.id);
  const { action, on } = await parseBody(req, body);
  if (action === "like") {
    const count = toggleLike(user.id, post.id, on);
    if (on) notify(post.authorId, "like", { actorId: user.id, postId: post.id });
    return { count };
  }
  return { count: toggleSave(user.id, post.id, on) };
});
