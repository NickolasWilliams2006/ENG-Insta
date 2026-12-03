import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import { Logo } from "@/components/shell/Logo";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  // Offer the seeded demo account only when it exists (i.e. `npm run seed` was run).
  const demo = db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, "demo")).get();
  return (
    <main className="flex min-h-dvh items-center justify-center gap-10 px-4 py-10">
      <AuthShowcase />
      <div className="w-full max-w-[350px] space-y-3">
        <div className="space-y-6 border-line-soft px-6 py-8 sm:border">
          <div className="text-center">
            <Logo className="text-[40px]" />
            <p className="mt-2 text-[15px] font-semibold text-fg-muted">Study like you scroll. Remember what you learn.</p>
          </div>
          <LoginForm demoAvailable={!!demo} />
        </div>
        <div className="border-line-soft p-5 text-center text-sm sm:border">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-brand">
            Create an account
          </Link>
        </div>
      </div>
    </main>
  );
}
