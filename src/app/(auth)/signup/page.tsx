import Link from "next/link";
import { SignupForm } from "@/components/auth/SignupForm";
import { Logo } from "@/components/shell/Logo";

export const metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-[350px] space-y-3">
        <div className="space-y-5 border-line-soft px-6 py-8 sm:border">
          <div className="text-center">
            <Logo className="text-[40px]" />
            <p className="mt-2 text-[15px] font-semibold text-fg-muted">Turn your lectures into a feed you actually want to scroll.</p>
          </div>
          <SignupForm />
          <p className="text-center text-[11px] leading-relaxed text-fg-subtle">
            Your uploads are private by default and never published without your review.
          </p>
        </div>
        <div className="border-line-soft p-5 text-center text-sm sm:border">
          Have an account?{" "}
          <Link href="/login" className="font-semibold text-brand">
            Log in
          </Link>
        </div>
      </div>
    </main>
  );
}
