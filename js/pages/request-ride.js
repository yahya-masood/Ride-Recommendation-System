// request-ride.js - Submit a ride request (UC-03, FR-03).
import { startPage, byId, showMessages, clearMessages, fillLocationSelect, loadReferenceData, inputToIso } from "../ui.js";
import { Passenger } from "../classes/Passenger.js";

const messages = byId("messages");
const user = await startPage({ roles: ["Passenger"], current: "request-ride.html" });
const passenger = Passenger.fromUser(user);
const ref = user ? await loadReferenceData(messages) : null;

if (user && ref) {
  fillLocationSelect(byId("pickup"), ref.locations, "Select pickup");
  fillLocationSelect(byId("dropoff"), ref.locations, "Select drop-off");
  byId("request-form").addEventListener("submit", event => {
    event.preventDefault();
    clearMessages(messages);
    const input = {
      pickup: byId("pickup").value,
      dropOff: byId("dropoff").value,
      pickupTime: inputToIso(byId("time").value),
      passengerCount: byId("count").value === "" ? NaN : Number(byId("count").value)
    };
    const result = passenger.submitRequest(input, ref.locations);
    if (!result.ok) { showMessages(messages, "error", result.errors); return; }      // UC-03 alternatives 5a and 5b
    window.location.replace("my-requests.html?submitted=1");
  });
}
