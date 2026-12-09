import { Router } from "express";
import { pool } from "../db.js";
import { SHIPS } from "../config.js";
import { requireAnyRole, requireRole } from "../middleware/auth.js";
import { removeExpiredNotifications } from "../services/notifications.js";

const router = Router();

function parseCount(value) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 9999) {
    return null;
  }
  return number;
}

function cleanComment(value) {
  return String(value || "")
    .replace(/[<>]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, 500);
}

router.get("/", requireAnyRole("worker", "coordinator"), async (req, res, next) => {
  try {
    await removeExpiredNotifications();

    const result = await pool.query(
      `SELECT
         id,
         ship,
         passenger_count, vehicle_count,
         truck_count,
         comment,
         created_at,
         expires_at,
         acknowledged_at,
         acknowledged_by,
         COALESCE(arrival_at, (SELECT MIN(v.arrival_at) FROM vehicle_records v WHERE v.notification_id = coordinator_notifications.id AND v.deleted_at IS NULL)) AS arrival_at
       FROM coordinator_notifications
       WHERE ($1::boolean OR acknowledged_at IS NULL)
       ORDER BY created_at DESC`,
      [req.session.role === "coordinator"],
    );

    return res.json({ rows: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.post("/", requireRole("coordinator"), async (req, res, next) => {
  try {
    const ship = String(req.body.ship || "");
    const passengerCount = parseCount(req.body.passengerCount);
    const vehicleCount = parseCount(req.body.vehicleCount);
    const truckCount = parseCount(req.body.truckCount);
    const comment = cleanComment(req.body.comment);

    if (!SHIPS.includes(ship)) {
      return res.status(400).json({ error: "Compañía no válida" });
    }

    if (passengerCount === null || vehicleCount === null || truckCount === null) {
      return res.status(400).json({
        error: "Vehículos y camiones deben ser números enteros entre 0 y 9999",
      });
    }

    if (passengerCount === 0 && vehicleCount === 0 && truckCount === 0) {
      return res.status(400).json({
        error: "Indica al menos un vehículo o un camión",
      });
    }

    const result = await pool.query(
      `INSERT INTO coordinator_notifications
        (ship, passenger_count, vehicle_count, truck_count, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id,
         ship,
         passenger_count, vehicle_count,
         truck_count,
         comment,
         created_at,
         expires_at,
         acknowledged_at,
         acknowledged_by`,
      [ship, passengerCount, vehicleCount, truckCount, comment],
    );

    return res.status(201).json({ ok: true, notification: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id/acknowledge", requireRole("worker"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Notificación no válida" });
    }

    const raw = req.body?.arrivalAt;
    const arrival = raw ? new Date(raw) : null;
    if (!arrival || !Number.isFinite(+arrival)) return res.status(400).json({error: 'Indica la hora real de llegada del barco'});
    await removeExpiredNotifications();
    const client=await pool.connect();
    let result;
    try {
      await client.query('BEGIN');
      await client.query('SELECT id FROM coordinator_notifications WHERE id=$1 FOR UPDATE',[id]);
      if ((await client.query("SELECT id FROM vehicle_records WHERE shared AND notification_id=$1 AND finished_at IS NULL AND deleted_at IS NULL",[id])).rowCount) {
        await client.query('ROLLBACK');
        return res.status(409).json({error:"Finaliza el conteo compartido antes de marcar este aviso"});
      }
      result = await client.query(
        `UPDATE coordinator_notifications SET acknowledged_at=COALESCE(acknowledged_at,NOW()), acknowledged_by=COALESCE(acknowledged_by,$2), arrival_at=COALESCE(arrival_at,$3) WHERE id=$1 RETURNING *`,[id,req.session.workerName,arrival]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }

    if (!result.rows[0]) {
      return res.status(404).json({
        error: "La notificación no existe o ya ha caducado",
      });
    }

    return res.json({ ok: true, notification: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

export default router;
