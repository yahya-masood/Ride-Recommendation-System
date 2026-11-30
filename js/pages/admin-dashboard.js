// admin-dashboard.js - Administrator home: a few counts.
import { startPage, byId, el } from "../ui.js";
import { getList } from "../storage.js";

const user = await startPage({ roles: ["Administrator"], current: "admin-dashboard.html" });
if (user) {
  const host = byId("summary");
  const users = getList("users");
  const card = (label, value, href) => host.append(el("a", { className: "card stack stack--xs", attrs: { href } }, [
    el("span", { className: "metric__label", text: label }),
    el("span", { className: "metric__value", text: String(value) })
  ]));
  card("Active users", users.filter(u => u.active !== false).length, "admin-users.html");
  card("Deactivated users", users.filter(u => u.active === false).length, "admin-users.html");
  card("Pending ride requests", getList("rideRequests").filter(r => r.status === "Pending").length, "admin-audit.html");
  card("Audit log entries", getList("auditLogs").length, "admin-audit.html");
}
