// login.js - Login screen (UC-01 steps 5 and 6).
import { isStorageAvailable } from "../storage.js";
import { ensureSeedAdmin, login, getCurrentUser, findRoleByName } from "../auth.js";
import { Driver } from "../classes/Driver.js";
import { Passenger } from "../classes/Passenger.js";
import { Administrator } from "../classes/Administrator.js";
import { byId, showMessages, setFieldError, queryParam, HOME_PAGE } from "../ui.js";

const messages = byId("messages");
const form = byId("login-form");

async function start() {
  if (!isStorageAvailable()) {
    showMessages(messages, "error", "Local Storage is blocked in this browser, so the app cannot work. Please allow site data.");
    return;
  }
  await ensureSeedAdmin();
  const current = getCurrentUser();
  if (current) { window.location.replace(HOME_PAGE[current.role]); return; }
  if (queryParam("expired")) showMessages(messages, "warning", "You were logged out after 15 minutes without activity. Please log in again.");
  if (queryParam("registered")) showMessages(messages, "success", "Account created. Please log in.");
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const name = byId("name");
  const password = byId("password");
  setFieldError(name, byId("name-error"), name.value.trim() === "" ? "Enter your name" : "");
  setFieldError(password, byId("password-error"), password.value === "" ? "Enter your password" : "");
  if (name.value.trim() === "" || password.value === "") return;
  byId("login-button").disabled = true;
  try {
    // UC-01: the account's role decides which class logs in: Driver.login(), Passenger.login() or Administrator.login()
    const Actor = { Driver, Passenger, Administrator }[findRoleByName(name.value)];
    const result = Actor ? await new Actor({ name: name.value }).login(password.value) : await login(name.value, password.value);
    if (result.ok) {
      window.location.replace(HOME_PAGE[result.user.role]);
      return;
    }
    showMessages(messages, "error", result.error);
  } catch (error) {
    showMessages(messages, "error", "Login is not available: " + error.message);
  }
  byId("login-button").disabled = false;
});

start();
