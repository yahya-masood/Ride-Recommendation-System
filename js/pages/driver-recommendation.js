// driver-recommendation.js - Receive, then confirm or reject a recommendation (UC-06, UC-07, FR-06, FR-07).
// This page is the "monitoring trigger" of the Component Diagram: while the driver's window is
// active it asks decision.js for the current recommendation every 5 seconds (and when another tab
// changes the data). It runs only while this page is open (browser limit).
// NFR-01: Confirm and Reject are buttons on this screen (1 click). NFR-04: only the passenger's first
// name is shown before confirmation. NFR-08: every criterion value and the score are shown.
import { startPage, byId, el, clear, showMessages, clearMessages, formatKm, formatMoney, formatProfit,
  formatCountdown, formatDateTime, loadReferenceData, locationName } from "../ui.js";
import { getOrCreateRecommendation, getExpiryMs } from "../decision.js";
import { Driver } from "../classes/Driver.js";
import { logEngineError } from "../recommendationEngine.js";
import { getUserName } from "../auth.js";
import { firstName } from "../notification.js";

const POLL_MS = 5000;
const messages = byId("messages");
const host = byId("recommendation");
const user = await startPage({ roles: ["Driver"], current: "driver-recommendation.html" });
const driver = Driver.fromUser(user);
const ref = user ? await loadReferenceData(messages) : null;

let showAlternatives = false;
let confirmedInfo = null;       // shown after a successful Confirm
let notice = null;              // one-time message such as "request no longer available"
let lastSignature = "";
let lastErrorText = "";
let expiresAtMs = 0;
let countdownNode = null;

function metric(label, value) {
  return el("div", { className: "stack stack--xs" }, [
    el("span", { className: "metric__label", text: label }),
    el("span", { className: "metric__value", text: value })
  ]);
}

function routeText(request) {
  return locationName(ref.locations, request.pickup) + " to " + locationName(ref.locations, request.dropOff);
}

function passengerFirstName(request) {
  return firstName(getUserName(request.passengerId)) || "Passenger";
}

function onConfirm(recommendation) {
  const result = driver.confirm(recommendation, ref.locations);
  clearMessages(messages);
  if (result.ok) {
    confirmedInfo = result;
    confirmedInfo.route = "";
  } else if (result.reason === "expired") {
    notice = ["warning", "The response time ran out. The recommendation expired and the request is back in the pending pool. Nothing was confirmed."];
  } else if (result.reason === "save-failed") {
    notice = ["error", "The confirmation could not be saved. No ride was created and the request is still pending. Please try again."];
  } else {
    notice = ["warning", "This request is no longer available (it was cancelled or confirmed by another driver). The next best request is shown."];
  }
  showAlternatives = false;
  refresh(true);
}

function onReject(recommendation) {
  const result = driver.reject(recommendation);
  clearMessages(messages);
  if (!result.ok) {
    notice = result.reason === "expired"
      ? ["warning", "The response time ran out before you answered. The recommendation expired."]
      : ["error", "The rejection could not be saved. Please try again."];
  }
  showAlternatives = false;
  refresh(true);
}

function renderMatch(result) {
  const { recommendation, request, alternatives } = result;
  countdownNode = el("span", { className: "item__meta", attrs: { "aria-live": "off" } });
  expiresAtMs = getExpiryMs(recommendation);
  const toggle = el("button", {
    className: "btn btn--secondary", text: "View alternatives", attrs: { type: "button", "aria-pressed": String(showAlternatives) },
    on: { click: () => { showAlternatives = !showAlternatives; refresh(true); } }
  });
  if (alternatives.length === 0) { toggle.disabled = true; }
  const card = el("article", { className: "card card--highlight stack stack--md" }, [
    el("span", { className: "eyebrow", text: "BEST MATCH" }),
    el("h2", { className: "card__title", text: routeText(request) }),
    el("p", { className: "card__text", text: "Passenger " + passengerFirstName(request) + " - " + request.passengerCount + (request.passengerCount === 1 ? " passenger" : " passengers") + " - pickup " + formatDateTime(request.pickupTime) }),
    el("div", { className: "panel metrics" }, [
      metric("Route match", recommendation.routeScore.toFixed(1) + " / 100"),
      metric("Detour", formatKm(recommendation.detourKm)),
      metric("Estimated fuel cost", formatMoney(recommendation.fuelCost)),
      metric(recommendation.profit < 0 ? "Estimated loss" : "Estimated profit", formatProfit(recommendation.profit)),
      metric("Score", recommendation.score.toFixed(1) + " / 100")
    ]),
    el("div", { className: "actions" }, [
      el("button", { className: "btn btn--primary", text: "Confirm", attrs: { type: "button" }, on: { click: () => onConfirm(recommendation) } }),
      el("button", { className: "btn btn--secondary", text: "Reject", attrs: { type: "button" }, on: { click: () => onReject(recommendation) } }),
      toggle
    ]),
    countdownNode
  ]);
  host.append(card);
  if (showAlternatives && alternatives.length > 0) {
    const list = el("section", { className: "stack stack--sm", attrs: { "aria-label": "Next best requests" } }, [
      el("h2", { text: "Next best requests" })
    ]);
    alternatives.forEach((candidate, index) => {
      list.append(el("article", { className: "card item" }, [
        el("div", { className: "item__main" }, [
          el("span", { className: "item__title", text: (index + 1) + ". " + routeText(candidate.request) }),
          el("span", { className: "item__meta", text: "Passenger " + passengerFirstName(candidate.request) + " - detour " + formatKm(candidate.detourKm) + " - fuel " + formatMoney(candidate.fuelCost) + " - " + (candidate.profit < 0 ? "loss " + formatMoney(candidate.profit) : "profit " + formatMoney(candidate.profit)) + " - score " + candidate.score.toFixed(1) })
        ])
      ]));
    });
    host.append(list);
  }
  updateCountdown();
}

function renderConfirmed() {
  const info = confirmedInfo;
  host.append(el("article", { className: "card stack stack--sm" }, [
    el("span", { className: "badge badge--confirmed", text: "Ride confirmed" }),
    el("h2", { className: "card__title", text: "You confirmed this ride" }),
    el("p", { className: "card__text", text: "Passenger: " + info.passengerName }),
    el("p", { className: "text-small text-secondary", text: "Detour " + formatKm(info.ride.detourKm) + ", estimated fuel cost " + formatMoney(info.ride.fuelCost) + ", " + (info.ride.profit < 0 ? "estimated loss " : "estimated profit ") + formatMoney(info.ride.profit) + ". The passenger was notified." }),
    el("div", { className: "actions" }, [
      el("button", { className: "btn btn--secondary", text: "Continue", attrs: { type: "button" }, on: { click: () => { confirmedInfo = null; refresh(true); } } }),
      el("a", { className: "btn btn--secondary", text: "Ride history", attrs: { href: "driver-history.html" } })
    ])
  ]));
}

function render(result) {
  clear(host);
  countdownNode = null;
  expiresAtMs = 0;
  if (notice) { const box = el("div"); showMessages(box, notice[0], notice[1]); host.append(box); notice = null; }
  if (confirmedInfo) renderConfirmed();
  switch (result.status) {
    case "match": renderMatch(result); break;
    case "no-match":
      host.append(el("article", { className: "card stack stack--sm" }, [
        el("h2", { className: "card__title", text: "No match available" }),
        el("p", { className: "card__text", text: "No suitable request right now. The system keeps monitoring until your window ends." })
      ]));
      break;
    case "inactive":
      host.append(el("article", { className: "card stack stack--sm" }, [
        el("h2", { className: "card__title", text: "No active window" }),
        el("p", { className: "card__text", text: "Requests are analysed only while your time window is active." }),
        el("div", { className: "actions" }, [el("a", { className: "btn btn--primary", text: "Define a route and time window", attrs: { href: "driver-plan.html" } })])
      ]));
      break;
    case "error": {
      const box = el("div"); showMessages(box, "error", ["The recommendation could not be calculated, so no recommendation is made.", ...result.errors]);
      host.append(box);
      break;
    }
    default: {
      const box = el("div"); showMessages(box, "error", "The recommendation could not be saved. The page will try again.");
      host.append(box);
    }
  }
}

function updateCountdown() {
  if (!countdownNode || !expiresAtMs) return;
  const left = expiresAtMs - Date.now();
  countdownNode.textContent = "Please answer within " + formatCountdown(left) + ". If you do not answer, the recommendation expires and nothing is confirmed.";
  if (left <= 0) refresh(true);
}

function refresh(force) {
  const result = getOrCreateRecommendation(user.userId, Date.now(), ref.distances);
  if (result.status === "error") {          // UC-05 exception: log once per message
    const text = result.errors.join("; ");
    if (text !== lastErrorText) { lastErrorText = text; logEngineError(user.userId, result.planId, text); }
  } else {
    lastErrorText = "";
  }
  const signature = JSON.stringify([result.status, result.recommendation && result.recommendation.recommendationId,
    result.alternatives && result.alternatives.map(a => a.request.requestId + a.score), showAlternatives, Boolean(confirmedInfo), result.errors]);
  if (force || signature !== lastSignature) {
    lastSignature = signature;
    render(result);
  }
}

if (user && ref) {
  refresh(true);
  setInterval(() => refresh(false), POLL_MS);
  setInterval(updateCountdown, 1000);
  window.addEventListener("storage", () => refresh(false));       // another tab changed the data
}
