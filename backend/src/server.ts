import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import healthRoutes from "./routes/health";
import authRoutes from "./routes/auth";
import sharedRoutes from "./routes/shared";
import studentRoutes from "./routes/student";
import employerRoutes from "./routes/employer";
import facultyRoutes from "./routes/faculty";
import institutionRoutes from "./routes/institution";

const app = express();

// Trust proxy so Secure cookies work cleanly behind Render's TLS terminator
app.set("trust proxy", 1);

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server/health requests with no Origin header, plus configured Vercel/localhost origins
      if (!origin || env.frontendOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => {
  res.json({
    service: "NexusBridge Academia-Industry Portal API",
    health: "/api/health",
  });
});

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", sharedRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/employer", employerRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/institution", institutionRoutes);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled backend error:", err.message);
  res.status(500).json({ error: err.message || "Internal server error" });
});

app.listen(env.port, "0.0.0.0", () => {
  console.log(
    `NexusBridge Render API listening on port ${env.port} (${env.nodeEnv})`
  );
});
