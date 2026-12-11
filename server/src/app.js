import path from "node:path";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { isDatabaseConnected } from "./config/db.js";
import { sendSuccess } from "./utils/response.js";
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import eventRoutes from "./routes/event.routes.js";
import publicRoutes from "./routes/public.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";

// The folder Vite builds the React app into (npm run build).
const clientBuildFolder = path.join(import.meta.dirname, "../../client/dist");

// S3 bucket address, uploaded images load from here
const s3ImageOrigin = `https://${env.awsS3Bucket}.s3.${env.awsRegion}.amazonaws.com`;

const app = express();


app.set("trust proxy", 1);


app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:", "blob:", s3ImageOrigin],
      },
    },
  })
);


app.use(express.json({ limit: "100kb" }));


app.use(cookieParser());


app.get("/api/health", (req, res) => {
  sendSuccess(res, {
    status: "ok",
    database: isDatabaseConnected() ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/public/events", publicRoutes);
app.use("/api/dashboard", dashboardRoutes);


app.use("/api", notFoundHandler);


if (env.isProduction) {
  //  send the built files (JS, CSS, images) as they are.
  app.use(express.static(clientBuildFolder));

  // Any other URL (like /dashboard) gets index.html, so a page refresh works.
  // React Router then shows the right page in the browser.
  app.get("/{*splat}", (req, res) => {
    res.sendFile(path.join(clientBuildFolder, "index.html"));
  });
}

// Must stay last: it catches errors from everything above.
app.use(errorHandler);

export default app;
