import { and, count, eq, lte, gt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { AppShell } from "@/components/shell/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const enrolled = db.select({ n: count() }).from(schema.enrollments).where(eq(schema.enrollments.userId, user.id)).get()?.n ?? 0;
  if (!enrolled) redirect("/onboarding");
  const unread =
    db
      .select({ n: count() })
      .from(schema.notifications)
      .where(and(eq(schema.notifications.userId, user.id), eq(schema.notifications.read, false)))
      .get()?.n ?? 0;
  const due =
    db
      .select({ n: count() })
      .from(schema.srsCards)
      .where(and(eq(schema.srsCards.userId, user.id), lte(schema.srsCards.due, Date.now()), gt(schema.srsCards.reps, 0)))
      .get()?.n ?? 0;
  return (
    <AppShell user={{ username: user.username, displayName: user.displayName, avatarHue: user.avatarHue }} unread={unread} due={due}>
      {children}
    </AppShell>
  );
}
