// ui.js - Presentation helpers shared by every page (SRS NFR-01, NFR-03).
// DOM building, messages, navigation, date and money formatting, the page start-up check
// (login + role) and the 15-minute inactivity watch.
// Rules: no business rules here (they live in the logic modules); no innerHTML with data
// (text is always added with textContent, so user input can never become HTML);
// all events use addEventListener (no inline handlers).

import { isStorageAvailable, loadLocations, loadDistances } from "./storage.js";
import { ensureSeedAdmin, requireRole, getCurrentUser, touchSession, logout, SESSION_TIMEOUT_MIN } from "./auth.js";

export const HOME_PAGE = {
  Driver: "driver-dashboard.html",
  Passenger: "passenger-dashboard.html",
  Administrator: "admin-dashboard.html"
};

const NAV_ITEMS = {
  Driver: [
    ["Dashboard", "driver-dashboard.html"], ["New Plan", "driver-plan.html"],
    ["Recommendation", "driver-recommendation.html"], ["History", "driver-history.html"]
  ],
  Passenger: [
    ["Dashboard", "passenger-dashboard.html"], ["Request", "request-ride.html"],
    ["My Requests", "my-requests.html"], ["Notifications", "notifications.html"]
  ],
  Administrator: [
    ["Dashboard", "admin-dashboard.html"], ["Users", "admin-users.html"],
    ["Settings", "admin-settings.html"], ["Audit Logs", "admin-audit.html"]
  ]
};

// ---------- DOM helpers ----------

// el("button", { className: "btn", text: "Save", attrs: { type: "button" }, on: { click: fn } }, [children])
export function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text !== undefined) node.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs || {})) node.setAttribute(name, value);
  for (const [type, handler] of Object.entries(options.on || {})) node.addEventListener(type, handler);
  for (const child of children) if (child) node.append(child);
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function byId(id) {
  return document.getElementById(id);
}

// Shows one alert box in the host element. kind: "error" | "success" | "warning". messages: text or list of text.
export function showMessages(host, kind, messages) {
  clear(host);
  const list = (Array.isArray(messages) ? messages : [messages]).filter(Boolean);
  if (list.length === 0) return;
  const box = el("div", { className: "alert alert--" + kind, attrs: { role: kind === "error" ? "alert" : "status" } });
  list.forEach(text => box.append(el("p", { text })));
  host.append(box);
}

export function clearMessages(host) {
  clear(host);
}

// Marks a form control invalid and puts the text in its error element ("" removes the mark).
export function setFieldError(control, errorElement, message) {
  if (message) control.setAttribute("aria-invalid", "true");
  else control.removeAttribute("aria-invalid");
  if (errorElement) errorElement.textContent = message || "";
}

// Status label. variant (optional) picks the colour: pending, confirmed, cancelled, expired, active, deactivated.
export function statusBadge(status, variant) {
  return el("span", { className: "badge badge--" + (variant || String(status).toLowerCase()), text: status });
}

// ---------- formatting ----------

export function formatDateTime(isoText) {
  const date = new Date(isoText);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

// Money with 2 decimals. A negative profit is shown as a loss (never as a positive profit).
export function formatMoney(value) {
  return "Rs " + Math.abs(value).toFixed(2);
}

export function formatProfit(value) {
  return value < 0 ? "Loss " + formatMoney(value) : formatMoney(value);
}

export function formatKm(value) {
  return value.toFixed(2) + " km";
}

// <input type="datetime-local"> gives local time without a zone; this turns it into an ISO string.
// Returns "" when the field is empty or invalid.
export function inputToIso(value) {
  if (typeof value !== "string" || value === "") return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

// ISO string (or ms) -> value for <input type="datetime-local"> in local time.
export function isoToInput(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = n => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate())
    + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

export function formatCountdown(msLeft) {
  const total = Math.max(0, Math.ceil(msLeft / 1000));
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}

// ---------- reference data and location helpers ----------

// Loads locations and distances. On failure shows the error in the given host and returns null (UC-02 exception).
export async function loadReferenceData(messageHost) {
  try {
    const locations = await loadLocations();
    const distances = await loadDistances();
    return { locations, distances };
  } catch (error) {
    showMessages(messageHost, "error", ["The location data could not be loaded.", error.message]);
    return null;
  }
}

export function fillLocationSelect(select, locations, placeholderText) {
  clear(select);
  select.append(el("option", { text: placeholderText, attrs: { value: "" } }));
  locations.forEach(l => select.append(el("option", { text: l.name, attrs: { value: l.id } })));
}

export function locationName(locations, id) {
  const found = locations.find(l => l.id === id);
  return found ? found.name : id;
}

// ---------- navigation ----------

function renderNavigation(user, currentPage) {
  const items = NAV_ITEMS[user.role] || [];
  const link = (item, className) => {
    const a = el("a", { className, text: item[0], attrs: { href: item[1] } });
    if (item[1] === currentPage) a.setAttribute("aria-current", "page");
    return a;
  };
  const logoutLink = className => el("a", {
    className, text: "Log out", attrs: { href: "login.html" },
    on: { click: () => { logout(); } }          // clears the session, then the link opens the login page
  });
  const brandHref = HOME_PAGE[user.role];

  const navbar = el("nav", { className: "navbar", attrs: { "aria-label": "Main" } }, [
    el("a", { className: "navbar__brand", text: "RouteWise", attrs: { href: brandHref } }),
    el("ul", { className: "navbar__links" }, [
      ...items.map(item => el("li", {}, [link(item, "navbar__link")])),
      el("li", {}, [logoutLink("navbar__link")])
    ])
  ]);
  const topbar = el("header", { className: "topbar" }, [
    el("a", { className: "topbar__brand", text: "RouteWise", attrs: { href: brandHref } }),
    logoutLink("topbar__action")
  ]);
  const bottom = el("nav", { className: "bottom-nav", attrs: { "aria-label": "Main" } },
    items.map(item => link(item, "bottom-nav__item")));

  const page = document.querySelector(".page");
  page.prepend(topbar);
  page.prepend(navbar);
  page.append(bottom);
}

// ---------- page start-up ----------

function startInactivityWatch() {
  let lastTouch = 0;
  const touch = () => {
    const now = Date.now();
    if (now - lastTouch > 5000) { lastTouch = now; touchSession(now); }
  };
  ["click", "keydown", "touchstart"].forEach(type => document.addEventListener(type, touch));
  // SRS NFR-03: log out after 15 minutes without activity (works only while the page is open)
  setInterval(() => {
    if (!getCurrentUser()) window.location.replace("login.html?expired=1");
  }, 15000);
}

// Call at the top of every logged-in page. Returns the user, or null when the page is being redirected.
//   const user = await startPage({ roles: ["Driver"], current: "driver-plan.html" });
export async function startPage({ roles, current }) {
  const mainHost = document.querySelector("main");
  if (!isStorageAvailable()) {
    if (mainHost) mainHost.prepend(el("div", { className: "alert alert--error", text: "Local Storage is blocked in this browser, so the app cannot work. Please allow site data." }));
    return null;
  }
  await ensureSeedAdmin();
  const user = requireRole(roles);
  if (!user) {
    const other = getCurrentUser();
    window.location.replace(other ? HOME_PAGE[other.role] : "login.html");
    return null;
  }
  renderNavigation(user, current);
  startInactivityWatch();
  return user;
}

export function queryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

export { SESSION_TIMEOUT_MIN };
