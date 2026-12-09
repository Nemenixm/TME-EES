import { SHIPS } from "../config.js";
import { Router } from "express";
import { pool } from "../db.js";
import { requireRole } from "../middleware/auth.js";
import { ensureDailyPassword } from "../services/daily-password.js";
import { getMadridDate } from "../utils.js";
import { fields, filters, hourlySql, positive } from "../services/reporting.js";
import { buildWorkbook } from "../services/excel.js";

const router = Router();
router.use(requireRole("coordinator"));

router.get("/password", async (req, res, next) => {
  try {
    const daily = await ensureDailyPassword({ sendEmail: false });
    return res.json({
      date: getMadridDate(),
      code: daily.code,
      emailed: Boolean(daily.emailed_at),
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/summary", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         operation, ship,
         COUNT(*)::int AS records,
         COALESCE(SUM(without_sign), 0)::int AS without_sign,
         COALESCE(SUM(with_sign), 0)::int AS with_sign,
         COALESCE(SUM(special_sign), 0)::int AS special_sign,
         COALESCE(SUM(without_sign + with_sign + special_sign), 0)::int AS total
       FROM vehicle_records
       WHERE ${positive}
       GROUP BY operation, ship
       ORDER BY operation, ship`,
    );

    return res.json({ rows: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/records", async (req, res, next) => {
  try {
    const limit=15, page=Math.max(0,Math.min(100000,Math.trunc(Number(req.query.page))||0));
    const {where,values}=filters({...req.query,includeDeleted:true});
    const result=await pool.query(`SELECT ${fields}, (without_sign+with_sign+special_sign) AS total FROM vehicle_records WHERE ${where} ORDER BY created_at DESC,id DESC LIMIT 16 OFFSET $${values.length+1}`,[...values,page*limit]);
    return res.json({rows:result.rows.slice(0,limit),hasMore:result.rows.length>limit});
  } catch (error) {
    return next(error);
  }
});

router.get('/hourly',async(req,res,next)=>{try{res.json({rows:(await pool.query(hourlySql)).rows});}catch(e){next(e);}});
// Each edit/delete locks the affected row(s) and preserves before/after in the audit table.
async function transaction(fn){const c=await pool.connect();try{await c.query('BEGIN');const value=await fn(c);await c.query('COMMIT');return value;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
function invalid(message,status=400){const e=new Error(message);e.status=status;throw e;}
const safeRoute=fn=>async(req,res,next)=>{try{res.json(await fn(req));}catch(e){if(e.status)return res.status(e.status).json({error:e.message});next(e);}};
const audit=(c,a,b,action)=>c.query('INSERT INTO record_audit(record_id,action,before_data,after_data) VALUES($1,$2,$3::jsonb,$4::jsonb)',[a.id,action,JSON.stringify(a),JSON.stringify(b)]);
router.patch('/records/:id',safeRoute(req=>transaction(async c=>{
 if(!/^\d+$/.test(req.params.id))invalid('Registro inválido');
 const a=(await c.query('SELECT * FROM vehicle_records WHERE id=$1 FOR UPDATE',[req.params.id])).rows[0];if(!a||a.deleted_at)invalid('Registro no disponible',404);
 const {revision,withoutSign,withSign,specialSign,arrivalAt,countedAt,ship}=req.body;
 if(revision!==a.revision)invalid('El registro cambió mientras lo editabas. Cierra y vuelve a abrirlo.',409);
 if(![withoutSign,withSign,specialSign].every(n=>Number.isInteger(n)&&n>=0&&n<=9999)||a.operation==='embarque'&&(withoutSign||withSign))invalid('Contadores inválidos');
 const arrival=arrivalAt?new Date(arrivalAt):null, counted=new Date(countedAt||'');
 if(arrival&&!Number.isFinite(+arrival)||!Number.isFinite(+counted)||a.operation==='embarque'&&arrival||a.operation==='desembarque'&&!SHIPS.includes(ship)&&ship!==a.ship)invalid('Barco o fecha inválidos');
 if(a.shared&&(ship!==a.ship||+counted!==+new Date(a.counted_at)))invalid('No se puede cambiar el barco ni la franja de un conteo compartido');
 if(a.operation==='embarque'&&ship!==a.ship)invalid('Barco inválido para embarque');
 if(a.shared&&a.operation==='desembarque'&&a.finished_at&&!arrival)invalid('Un barco finalizado debe conservar su llegada');
 const b=(await c.query(`UPDATE vehicle_records SET without_sign=$2,with_sign=$3,special_sign=$4,arrival_at=$5,counted_at=$6,ship=$7,edited_at=NOW(),revision=revision+1,last_worker='Coordinador' WHERE id=$1 RETURNING *`,[a.id,withoutSign,withSign,specialSign,arrival,counted,ship])).rows[0];
 if(b.notification_id)await c.query('UPDATE coordinator_notifications SET arrival_at=$2 WHERE id=$1 AND ship=$3',[b.notification_id,arrival,b.ship]);
 await audit(c,a,b,'edit');return {ok:true,row:b};
})));
router.post('/records/delete',safeRoute(req=>transaction(async c=>{
 const ids=req.body.ids;if(!Array.isArray(ids)||!ids.length||ids.length>500||!ids.every(id=>/^\d+$/.test(String(id))))invalid('Selección no válida');
 const existing=(await c.query('SELECT * FROM vehicle_records WHERE id=ANY($1::bigint[]) AND deleted_at IS NULL ORDER BY id FOR UPDATE',[ids])).rows;
 if(existing.length!==new Set(ids.map(String)).size)invalid('Algún registro ya no está disponible. Actualiza la lista.',409);
 for(const a of existing){const b=(await c.query(`UPDATE vehicle_records SET deleted_at=NOW(),revision=revision+1,last_worker='Coordinador' WHERE id=$1 RETURNING *`,[a.id])).rows[0];await audit(c,a,b,'delete');}return {ok:true,count:existing.length};
})));
router.get("/export.xlsx", async (req, res, next) => {
  try {
    const workbook = await buildWorkbook();
    res.setHeader("Cache-Control", "no-store");
    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="registro-coches-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    );
    return res.send(Buffer.from(buffer));
  } catch (error) {
    return next(error);
  }
});

export default router;
