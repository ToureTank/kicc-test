async function loadProfile(req) {
  const [profileResult, accessResult] = await Promise.all([
    req.supabase
    .from("profiles")
      .select("id, display_name, created_at")
      .eq("id", req.user.id)
      .maybeSingle(),
    req.supabase
      .from("account_access")
      .select("id, role, status")
      .eq("id", req.user.id)
      .maybeSingle(),
  ]);

  if (profileResult.error || accessResult.error) {
    const failure = new Error("Could not verify account access.");
    failure.status = 502;
    throw failure;
  }

  req.profile = profileResult.data && accessResult.data
    ? { ...profileResult.data, ...accessResult.data }
    : null;
  return req.profile;
}

async function requireApproved(req, res, next) {
  try {
    const profile = await loadProfile(req);
    if (!profile || profile.status !== "approved") {
      return res.status(403).json({
        error: profile && profile.status === "disabled"
          ? "This account has been disabled."
          : "Your account is waiting for administrator approval.",
        code: profile && profile.status === "disabled" ? "account_disabled" : "approval_pending",
      });
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { loadProfile, requireApproved };
