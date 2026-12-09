import bcrypt from "bcrypt";
import { createUser, getUserByEmail, getUserByUsername } from "../models/users.js";
import { getRoleByName } from "../models/role.js";

const SALT_ROUNDS = 10;

export function showRegister(req, res) {
  res.render("register");
}

export async function register(req, res) {
  try {
    const displayName = (req.body.displayName || "").trim();
    const username = (req.body.username || "").trim().toLowerCase();
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";

    const existingUsername = await getUserByUsername(username);
    const existingEmail = await getUserByEmail(email);

    if (existingUsername || existingEmail) {
      return res.status(400).render("register", {
        error: "Username or email is already in use.",
      });
    }

    const userRole = await getRoleByName("user");
    if (!userRole) {
      return res.status(500).render("register", {
        error: "Standard roles are not initialized. Run initializeDatabase first.",
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const created = await createUser({
      displayName,
      username,
      email,
      passwordHash,
      role: userRole._id,
    });

    req.session.user = {
      id: created._id.toString(),
      displayName: created.displayName,
      username: created.username,
      email: created.email,
      roleId: userRole._id.toString(),
      role: userRole.name,
    };

    return res.redirect("/dashboard");
  } catch (err) {
    console.error("Registration error:", err);
    return res.status(500).render("register", {
      error: "Unable to complete registration.",
    });
  }
}

export function showLogin(req, res) {
  res.render("login");
}

export async function login(req, res) {
  try {
    const identifier = (req.body.loginIdentifier || "").trim().toLowerCase();
    const password = req.body.password || "";

    const user = identifier.includes("@")
      ? await getUserByEmail(identifier)
      : await getUserByUsername(identifier);

    if (!user || !user.passwordHash) {
      return res.status(401).render("login", {
        error: "Invalid credentials.",
      });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).render("login", {
        error: "Invalid credentials.",
      });
    }

    const roleName = user.role && user.role.name ? user.role.name : "user";

    req.session.user = {
      id: user._id.toString(),
      displayName: user.displayName,
      username: user.username,
      email: user.email,
      roleId: user.role && user.role._id ? user.role._id.toString() : null,
      role: roleName,
    };

    return res.redirect(roleName === "admin" ? "/admin-dashboard" : "/dashboard");
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).render("login", {
      error: "Unable to log in.",
    });
  }
}

export function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
      return res.status(500).redirect("/");
    }
    res.clearCookie("connect.sid");
    return res.redirect("/login");
  });
}

export function showAdminDashboard(req, res) {
  res.render("admin-dashboard");
}

export function showDashboard(req, res) {
  res.render("dashboard");
}