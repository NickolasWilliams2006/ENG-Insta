import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { ToastProvider } from "@/components/ui/Toast";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return <ToastProvider>{children}</ToastProvider>;
}
