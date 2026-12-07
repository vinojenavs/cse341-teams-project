import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} from "../models/users.js";
import { getRoleByName } from "../models/role.js";

function canAccessUser(sessionUser, targetId) {
  if (!sessionUser) return false;
  return sessionUser.role === "admin" || String(sessionUser.id) === String(targetId);
}

export async function listUsers(req, res) {
  try {
    const sessionUser = req.session.user;

    if (sessionUser.role === "admin") {
      const users = await getAllUsers();
      return res.json({ users, currentUserId: sessionUser.id, isAdmin: true });
    }

    const self = await getUserById(sessionUser.id);
    return res.json({
      users: self ? [self] : [],
      currentUserId: sessionUser.id,
      isAdmin: false,
    });
  } catch (err) {
    console.error("List users error:", err);
    return res.status(500).json({ error: "Unable to load users." });
  }
}

export async function updateUserById(req, res) {
  try {
    const { id } = req.params;
    const sessionUser = req.session.user;

    if (!canAccessUser(sessionUser, id)) {
      return res.status(403).json({ error: "Forbidden." });
    }

    const updateData = {};
    if (typeof req.body.displayName === "string" && req.body.displayName.trim()) {
      updateData.displayName = req.body.displayName.trim();
    }
    if (typeof req.body.username === "string" && req.body.username.trim()) {
      updateData.username = req.body.username.trim().toLowerCase();
    }
    if (typeof req.body.email === "string" && req.body.email.trim()) {
      updateData.email = req.body.email.trim().toLowerCase();
    }
    if (typeof req.body.role === "string" && req.body.role.trim()) {
      if (sessionUser.role !== "admin") {
        return res.status(403).json({ error: "Only admins can change roles." });
      }
      const roleDoc = await getRoleByName(req.body.role.trim().toLowerCase());
      if (!roleDoc) {
        return res.status(400).json({ error: "Invalid role." });
      }
      updateData.role = roleDoc._id;
    }

    const updated = await updateUser(id, updateData);
    if (!updated) {
      return res.status(404).json({ error: "User not found." });
    }

    if (String(sessionUser.id) === String(updated._id)) {
      req.session.user = {
        ...sessionUser,
        displayName: updated.displayName,
        username: updated.username,
        email: updated.email,
        role: updated.role?.name || sessionUser.role,
      };
    }

    return res.json({ user: updated });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Username or email is already in use." });
    }
    if (err?.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    console.error("Update user error:", err);
    return res.status(500).json({ error: "Unable to update user." });
  }
}

export async function deleteUserById(req, res) {
  try {
    const { id } = req.params;
    const sessionUser = req.session.user;

    if (!canAccessUser(sessionUser, id)) {
      return res.status(403).json({ error: "Forbidden." });
    }

    const deleted = await deleteUser(id);
    if (!deleted) {
      return res.status(404).json({ error: "User not found." });
    }

    const selfDeleted = String(sessionUser.id) === String(id);
    if (selfDeleted) {
      return req.session.destroy((err) => {
        if (err) {
          console.error("Session destroy error:", err);
        }
        res.clearCookie("connect.sid");
        return res.json({ deletedId: id, selfDeleted: true });
      });
    }

    return res.json({ deletedId: id, selfDeleted: false });
  } catch (err) {
    console.error("Delete user error:", err);
    return res.status(500).json({ error: "Unable to delete user." });
  }
}