import express from "express";
import {
  showRegister,
  register,
  showLogin,
  login,
  logout,
  showAdminDashboard,
} from "../controllers/auth.js";
import { requirePageRole } from "../middleware/auth.js";

const authrouter = express.Router();

authrouter.get("/register", showRegister);
authrouter.post("/register", register);

authrouter.get("/login", showLogin);
authrouter.post("/login", login);

authrouter.post("/logout", logout);

authrouter.get("/admin-dashboard", requirePageRole("admin"), showAdminDashboard);

export default authrouter;