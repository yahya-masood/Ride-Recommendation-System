// driver-plan.js - Define (or modify) route and time window (UC-02, FR-02).
import { startPage, byId, showMessages, clearMessages, fillLocationSelect, loadReferenceData, inputToIso, isoToInput, queryParam } from "../ui.js";
import { modifyPlan, getPlansFor } from "../routePlan.js";
import { Driver } from "../classes/Driver.js";

const messages = byId("messages");
const user = await startPage({ roles: ["Driver"], current: "driver-plan.html" });
const driver = Driver.fromUser(user);
const ref = user ? await loadReferenceData(messages) : null;

if (user && ref) {
  const source = byId("source");
  const destination = byId("destination");
  fillLocationSelect(source, ref.locations, "Select source");
  fillLocationSelect(destination, ref.locations, "Select destination");

  // Edit mode: driver-plan.html?plan=<planId> loads one of the driver's active plans (FR-02: modify)
  const editId = queryParam("plan");
  const editing = editId ? getPlansFor(user.userId).find(p => p.planId === editId && p.status === "Active") : null;
  if (editing) {
    byId("plan-heading").textContent = "Modify ride plan";
    byId("plan-submit").textContent = "Save changes";
    source.value = editing.source;
    destination.value = editing.destination;
    byId("start").value = isoToInput(editing.windowStart);
    byId("end").value = isoToInput(editing.windowEnd);
  }

  byId("plan-form").addEventListener("submit", event => {
    event.preventDefault();
    clearMessages(messages);
    const input = {
      source: source.value,
      destination: destination.value,
      windowStart: inputToIso(byId("start").value),
      windowEnd: inputToIso(byId("end").value)
    };
    const result = editing
      ? modifyPlan(editing.planId, user.userId, input, ref.locations)
      : driver.defineRoutePlan(input, ref.locations);
    if (!result.ok) { showMessages(messages, "error", result.errors); return; }   // UC-02 alternative 4a
    window.location.replace("driver-dashboard.html");
  });
}
