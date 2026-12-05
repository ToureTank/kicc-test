const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { createSupabaseClient } = require("../supabase");
const { createAuthenticate } = require("../middleware/authenticate");
const { loadProfile } = require("../middleware/require-approved");

function createAuthRouter({ config, clientFactory = createSupabaseClient }) {
  const router = express.Router();
  const authenticate = createAuthenticate({ config, clientFactory });
  const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many sign-in requests. Please try again later." },
  });

  router.post("/signup", authRateLimit, async (req, res, next) => {
    if (!config.allowPublicSignup) {
      return res.status(403).json({ error: "Public sign-up is currently disabled." });
    }
    const { email, password, displayName } = req.body || {};
    if (
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128 ||
      typeof displayName !== "string" ||
      displayName.trim().length < 1 ||
      displayName.trim().length > 40
    ) {
      return res.status(400).json({ error: "Enter a valid email, a password of at least 8 characters, and a display name up to 40 characters." });
    }

    try {
      const response = await fetch(`${config.supabaseUrl}/auth/v1/signup`, {
        method: "POST",
        headers: {
          apikey: config.supabaseAnonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          data: { display_name: displayName.trim() },
        }),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        return res.status(response.status === 429 ? 429 : 400).json({
          error: "Sign-up could not be completed. Check your details or sign-in settings.",
        });
      }
      if (!result.access_token) {
        return res.status(202).json({
          message: "Check your email if confirmation is enabled. Your account will need administrator approval.",
        });
      }
      return res.status(201).json({
        session: {
          access_token: result.access_token,
          refresh_token: result.refresh_token,
          expires_in: result.expires_in,
        },
        message: "Account created. It is pending administrator approval.",
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/signin", authRateLimit, async (req, res, next) => {
    const { email, password } = req.body || {};
    if (
      typeof email !== "string" ||
      email.length > 254 ||
      typeof password !== "string" ||
      password.length < 1 ||
      password.length > 128
    ) {
      return res.status(400).json({ error: "Enter a valid email and password." });
    }

    try {
      const response = await fetch(`${config.supabaseUrl}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: config.supabaseAnonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email.trim(), password }),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.access_token) {
        return res.status(response.status === 429 ? 429 : 401).json({
          error: "Email or password is incorrect, or email confirmation is still required.",
        });
      }
      return res.json({
        session: {
          access_token: result.access_token,
          refresh_token: result.refresh_token,
          expires_in: result.expires_in,
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/refresh", authRateLimit, async (req, res, next) => {
    const { refreshToken } = req.body || {};
    if (typeof refreshToken !== "string" || refreshToken.length > 4096) {
      return res.status(400).json({ error: "A valid refresh token is required." });
    }

    try {
      const response = await fetch(`${config.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: {
          apikey: config.supabaseAnonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.access_token) {
        return res.status(401).json({ error: "Session expired. Please sign in again." });
      }
      return res.json({
        session: {
          access_token: result.access_token,
          refresh_token: result.refresh_token,
          expires_in: result.expires_in,
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/signout", authenticate, async (req, res) => {
    try {
      const response = await fetch(`${config.supabaseUrl}/auth/v1/logout`, {
        method: "POST",
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${req.accessToken}`,
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) {
        return res.status(502).json({ error: "Remote sign-out could not be completed." });
      }
    } catch {
      return res.status(502).json({ error: "Remote sign-out could not be confirmed." });
    }
    return res.status(204).end();
  });

  router.get("/me", authenticate, async (req, res, next) => {
    try {
      const profile = await loadProfile(req);
      return res.json({
        user: { id: req.user.id, email: req.user.email },
        profile,
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

module.exports = { createAuthRouter };
