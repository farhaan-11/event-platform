import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { isDatabaseConnected } from "./config/db.js";
import { sendSuccess } from "./utils/response.js";
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import uploadRoutes from "./routes/upload.routes.js";

const app = express();

// Render puts a proxy in front of us. We trust 1 hop so req.ip is the real
// user's IP (needed for rate limits) and secure cookies work.
app.set("trust proxy", 1);

// Security headers on every response.
app.use(helmet());

// We read JSON bodies, and refuse very large ones.
app.use(express.json({ limit: "100kb" }));

// We read the login cookie ("token") from req.cookies.
app.use(cookieParser());

// A quick check that the server and database are up.
app.get("/api/health", (req, res) => {
  sendSuccess(res, {
    status: "ok",
    database: isDatabaseConnected() ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/uploads", uploadRoutes);

// More feature routes (events …) get added here in later chunks.

// Any /api path that no route matched.
app.use("/api", notFoundHandler);

// Must stay last: it catches errors from everything above.
app.use(errorHandler);

export default app;
