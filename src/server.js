require("dotenv").config();

const { loadConfig } = require("./config");
const { createApp } = require("./app");

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const app = createApp({ config });
const server = app.listen(config.port, "0.0.0.0", () => {
  console.log(`ohanasikagawa listening on 0.0.0.0:${config.port}`);
});

function shutDown(signal) {
  server.close((error) => {
    if (error) {
      console.error("Server shutdown failed.");
      process.exit(1);
    }
    console.log(`Server stopped (${signal}).`);
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutDown("SIGTERM"));
process.on("SIGINT", () => shutDown("SIGINT"));
