const { createSupabaseClient } = require("../supabase");

function createAuthenticate({ config, clientFactory = createSupabaseClient }) {
  return async function authenticate(req, res, next) {
    const header = req.get("authorization") || "";
    const match = header.match(/^Bearer\s+(\S+)$/i);
    if (!match) {
      return res.status(401).json({ error: "Sign in is required.", code: "unauthorized" });
    }

    try {
      const accessToken = match[1];
      const authClient = clientFactory(config);
      const { data, error } = await authClient.auth.getUser(accessToken);

      if (error || !data.user) {
        return res.status(401).json({ error: "Your session is invalid or expired. Please sign in again.", code: "invalid_session" });
      }

      req.user = data.user;
      req.accessToken = accessToken;
      req.supabase = clientFactory(config, accessToken);
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { createAuthenticate };
