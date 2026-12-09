import { APP_NAME } from "@app/shared";
import { env } from "./config/env.js";
import { connectToDatabase } from "./config/db.js";
import app from "./app.js";

// We open the port only after the database is connected,
// so the server never accepts requests it cannot answer.
async function startServer() {
  try {
    await connectToDatabase(env.mongodbUri);
  } catch (error) {
    console.error("Could not connect to MongoDB:", error.message);
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`${APP_NAME} server running on http://localhost:${env.port}`);
  });
}

startServer();
