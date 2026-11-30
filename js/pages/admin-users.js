// admin-users.js - Manage user accounts (UC-11, FR-08).
import { startPage, byId, el, clear, showMessages, clearMessages, statusBadge } from "../ui.js";
import { Administrator } from "../classes/Administrator.js";

const messages = byId("messages");
const user = await startPage({ roles: ["Administrator"], current: "admin-users.html" });
const admin = Administrator.fromUser(user);
let editingId = null;

function showDriverFields() {
  byId("driver-fields").hidden = byId("role").value !== "Driver";
}

function resetForm() {
  editingId = null;
  byId("user-form").reset();
  byId("user-form-title").textContent = "Create account";
  byId("user-submit").textContent = "Create account";
  byId("user-reset").hidden = true;
  showDriverFields();
}

function startEdit(account) {
  editingId = account.userId;
  byId("role").value = account.role;
  byId("name").value = account.name;
  byId("password").value = "";
  byId("fuel").value = account.fuelEfficiency ?? "";
  byId("seats").value = account.vehicleSeats ?? "";
  byId("user-form-title").textContent = "Edit account";
  byId("user-submit").textContent = "Save changes";
  byId("user-reset").hidden = false;
  showDriverFields();
  byId("name").focus();
}

async function onToggle(account) {
  const result = await admin.manageUsers("update", { userId: account.userId, changes: { active: account.active === false } });
  if (result.ok) showMessages(messages, "success", account.active === false ? "Account activated." : "Account deactivated.");
  else showMessages(messages, "error", result.errors);
  render();
}

async function render() {
  const host = byId("users");
  const accounts = await admin.manageUsers("list");
  clear(host);
  accounts.forEach(account => {
    const active = account.active !== false;
    host.append(el("article", { className: "card item" }, [
      el("div", { className: "item__main" }, [
        el("span", { className: "item__title", text: account.name }),
        el("span", { className: "item__meta", text: account.role + (account.role === "Driver" && account.fuelEfficiency ? " - " + account.fuelEfficiency + " km/l" : "") })
      ]),
      el("div", { className: "item__actions" }, [
        statusBadge(active ? "Active" : "Deactivated", active ? "active" : "deactivated"),
        el("button", { className: "btn btn--secondary", text: "Edit", attrs: { type: "button" }, on: { click: () => startEdit(account) } }),
        el("button", { className: active ? "btn btn--danger" : "btn btn--secondary", text: active ? "Deactivate" : "Activate", attrs: { type: "button" }, on: { click: () => onToggle(account) } })
      ])
    ]));
  });
}

if (user) {
  render();
  byId("role").addEventListener("change", showDriverFields);
  byId("user-reset").addEventListener("click", () => { clearMessages(messages); resetForm(); });
  byId("user-form").addEventListener("submit", async event => {
    event.preventDefault();
    clearMessages(messages);
    const input = { name: byId("name").value, role: byId("role").value };
    if (byId("password").value !== "") input.password = byId("password").value;
    if (input.role === "Driver") {
      input.fuelEfficiency = byId("fuel").value === "" ? NaN : Number(byId("fuel").value);
      input.vehicleSeats = byId("seats").value === "" ? null : Number(byId("seats").value);
    }
    const result = editingId
      ? await admin.manageUsers("update", { userId: editingId, changes: input })
      : await admin.manageUsers("create", input);
    if (result.ok) {
      showMessages(messages, "success", editingId ? "Account updated." : "Account created.");
      resetForm();
      render();
    } else {
      showMessages(messages, "error", result.errors);          // UC-11 alternative 6a
    }
  });
}
