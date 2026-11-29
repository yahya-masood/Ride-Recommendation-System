// register.js - Register screen (UC-01 steps 1 to 4). Drivers also enter the vehicle fuel efficiency.
import { Driver } from "../classes/Driver.js";
import { Passenger } from "../classes/Passenger.js";
import { byId, showMessages, clearMessages } from "../ui.js";

const messages = byId("messages");
const role = byId("role");
const driverFields = byId("driver-fields");

role.addEventListener("change", () => { driverFields.hidden = role.value !== "Driver"; });

byId("register-form").addEventListener("submit", async event => {
  event.preventDefault();
  clearMessages(messages);
  if (byId("password").value !== byId("password2").value) {
    showMessages(messages, "error", "The two passwords are not the same");
    return;
  }
  // UC-01: Driver.register() or Passenger.register() (the Administrator cannot register, SRS FR-01)
  let actor;
  if (role.value === "Driver") {
    actor = new Driver({
      name: byId("name").value,
      fuelEfficiency: byId("fuel").value === "" ? NaN : Number(byId("fuel").value),
      vehicleSeats: byId("seats").value === "" ? null : Number(byId("seats").value)
    });
  } else {
    actor = new Passenger({ name: byId("name").value });
  }
  try {
    const result = await actor.register(byId("password").value);
    if (result.ok) { window.location.replace("login.html?registered=1"); return; }
    showMessages(messages, "error", result.errors);          // UC-01 alternative 3a
  } catch (error) {
    showMessages(messages, "error", "Registration is not available: " + error.message);
  }
});
