// public/js/user-admin.js
document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("users-container");
  const statusEl = document.getElementById("user-admin-status");
  const feedbackEl = document.getElementById("user-admin-feedback");

  if (!container || !statusEl || !feedbackEl) return;

  const state = {
    users: [],
    isAdmin: false,
    currentUserId: null,
  };

  function setFeedback(message, isError = false) {
    feedbackEl.textContent = message || "";
    feedbackEl.dataset.error = isError ? "true" : "false";
  }

  function getRoleName(user) {
    if (!user.role) return "user";
    return typeof user.role === "string" ? user.role : user.role.name || "user";
  }

  async function fetchAndRenderUsers() {
    statusEl.textContent = "Loading users...";
    try {
      const res = await fetch("/api/users", {
        headers: { Accept: "application/json" },
      });

      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to load users (${res.status})`);
      }

      state.users = Array.isArray(data.users) ? data.users : [];
      state.isAdmin = Boolean(data.isAdmin);
      state.currentUserId = data.currentUserId;

      statusEl.textContent =
        state.users.length === 0
          ? "No user records found."
          : `Showing ${state.users.length} user${state.users.length === 1 ? "" : "s"}.`;

      renderUsers();
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Unable to load users.";
      setFeedback(err.message, true);
    }
  }

  function renderUsers() {
    container.innerHTML = "";

    for (const user of state.users) {
      const userId = String(user._id);
      const roleName = getRoleName(user);

      const card = document.createElement("article");
      card.className = "user-card";
      card.dataset.userId = userId;

      const displayNameInput = document.createElement("input");
      displayNameInput.type = "text";
      displayNameInput.name = "displayName";
      displayNameInput.value = user.displayName || "";
      displayNameInput.setAttribute("aria-label", "Display Name");

      const usernameInput = document.createElement("input");
      usernameInput.type = "text";
      usernameInput.name = "username";
      usernameInput.value = user.username || "";
      usernameInput.setAttribute("aria-label", "Username");

      const emailInput = document.createElement("input");
      emailInput.type = "email";
      emailInput.name = "email";
      emailInput.value = user.email || "";
      emailInput.setAttribute("aria-label", "Email");

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.textContent = "Save Changes";
      saveBtn.addEventListener("click", async () => {
        setFeedback("");
        saveBtn.disabled = true;

        const body = {
          displayName: displayNameInput.value.trim(),
          username: usernameInput.value.trim(),
          email: emailInput.value.trim(),
        };

        if (state.isAdmin && roleSelect) {
          body.role = roleSelect.value;
        }

        try {
          const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(body),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || `Update failed (${res.status})`);
          }

          state.users = state.users.map((u) => (String(u._id) === userId ? data.user : u));
          renderUsers();
          setFeedback(`Updated user "${data.user.username}".`, false);
        } catch (err) {
          console.error(err);
          setFeedback(err.message, true);
        } finally {
          saveBtn.disabled = false;
        }
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.textContent = "Delete User";
      deleteBtn.addEventListener("click", async () => {
        setFeedback("");
        deleteBtn.disabled = true;

        try {
          const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
            method: "DELETE",
            headers: { Accept: "application/json" },
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || `Delete failed (${res.status})`);
          }

          if (data.selfDeleted) {
            window.location.href = "/login";
            return;
          }

          state.users = state.users.filter((u) => String(u._id) !== userId);
          statusEl.textContent = `Showing ${state.users.length} user${state.users.length === 1 ? "" : "s"}.`;
          renderUsers();
          setFeedback("User deleted.", false);
        } catch (err) {
          console.error(err);
          setFeedback(err.message, true);
          deleteBtn.disabled = false;
        }
      });

      card.append(displayNameInput, usernameInput, emailInput);

      let roleSelect = null;
      if (state.isAdmin) {
        roleSelect = document.createElement("select");
        roleSelect.setAttribute("aria-label", "Role");
        for (const r of ["user", "admin"]) {
          const opt = document.createElement("option");
          opt.value = r;
          opt.textContent = r;
          if (roleName === r) opt.selected = true;
          roleSelect.appendChild(opt);
        }
        card.appendChild(roleSelect);
      } else {
        const roleBadge = document.createElement("span");
        roleBadge.textContent = `Role: ${roleName}`;
        card.appendChild(roleBadge);
      }

      card.append(saveBtn, deleteBtn);
      container.appendChild(card);
    }
  }

  fetchAndRenderUsers();
});