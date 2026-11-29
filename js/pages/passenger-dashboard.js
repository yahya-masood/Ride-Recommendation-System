// passenger-dashboard.js - Passenger home: how many requests are in each status.
import { startPage, byId, el } from "../ui.js";
import { getRequestsFor } from "../rideRequest.js";
import { getNotificationsFor } from "../notification.js";

const user = await startPage({ roles: ["Passenger"], current: "passenger-dashboard.html" });
if (user) {
  const requests = getRequestsFor(user.userId);
  const host = byId("summary");
  const card = (label, value, href) => host.append(el("a", { className: "card stack stack--xs", attrs: { href } }, [
    el("span", { className: "metric__label", text: label }),
    el("span", { className: "metric__value", text: String(value) })
  ]));
  ["Pending", "Confirmed", "Cancelled", "Expired"].forEach(status =>
    card(status + " requests", requests.filter(r => r.status === status).length, "my-requests.html"));
  card("Notifications", getNotificationsFor(user.userId).length, "notifications.html");
}
