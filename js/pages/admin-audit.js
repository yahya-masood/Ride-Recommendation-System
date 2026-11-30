// admin-audit.js - View audit logs, read-only (UC-13, FR-09). There is no edit or delete control.
import { startPage, byId, el, formatDateTime } from "../ui.js";
import { Administrator } from "../classes/Administrator.js";
import { getUserName } from "../auth.js";

const user = await startPage({ roles: ["Administrator"], current: "admin-audit.html" });
const admin = Administrator.fromUser(user);
if (user) {
  const host = byId("audit");
  const entries = admin.viewAuditLog();
  if (entries.length === 0) host.append(el("p", { className: "text-muted", text: "No audit entries yet." }));   // UC-13 alternative 2a
  entries.forEach(entry => host.append(el("div", { className: "card entry" }, [
    el("span", { className: "entry__time", text: formatDateTime(entry.timestamp) }),
    el("span", { className: "entry__user", text: getUserName(entry.userId) || entry.userId }),
    el("span", { text: entry.action }),
    el("span", { className: "entry__record", text: entry.recordRef })
  ])));
}
