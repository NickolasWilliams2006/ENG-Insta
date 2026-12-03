import { requireUser } from "@/lib/auth/session";
import { listNotifications } from "@/lib/services/notifications";
import { NotificationList } from "@/components/social/NotificationList";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-[600px] pb-16 pt-4 sm:pt-8">
      <h1 className="mb-4 px-4 text-2xl font-extrabold tracking-tight">Notifications</h1>
      <NotificationList items={listNotifications(user.id)} />
    </div>
  );
}
