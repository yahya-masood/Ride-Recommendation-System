// driver-history.js - Ride history (UC-14, FR-10).
import { startPage, byId, el, showMessages, statusBadge, formatDateTime, formatKm, formatMoney, formatProfit, loadReferenceData } from "../ui.js";
import { Driver } from "../classes/Driver.js";

const messages = byId("messages");
const user = await startPage({ roles: ["Driver"], current: "driver-history.html" });
const ref = user ? await loadReferenceData(messages) : null;

if (user && ref) {
  const host = byId("history");
  const rides = Driver.fromUser(user).viewRideHistory(ref.locations);
  if (rides.length === 0) {
    host.append(el("p", { className: "text-muted", text: "You have no confirmed rides yet." }));     // UC-14 alternative 2a
  }
  rides.forEach(ride => {
    host.append(el("article", { className: "card stack stack--sm" }, [
      el("div", { className: "row row--between" }, [
        el("span", { className: "item__title", text: ride.pickupName + " to " + ride.dropOffName }),
        statusBadge(ride.status, ride.status === "Confirmed" ? "confirmed" : "cancelled")
      ]),
      el("p", { className: "item__meta", text: "Confirmed " + formatDateTime(ride.confirmedAt) + (ride.passengerFirstName ? " - passenger " + ride.passengerFirstName : "") }),
      el("div", { className: "panel metrics" }, [
        metric("Detour", formatKm(ride.detourKm)),
        metric("Estimated fuel cost", formatMoney(ride.fuelCost)),
        metric(ride.profit < 0 ? "Estimated loss" : "Estimated profit", formatProfit(ride.profit))
      ])
    ]));
  });
}

function metric(label, value) {
  return el("div", { className: "stack stack--xs" }, [
    el("span", { className: "metric__label", text: label }),
    el("span", { className: "metric__value", text: value })
  ]);
}
