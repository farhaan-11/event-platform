import mongoose from "mongoose";

// We connect once at startup. If this fails, index.js stops the server.
export async function connectToDatabase(mongodbUri) {
  await mongoose.connect(mongodbUri);
  console.log(`Connected to MongoDB (database: ${mongoose.connection.name})`);
}

export function isDatabaseConnected() {
  // readyState 1 means "connected" in Mongoose.
  return mongoose.connection.readyState === 1;
}
