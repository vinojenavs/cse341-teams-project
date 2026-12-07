function getSessionUser(req) {
  return req.session && req.session.user ? req.session.user : null;
}

export function requireApiLogin(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized: authentication required." });
  }
  req.user = user;
  return next();
}

export function requirePageLogin(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    return res.redirect("/login");
  }
  req.user = user;
  return next();
}

export function requireApiRole(requiredRole) {
  const expected = String(requiredRole).toLowerCase();
  return (req, res, next) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Unauthorized: authentication required." });
    }
    const currentRole = String(user.role || "").toLowerCase();
    if (currentRole !== expected) {
      return res.status(403).json({ error: "Forbidden: insufficient role permissions." });
    }
    req.user = user;
    return next();
  };
}

export function requirePageRole(requiredRole) {
  const expected = String(requiredRole).toLowerCase();
  return (req, res, next) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.redirect("/login");
    }
    const currentRole = String(user.role || "").toLowerCase();
    if (currentRole !== expected) {
      return res.status(403).render("403", {
        message: "You do not have permission to access this page.",
      });
    }
    req.user = user;
    return next();
  };
}