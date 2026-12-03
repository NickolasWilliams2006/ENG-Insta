"use client";

import { useState } from "react";
import { Swords } from "lucide-react";
import { PostCard } from "./PostCard";
import { PostEditor } from "./PostEditor";
import type { PostView } from "@/lib/posts/view-types";

export function SinglePost({
  post: initial,
  topics,
  startEditing,
  challenge,
}: {
  post: PostView;
  topics: { id: string; name: string }[];
  startEditing?: boolean;
  challenge?: { id: string; from: string; message: string; status: string };
}) {
  const [post, setPost] = useState(initial);
  const [editing, setEditing] = useState(!!startEditing);
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-4">
      {challenge && (
        <div className="mx-3 flex items-start gap-3 rounded-2xl bg-brand-soft p-4 sm:mx-0">
          <Swords className="mt-0.5 h-5 w-5 text-brand" />
          <div className="text-sm">
            <div className="font-bold">@{challenge.from} challenged you</div>
            {challenge.message && <div className="text-fg-muted">“{challenge.message}”</div>}
            {challenge.status === "answered" && <div className="mt-1 text-xs text-fg-muted">You already answered this challenge.</div>}
          </div>
        </div>
      )}
      {editing ? (
        <div className="card overflow-hidden">
          <div className="border-b border-line-soft px-4 py-3 font-bold">Edit post</div>
          <PostEditor
            post={post}
            topics={topics}
            onSaved={(p) => {
              setPost(p);
              setEditing(false);
              setVersion((v) => v + 1);
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <PostCard
          key={version}
          post={post}
          tracking={false}
          context={challenge && challenge.status === "pending" ? "challenge" : "feed"}
          challengeId={challenge?.status === "pending" ? challenge.id : undefined}
          footer={
            post.viewer.isOwner ? (
              <button onClick={() => setEditing(true)} className="text-xs font-semibold text-link">
                Edit post
              </button>
            ) : null
          }
        />
      )}
    </div>
  );
}
