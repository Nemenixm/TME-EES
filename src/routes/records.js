import { Router } from "express";
import { pool } from "../db.js";
import { SHIPS } from "../config.js";
import { requireRole } from "../middleware/auth.js";
import { boundedDelta } from "../services/counting.js";
import { randomUUID } from "node:crypto";
import { isUuid } from "../utils.js";

const router = Router();

const worker=requireRole('worker');
const columns=['without_sign','with_sign','special_sign'];
const idOK=v=>/^\d+$/.test(String(v));
function fail(status,message){const e=new Error(message);e.status=status;throw e;}
async function tx(fn){const c=await pool.connect();try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
const route=fn=>async(req,res,next)=>{try{res.json(await fn(req));}catch(e){if(e.status)return res.status(e.status).json({error:e.message});next(e);}};
const hour=()=>new Date(Math.floor(Date.now()/3600000)*3600000).toISOString();
const lockRow=async(c,id)=>{if(!idOK(id))fail(400,'Registro inválido');const r=(await c.query('SELECT * FROM vehicle_records WHERE id=$1 AND shared FOR UPDATE',[id])).rows[0];if(!r)fail(404,'Conteo no encontrado');return r;};
function open(r){if(r.deleted_at||r.finished_at)fail(409,'Conteo cerrado o eliminado por el coordinador');}
async function create(c,operation,ship,who,notice=null){
 // Serialize creation of the same voyage/hour, including concurrent worker joins.
 const bucket=hour(),key=operation==='embarque'?bucket:ship;
 await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',['ees25:'+key]);
 let r=(await c.query(`SELECT * FROM vehicle_records WHERE shared AND deleted_at IS NULL AND operation=$1 AND (($1='embarque' AND counted_at=$2::timestamptz) OR ($1='desembarque' AND ship=$3 AND finished_at IS NULL)) FOR UPDATE`,[operation,bucket,ship])).rows[0];
 if(!notice&&operation==='desembarque'&&!r?.notification_id){const pending=(await c.query('SELECT id FROM coordinator_notifications WHERE ship=$1 AND acknowledged_at IS NULL ORDER BY id LIMIT 2',[ship])).rows;if(pending.length===1)notice=pending[0].id;}
 if(notice){const n=(await c.query('SELECT * FROM coordinator_notifications WHERE id=$1 AND ship=$2 AND acknowledged_at IS NULL FOR UPDATE',[notice,ship])).rows[0];if(!n)fail(409,'Aviso ya realizado o no válido');if(r?.notification_id&&String(r.notification_id)!==String(notice))fail(409,'Ya hay otra llegada activa de este barco. Finalízala primero.');}
 if(r){if(notice&&!r.notification_id)r=(await c.query('UPDATE vehicle_records SET notification_id=$2,revision=revision+1 WHERE id=$1 RETURNING *',[r.id,notice])).rows[0];return r;}
 return (await c.query(`INSERT INTO vehicle_records(submission_id,worker_name,ship,operation,counted_at,revision,shared,notification_id,last_worker) VALUES($1,$2,$3,$4,$5,1,true,$6,$2) RETURNING *`,[randomUUID(),who,ship,operation,operation==='embarque'?bucket:new Date(),notice])).rows[0];
}
router.get('/live',worker,route(async()=>({rows:(await pool.query(`SELECT * FROM vehicle_records WHERE shared AND deleted_at IS NULL AND ((operation='desembarque' AND (finished_at IS NULL OR finished_at>NOW()-INTERVAL '24 hours')) OR (operation='embarque' AND counted_at>NOW()-INTERVAL '48 hours')) ORDER BY counted_at DESC`)).rows, bucket:hour(),now:new Date().toISOString()})));
router.post('/live/open',worker,route(req=>{const {operation,ship,noticeId}=req.body;if(!['embarque','desembarque'].includes(operation)||operation==='desembarque'&&!SHIPS.includes(ship)||noticeId&&(!idOK(noticeId)||operation!=='desembarque'))fail(400,'Operación o barco inválido');return tx(async c=>({row:await create(c,operation,operation==='embarque'?'Embarque':ship,req.session.workerName,noticeId||null)}));}));
router.post('/live/:id/delta',worker,route(req=>tx(async c=>{
 const {eventId,category,delta}=req.body;if(!isUuid(eventId)||!columns.includes(category)||![-1,1].includes(delta))fail(400,'Pulsación inválida');
 const r=await lockRow(c,req.params.id);
 const old=(await c.query('SELECT * FROM count_events WHERE event_id=$1',[eventId])).rows[0];if(old){if(String(old.record_id)!==String(r.id)||old.category!==category||old.delta!==delta)fail(409,'Identificador repetido');return {row:r,duplicate:true};}
 open(r);if(r.operation==='embarque'&&category!=='special_sign'||r.operation==='desembarque'&&!r.arrival_at)fail(409,'Marca la llegada antes de contar');
 const actual=boundedDelta(r[category],delta);
 await c.query('INSERT INTO count_events(event_id,record_id,worker_name,category,delta) VALUES($1,$2,$3,$4,$5)',[eventId,r.id,req.session.workerName,category,delta]);
 const row=(await c.query(`UPDATE vehicle_records SET ${category}=${category}+$2,revision=revision+1,last_worker=$3 WHERE id=$1 RETURNING *`,[r.id,actual,req.session.workerName])).rows[0];return {row};
})));
router.patch('/live/:id/arrival',worker,route(req=>tx(async c=>{const r=await lockRow(c,req.params.id);open(r);const at=new Date(req.body.arrivalAt||'');if(r.operation!=='desembarque'||!Number.isFinite(+at))fail(400,'Hora inválida');if(req.body.revision!==r.revision)fail(409,'El conteo ha cambiado. Revisa la hora e inténtalo otra vez.');const row=(await c.query('UPDATE vehicle_records SET arrival_at=$2,revision=revision+1,last_worker=$3 WHERE id=$1 RETURNING *',[r.id,at,req.session.workerName])).rows[0];return {row};})));
router.post('/live/:id/finish',worker,route(req=>tx(async c=>{const r=await lockRow(c,req.params.id);if(r.finished_at&&!r.deleted_at)return {row:r};open(r);if(r.operation!=='desembarque'||!r.arrival_at)fail(409,'Indica la llegada primero');if(req.body.revision!==r.revision)fail(409,'El conteo ha cambiado. Revisa el total antes de finalizar.');const row=(await c.query('UPDATE vehicle_records SET finished_at=NOW(),revision=revision+1,last_worker=$2 WHERE id=$1 RETURNING *',[r.id,req.session.workerName])).rows[0];if(r.notification_id)await c.query('UPDATE coordinator_notifications SET acknowledged_at=NOW(),acknowledged_by=$2,arrival_at=$3 WHERE id=$1 AND acknowledged_at IS NULL',[r.notification_id,req.session.workerName,r.arrival_at]);return {row};})));
// Old clients cannot silently overwrite authoritative shared counts.
router.post('/',worker,(req,res)=>res.status(409).json({error:'Actualiza la página a la versión 2.5'}));
router.put('/snapshot',worker,(req,res)=>res.status(409).json({error:'Actualiza la página a la versión 2.5. Conserva los pendientes de la versión antigua.'}));
export default router;
