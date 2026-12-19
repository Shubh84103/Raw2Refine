import dotenv from "dotenv";
dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  frontendOrigins: (
    process.env.FRONTEND_ORIGINS || "http://localhost:3000"
  )
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  cookieDomain: process.env.COOKIE_DOMAIN?.trim() || undefined,
  jwtSecret:
    process.env.JWT_SECRET ||
    "fallback-dev-only-secret-please-set-jwt-secret-env-var",
  storageProvider:
    process.env.STORAGE_PROVIDER === "supabase" ? "supabase" : ("local" as const),
  localUploadDir: process.env.LOCAL_UPLOAD_DIR || "./uploads",
  supabaseUrl: process.env.SUPABASE_URL || "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  supabaseStorageBucket:
    process.env.SUPABASE_STORAGE_BUCKET || "portal-documents",
};
