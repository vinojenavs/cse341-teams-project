import express from "express";
import {
  showRegister,
  register,
  showLogin,
  login,
  logout,
  showAdminDashboard,
  showDashboard,
} from "../controllers/auth.js";
import {
  listUsers,
  updateUserById,
  deleteUserById,
} from "../controllers/users.js";
import {
  requirePageRole,
  requirePageLogin,
  requireApiLogin,
} from "../middleware/auth.js";

import {
  bookingsAdminPage,
  getAllBookings,
  updateBooking,
  deleteBooking,
} from "../controllers/bookings.js";

const authrouter = express.Router();

authrouter.get("/register", showRegister);
authrouter.post("/register", register);

authrouter.get("/login", showLogin);
authrouter.post("/login", login);

authrouter.post("/logout", logout);

authrouter.get("/admin-dashboard", requirePageRole("admin"), showAdminDashboard);
authrouter.get("/dashboard", requirePageLogin, showDashboard);

// Protected User Admin page
authrouter.get("/user-admin", requirePageLogin, (req, res) => {
  res.render("user-admin", { title: "User Admin - Kizuna Rail" });
});

// Protected User Admin API routes
authrouter.get("/api/users", requireApiLogin, listUsers);
authrouter.put("/api/users/:id", requireApiLogin, updateUserById);
authrouter.delete("/api/users/:id", requireApiLogin, deleteUserById);

authrouter.get("/bookings-admin", requirePageLogin, bookingsAdminPage);
authrouter.get("/api/bookings", requireApiLogin, getAllBookings);
authrouter.put("/api/bookings/:id", requireApiLogin, updateBooking);
authrouter.delete("/api/bookings/:id", requireApiLogin, deleteBooking);

export default authrouter;