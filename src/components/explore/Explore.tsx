"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { api } from "@/lib/client/api";
import { Avatar, Verified } from "@/components/ui/Avatar";
import type { PostView, UserMini } from "@/lib/posts/view-types";
import { PostTile } from "./PostTile";
import { EnrollButton } from "./EnrollButton";

interface Results {
  query: string;
  posts: PostView[];
  users: (UserMini & { bio: string })[];
  courses: { id: string; name: string; code: string; emoji: string; color: string; subject: string; enrolled: boolean }[];
  topics: { id: string; name: string; courseId: string; courseName: string }[];
}

export function Explore({ initial }: { initial: { posts: PostView[]; courses: Results["courses"] } }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [res, setRes] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const query = q.trim();
    const sp = new URLSearchParams(params.toString());
    if (query) sp.set("q", query);
    else sp.delete("q");
    const next = sp.toString();
    if (next !== params.toString()) router.replace(next ? `/explore?${next}` : "/explore", { scroll: false });
    if (!query) {
      setRes(null);
      return;
    }
    const id = ++seq.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await api<Results>(`/api/search?q=${encodeURIComponent(query)}&limit=30`);
        if (id === seq.current) setRes(r);
      } finally {
        if (id === seq.current) setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const empty = res && !res.posts.length && !res.users.length && !res.courses.length && !res.topics.length;

  return (
    <div className="mx-auto max-w-[935px] pb-16 sm:px-4 sm:pt-6">
      <div className="sticky top-12 z-30 bg-bg px-3 py-2 md:top-0 sm:px-0">
        <label className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2">
          <Search className="h-4 w-4 text-fg-muted" />
          <input
            autoFocus={!!params.get("q")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search topics, posts, people, courses"
            className="flex-1 bg-transparent text-[15px] outline-none"
            aria-label="Search"
          />
          {loading ? <Loader2 className="h-4 w-4 animate-spin text-fg-muted" /> : q && (
            <button onClick={() => setQ("")} aria-label="Clear search">
              <X className="h-4 w-4 text-fg-muted" />
            </button>
          )}
        </label>
      </div>

      {!res ? (
        <>
          <section className="px-3 pt-3 sm:px-0">
            <h2 className="mb-2 text-sm font-semibold">Courses</h2>
            <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-2 sm:mx-0 sm:px-0">
              {initial.courses.map((c) => (
                <div key={c.id} className="card w-48 shrink-0 p-3">
                  <Link href={`/library/${c.id}`} className="block">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl text-xl" style={{ background: `color-mix(in srgb, ${c.color} 18%, transparent)` }}>
                      {c.emoji}
                    </div>
                    <div className="mt-2 truncate text-sm font-semibold">{c.name}</div>
                    <div className="truncate text-xs text-fg-muted">{c.code || c.subject}</div>
                  </Link>
                  <EnrollButton courseId={c.id} enrolled={c.enrolled} className="mt-2 w-full" />
                </div>
              ))}
            </div>
          </section>
          <section className="mt-3">
            <div className="grid grid-cols-3 gap-[3px]">
              {initial.posts.map((p) => (
                <PostTile key={p.id} post={p} />
              ))}
            </div>
            {initial.posts.length === 0 && <p className="p-8 text-center text-sm text-fg-muted">Nothing public yet.</p>}
          </section>
        </>
      ) : empty ? (
        <p className="p-10 text-center text-sm text-fg-muted">No results for “{res.query}”.</p>
      ) : (
        <div className="space-y-6 px-3 pt-3 sm:px-0">
          {res.users.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold">People</h2>
              <div className="space-y-1">
                {res.users.map((u) => (
                  <Link key={u.id} href={`/profile/${u.username}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-soft">
                    <Avatar user={u} size={40} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-sm font-semibold">
                        {u.username} {u.isOfficial && <Verified />}
                      </div>
                      <div className="truncate text-sm text-fg-muted">{u.displayName}{u.bio ? ` · ${u.bio}` : ""}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {(res.courses.length > 0 || res.topics.length > 0) && (
            <section>
              <h2 className="mb-2 text-sm font-semibold">Courses &amp; topics</h2>
              <div className="flex flex-wrap gap-2">
                {res.courses.map((c) => (
                  <Link key={c.id} href={`/library/${c.id}`} className="chip">
                    {c.emoji} {c.name} {c.enrolled && <span className="text-fg-subtle">· enrolled</span>}
                  </Link>
                ))}
                {res.topics.map((t) => (
                  <Link key={t.id} href={`/library/${t.courseId}?topic=${t.id}`} className="chip">
                    # {t.name} <span className="text-fg-subtle">· {t.courseName}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {res.posts.length > 0 && (
            <section className="-mx-3 sm:mx-0">
              <h2 className="mb-2 px-3 text-sm font-semibold sm:px-0">Posts</h2>
              <div className="grid grid-cols-3 gap-[3px]">
                {res.posts.map((p) => (
                  <PostTile key={p.id} post={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
