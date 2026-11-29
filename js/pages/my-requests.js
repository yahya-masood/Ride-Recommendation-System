// my-requests.js - View and cancel own requests (UC-09, UC-10).
import { startPage, byId, el, clear, showMessages, statusBadge, formatDateTime, loadReferenceData, locationName, queryParam } from "../ui.js";
import { Passenger } from "../classes/Passenger.js";

const messages = byId("messages");
const user = await startPage({ roles: ["Passenger"], current: "my-requests.html" });
const passenger = Passenger.fromUser(user);
const ref = user ? await loadReferenceData(messages) : null;

function render() {
  const host = byId("requests");
  clear(host);
  const requests = passenger.viewStatus();
  if (requests.length === 0) host.append(el("p", { className: "text-muted", text: "You have no ride requests yet." }));   // UC-09 alternative 2a
  const now = Date.now();
  requests.forEach(request => {
    const canCancel = (request.status === "Pending" || request.status === "Confirmed") && Date.parse(request.pickupTime) > now;
    const actions = el("div", { className: "item__actions" }, [statusBadge(request.status)]);
    if (canCancel) {
      actions.append(el("button", { className: "btn btn--danger", text: "Cancel", attrs: { type: "button" }, on: { click: () => onCancel(request) } }));
    }
    host.append(el("article", { className: "card item" }, [
      el("div", { className: "item__main" }, [
        el("span", { className: "item__title", text: locationName(ref.locations, request.pickup) + " to " + locationName(ref.locations, request.dropOff) }),
        el("span", { className: "item__meta", text: "Pickup " + formatDateTime(request.pickupTime) + " - " + request.passengerCount + (request.passengerCount === 1 ? " passenger" : " passengers") })
      ]),
      actions
    ]));
  });
}

function onCancel(request) {
  const text = request.status === "Confirmed"
    ? "This ride is already confirmed. Cancel it? The driver will be notified."
    : "Cancel this request?";
  if (!window.confirm(text)) return;
  const result = passenger.cancelRequest(request.requestId, ref.locations);
  if (result.ok) showMessages(messages, "success", "The request was cancelled.");
  else showMessages(messages, "error", result.errors);
  render();
}

if (user && ref) {
  if (queryParam("submitted")) showMessages(messages, "success", "Your request was saved with status Pending.");
  render();
  window.addEventListener("storage", render);
  setInterval(render, 15000);          // shows Confirmed / Expired without a reload
}
