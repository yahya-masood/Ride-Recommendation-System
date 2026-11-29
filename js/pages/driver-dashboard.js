// driver-dashboard.js - Driver home: active window and all route plans (FR-02).
import { startPage, byId, el, clear, showMessages, statusBadge, formatDateTime, loadReferenceData, locationName } from "../ui.js";
import { getActivePlan, getPlansFor, endPlan } from "../routePlan.js";

const messages = byId("messages");
const user = await startPage({ roles: ["Driver"], current: "driver-dashboard.html" });
const ref = user ? await loadReferenceData(messages) : null;

function planTitle(plan) {
  return locationName(ref.locations, plan.source) + " to " + locationName(ref.locations, plan.destination);
}

function onEnd(plan) {
  const result = endPlan(plan.planId, user.userId);
  if (!result.ok) showMessages(messages, "error", result.errors);
  else showMessages(messages, "success", "The window was ended. Monitoring has stopped.");
  render();
}

function planCard(plan, isActiveNow) {
  const variant = plan.status === "Active" ? "active" : (plan.status === "Ended" ? "cancelled" : "expired");
  const actions = el("div", { className: "item__actions" });
  actions.append(statusBadge(plan.status, variant));
  if (plan.status === "Active") {
    actions.append(el("a", { className: "btn btn--secondary", text: "Modify", attrs: { href: "driver-plan.html?plan=" + encodeURIComponent(plan.planId) } }));
    actions.append(el("button", { className: "btn btn--danger", text: "End window", attrs: { type: "button" }, on: { click: () => onEnd(plan) } }));
  }
  const main = el("div", { className: "item__main" }, [
    el("span", { className: "item__title", text: planTitle(plan) }),
    el("span", { className: "item__meta", text: formatDateTime(plan.windowStart) + " to " + formatDateTime(plan.windowEnd) })
  ]);
  if (isActiveNow) main.append(el("span", { className: "item__meta", text: "Monitoring active until " + formatDateTime(plan.windowEnd) }));
  return el("article", { className: "card item" }, [main, actions]);
}

function render() {
  const active = byId("active-plan");
  const list = byId("plans");
  clear(active); clear(list);
  const now = Date.now();
  const current = getActivePlan(user.userId, now);
  if (current) {
    const card = planCard(current, true);
    card.classList.add("card--highlight");
    active.append(card);
    active.append(el("div", { className: "actions" }, [
      el("a", { className: "btn btn--primary", text: "Open recommendation", attrs: { href: "driver-recommendation.html" } })
    ]));
  } else {
    active.append(el("div", { className: "card stack stack--sm" }, [
      el("p", { className: "card__text", text: "No window is active right now, so no requests are analysed." }),
      el("div", { className: "actions" }, [el("a", { className: "btn btn--primary", text: "Define a route and time window", attrs: { href: "driver-plan.html" } })])
    ]));
  }
  const plans = getPlansFor(user.userId, now);
  if (plans.length === 0) list.append(el("p", { className: "text-muted", text: "You have not defined any route plan yet." }));
  plans.forEach(plan => list.append(planCard(plan, false)));
}

if (user && ref) { render(); setInterval(render, 30000); }
