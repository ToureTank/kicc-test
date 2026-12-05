const { loadProfile } = require("./require-approved");

async function requireAdmin(req, res, next) {
  try {
    const profile = req.profile || await loadProfile(req);
    if (!profile || profile.status !== "approved" || profile.role !== "admin") {
      return res.status(403).json({ error: "Administrator access is required.", code: "admin_required" });
    }
    req.profile = profile;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { requireAdmin };
