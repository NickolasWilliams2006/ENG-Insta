import { z } from "zod";
import { route, parseBody, ApiError, rateLimit } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { regenerateDraft } from "@/lib/services/generation";
import { loadOwnPost } from "@/lib/services/access";
import { loadPostViews } from "@/lib/posts/view";

export const maxDuration = 120;
const body = z.object({ instruction: z.string().max(300).optional() });
type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  rateLimit(`regenerate:${user.id}`, 40, 60 * 60_000);
  const { id } = await params;
  loadOwnPost(id, user.id);
  const { instruction } = await parseBody(req, body);
  const res = await regenerateDraft(user.id, id, instruction);
  if (!res.ok) throw new ApiError(422, res.message ?? "Couldn't regenerate");
  return { post: loadPostViews([id], user.id)[0] };
});
