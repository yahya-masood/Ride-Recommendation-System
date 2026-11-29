// index.js - entry page: sends a logged-in user to their home page, everyone else to login.
import { getCurrentUser } from "../auth.js";
import { HOME_PAGE } from "../ui.js";

const user = getCurrentUser();
window.location.replace(user ? HOME_PAGE[user.role] : "login.html");
