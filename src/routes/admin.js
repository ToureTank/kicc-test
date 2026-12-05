const express = require("express");
const { requireApproved } = require("../middleware/require-approved");
const { requireAdmin } = require("../middleware/require-admin");

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_STATUSES = new Set(["pending", "approved", "disabled"]);

function createAdminRouter() {
  const router = express.Router();
  router.use(requireApproved, requireAdmin);

  router.get("/profiles", async (req, res, next) => {
    try {
      const [profilesResult, accessResult] = await Promise.all([
        req.supabase
        .from("profiles")
          .select("id, display_name, created_at")
          .order("created_at", { ascending: true }),
        req.supabase
          .from("account_access")
          .select("id, role, status, created_at")
          .order("created_at", { ascending: true }),
      ]);

      if (profilesResult.error || accessResult.error) {
        const failure = new Error("Accounts could not be loaded.");
        failure.status = 502;
        throw failure;
      }
      const accessById = new Map(accessResult.data.map((access) => [access.id, access]));
      const profiles = profilesResult.data.map((profile) => ({
        ...profile,
        ...(accessById.get(profile.id) || {}),
      }));
      return res.json({ profiles });
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/profiles/:id/status", async (req, res, next) => {
    const { status } = req.body || {};
    if (!UUID_PATTERN.test(req.params.id) || !ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({ error: "Account or status is invalid." });
    }
    try {
      const { data, error } = await req.supabase
        .from("account_access")
        .update({ status })
        .eq("id", req.params.id)
        .select("id, role, status, created_at")
        .maybeSingle();

      if (error) {
        const failure = new Error("Account status could not be changed.");
        failure.status = 502;
        throw failure;
      }
      if (!data) {
        return res.status(404).json({ error: "Account not found or permission denied." });
      }
      const { data: profile, error: profileError } = await req.supabase
        .from("profiles")
        .select("id, display_name")
        .eq("id", req.params.id)
        .maybeSingle();
      if (profileError) {
        const failure = new Error("Account status changed, but account details could not be loaded.");
        failure.status = 502;
        throw failure;
      }
      return res.json({ profile: { ...profile, ...data } });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

module.exports = { createAdminRouter };
