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

// Our S3 bucket address. Uploaded images (logos, banners) load from here.
const s3ImageOrigin = `https://${env.awsS3Bucket}.s3.${env.awsRegion}.amazonaws.com`;

const app = express();

// Render puts a proxy in front of us. We trust 1 hop so req.ip is the real
// user's IP (needed for rate limits) and secure cookies work.
app.set("trust proxy", 1);

// Security headers on every response. The CSP (rules for what the page may
// load) blocks outside images by default, so we allow our S3 bucket, plus
// data: and blob: for the image preview before upload.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:", "blob:", s3ImageOrigin],
      },
    },
  })
);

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
app.use("/api/events", eventRoutes);
app.use("/api/public/events", publicRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Any /api path that no route matched. This stays before the React pages,
// so a wrong API URL still gets a JSON 404 and not the HTML page.
app.use("/api", notFoundHandler);

// In production this one server also sends the built React app (D23).
// In development Vite (port 5173) does this job instead.
if (env.isProduction) {
  // We send the built files (JS, CSS, images) as they are.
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
