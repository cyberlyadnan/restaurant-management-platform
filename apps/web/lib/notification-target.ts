import type { PermissionKey } from "@nodedr-restaurant/types";
import type { NotificationEntry } from "@/hooks/use-notifications";

/** The screen a notification is about, limited to screens this person's role can open. */
export function notificationTarget({ type, entityId }: Pick<NotificationEntry, "type" | "entityId">, permissions: readonly string[] = []): string {
  const can = (key: PermissionKey) => permissions.includes(key);
  const id = entityId ? encodeURIComponent(entityId) : null;
  const order = id && can("sales.view") && can("orders.create") ? `/orders?order=${id}` : null;

  switch (type) {
    case "order.new":
      return order ?? "/kds";
    case "order.ready":
      return order ?? (can("tables.manage") ? "/tables" : "/pos");
    case "service.requested":
    case "payment.claimed":
      if (can("tables.manage")) return id ? `/tables?table=${id}` : "/tables";
      return id ? `/pos?tableId=${id}` : "/pos";
    case "online-order.created":
      return "/online";
    case "reservation.created":
      return "/reservations";
    case "event.accepted":
      return id ? `/events/${id}` : "/events";
    case "feedback.low":
      return "/feedback";
    case "stock-transfer":
      return "/inventory";
    default:
      return "/dashboard";
  }
}
