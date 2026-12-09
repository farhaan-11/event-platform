// We read all settings from process.env in one place.
// Locally they come from server/.env; on Render they come from the dashboard.

// We stop the server at start if any of these are missing.
const requiredNames = ["MONGODB_URI", "JWT_SECRET"];

function checkRequiredVariables() {
  const missingNames = [];

  for (const name of requiredNames) {
    if (!process.env[name]) {
      missingNames.push(name);
    }
  }

  if (missingNames.length > 0) {
    console.error(`Missing env variable(s): ${missingNames.join(", ")}`);
    console.error("Copy server/.env.example to server/.env and fill them in.");
    process.exit(1);
  }
}

checkRequiredVariables();

const nodeEnv = process.env.NODE_ENV || "development";

export const env = {
  nodeEnv: nodeEnv,
  isProduction: nodeEnv === "production",
  port: Number(process.env.PORT) || 5000,
  appUrl: process.env.APP_URL || "http://localhost:5173",
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
};
