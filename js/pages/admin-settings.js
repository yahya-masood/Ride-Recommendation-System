// admin-settings.js - Configure recommendation settings (UC-12, FR-08).
import { startPage, byId, showMessages, clearMessages } from "../ui.js";
import { getCurrentSettings } from "../settings.js";
import { Administrator } from "../classes/Administrator.js";

const messages = byId("messages");
const user = await startPage({ roles: ["Administrator"], current: "admin-settings.html" });
const admin = Administrator.fromUser(user);

function fill(settings) {
  byId("maxDetour").value = settings.maxDetourKm;
  byId("fare").value = settings.farePerKm;
  byId("fuelPrice").value = settings.fuelPrice;
  byId("timeout").value = settings.responseTimeoutMin;
  settings.weights.forEach((w, i) => { byId("w" + (i + 1)).value = w; });
  showTotal();
}

function readNumber(id) {
  const value = byId(id).value;
  return value === "" ? NaN : Number(value);
}

function showTotal() {
  const total = [1, 2, 3, 4].reduce((sum, i) => sum + (readNumber("w" + i) || 0), 0);
  byId("weight-total").textContent = "Weights total: " + total + " (must be 100)";
}

if (user) {
  fill(getCurrentSettings());
  [1, 2, 3, 4].forEach(i => byId("w" + i).addEventListener("input", showTotal));
  byId("settings-form").addEventListener("submit", event => {
    event.preventDefault();
    clearMessages(messages);
    const result = admin.configureSettings({
      maxDetourKm: readNumber("maxDetour"),
      farePerKm: readNumber("fare"),
      fuelPrice: readNumber("fuelPrice"),
      responseTimeoutMin: readNumber("timeout"),
      weights: [1, 2, 3, 4].map(i => readNumber("w" + i))
    });
    if (result.ok) {
      showMessages(messages, "success", "Settings saved. They apply to future recommendations only.");
      fill(result.settings);
    } else {
      showMessages(messages, "error", result.errors);           // UC-12 alternative 4a: old values stay active
    }
  });
}
