// notifications.js - Passenger and driver notifications (UC-08 step 4).
import { startPage, byId, el, formatDateTime } from "../ui.js";
import { getNotificationsFor } from "../notification.js";

const user = await startPage({ roles: ["Passenger", "Driver"], current: "notifications.html" });
if (user) {
  const host = byId("notifications");
  const list = getNotificationsFor(user.userId);
  if (list.length === 0) host.append(el("p", { className: "text-muted", text: "You have no notifications." }));
  list.forEach(n => host.append(el("article", { className: "card stack stack--xs" }, [
    el("p", { className: "card__text", text: n.message }),
    el("span", { className: "item__meta", text: formatDateTime(n.createdAt) })
  ])));
}
