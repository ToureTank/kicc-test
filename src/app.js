const path = require("node:path");
const express = require("express");
const helmet = require("helmet");
const { createAuthRouter } = require("./routes/auth");
const { createPostsRouter } = require("./routes/posts");
const { createAdminRouter } = require("./routes/admin");
const { createAuthenticate } = require("./middleware/authenticate");

function createApp({ config, clientFactory }) {
  const app = express();
  const authenticate = createAuthenticate({ config, clientFactory });
  const publicDirectory = path.join(__dirname, "..", "public");

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        ...(config.nodeEnv === "production" ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    referrerPolicy: { policy: "no-referrer" },
  }));
  app.use(express.json({ limit: "16kb", strict: true }));

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/config", (_req, res) => {
    res.set("Cache-Control", "no-store");
    return res.json({ appName: "ohanasikagawa", signupEnabled: config.allowPublicSignup });
  });

  app.use("/api/auth", createAuthRouter({ config, clientFactory }));
  app.use("/api/posts", authenticate, createPostsRouter());
  app.use("/api/admin", authenticate, createAdminRouter());

  app.use(express.static(publicDirectory, {
    index: "index.html",
    fallthrough: true,
    maxAge: config.nodeEnv === "production" ? "1h" : 0,
  }));

  app.use("/api", (_req, res) => res.status(404).json({ error: "API route not found." }));
  app.use((error, _req, res, _next) => {
    const status = Number.isInteger(error.status) && error.status >= 400 && error.status <= 599
      ? error.status
      : 500;
    if (status === 500) {
      console.error("Unhandled request error:", error.message);
    }
    return res.status(status).json({
      error: status === 500 ? "An unexpected server error occurred." : error.message,
    });
  });

  return app;
}

module.exports = { createApp };
