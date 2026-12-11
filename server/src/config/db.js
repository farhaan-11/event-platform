import mongoose from "mongoose";

export async function connectToDatabase(mongodbUri) {
  await mongoose.connect(mongodbUri);
  console.log(`Connected to MongoDB (database: ${mongoose.connection.name})`);
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
