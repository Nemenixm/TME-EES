import express from "express";
import cookieParser from "cookie-parser";
import cron from "node-cron";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { config } from "./config.js";
import { pool } from "./db.js";
import authRoutes from "./routes/auth.js";
import recordsRoutes from "./routes/records.js";
import coordinatorRoutes from "./routes/coordinator.js";
import trackingRoutes from "./routes/tracking.js";
import notificationsRoutes from "./routes/notifications.js";
import { removeExpiredNotifications } from "./services/notifications.js";
import { ensureDailyPassword } from "./services/daily-password.js";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);
const publicDirectory = path.join(currentDirectory, "..", "public");

const app = express();

if (config.nodeEnv === "production") {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());

app.get("/health", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

app.use("/api", (req,res,next)=>{res.setHeader("Cache-Control","no-store");next();});
app.use("/api/auth", authRoutes);
app.use("/api/records", recordsRoutes);
app.use("/api/coordinator", coordinatorRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/tracking", trackingRoutes);

app.get("/registro", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(publicDirectory, "register.html"));
});

app.get("/coordinador", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(publicDirectory, "coordinator.html"));
});

// Public installation pages: no credentials or operational data are distributed.
for (const [route, file] of Object.entries({
  '/descargar': 'descargar.html',
  '/descargar/trabajador': 'instalar-trabajador.html',
  '/descargar/coordinador': 'instalar-coordinador.html',
})) {
  app.get(route, (req,res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(path.join(publicDirectory,file));
  });
}
app.use(express.static(publicDirectory, {setHeaders(res,file){
  if (file.endsWith('.html') || file.endsWith('.webmanifest') || file.endsWith('/sw.js') || file.endsWith('\\sw.js')) res.setHeader('Cache-Control','no-store');
  if (file.endsWith('.webmanifest')) res.type('application/manifest+json');
}}));

app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  return res.status(500).json({ error: "Error interno del servidor" });
});

async function start() {
  await pool.query("SELECT 1");
  await ensureDailyPassword({ sendEmail: true });
  await removeExpiredNotifications();

  cron.schedule(
    "30 5 * * *",
    () => ensureDailyPassword({ sendEmail: true }),
    { timezone: "Europe/Madrid" },
  );

  cron.schedule(
    "5 * * * *",
    () => ensureDailyPassword({ sendEmail: true }),
    { timezone: "Europe/Madrid" },
  );

  cron.schedule(
    "10 * * * *",
    () => {
      removeExpiredNotifications().catch((error) => {
        console.error("No se pudieron limpiar las notificaciones caducadas:", error);
      });
    },
    { timezone: "Europe/Madrid" },
  );

  app.listen(config.port, () => {
    console.log(`Registro EES v2.6.2 · Aplicación disponible en http://localhost:${config.port}`);
    console.log(`Página de instalación: http://localhost:${config.port}/descargar`);
    console.log(`Panel coordinador: http://localhost:${config.port}/coordinador`);
  });
}

start().catch((error) => {
  console.error("No se pudo iniciar la aplicación:", error);
  process.exit(1);
});
