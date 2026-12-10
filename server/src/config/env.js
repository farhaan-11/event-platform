// We read all settings from process.env in one place.
// Locally they come from server/.env; on Render they come from the dashboard.

// We stop the server at start if any of these are missing.
const requiredNames = [
  "MONGODB_URI",
  "JWT_SECRET",
  "AWS_REGION",
  "AWS_S3_BUCKET",
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
];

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

// We stop in production if the secret is short, because a short secret can be guessed.
if (nodeEnv === "production" && process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters in production.");
  process.exit(1);
}

export const env = {
  nodeEnv: nodeEnv,
  isProduction: nodeEnv === "production",
  port: Number(process.env.PORT) || 5000,
  appUrl: process.env.APP_URL || "http://localhost:5173",
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  awsRegion: process.env.AWS_REGION,
  awsS3Bucket: process.env.AWS_S3_BUCKET,
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  // Email (Brevo). All three are optional. The email service checks that they
  // are all set before it sends, and silently skips otherwise (so a dev with
  // no key can still run registrations locally).
  emailApiKey: process.env.EMAIL_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "",
  emailFromName: process.env.EMAIL_FROM_NAME || "Event Platform",
};
