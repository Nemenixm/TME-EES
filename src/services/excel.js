import ExcelJS from 'exceljs';
import {pool} from '../db.js';
import {SHIPS} from '../config.js';
import {rankShips} from './counting.js';
import {fields, hourlySql} from './reporting.js';
import {day,time,detailHeaders,record,summaryHeaders,summaryRows} from './excel-data.js';
import {addStatisticsCharts} from './excel-charts.js';
export async function buildWorkbook(){
 const [r,n,h,audit]=await Promise.all([pool.query(`SELECT ${fields} FROM vehicle_records WHERE shared OR deleted_at IS NOT NULL OR edited_at IS NOT NULL OR (without_sign+with_sign+special_sign)>0 ORDER BY created_at DESC`),pool.query(`SELECT *,to_char(COALESCE(arrival_at,(SELECT MIN(v.arrival_at) FROM vehicle_records v WHERE v.notification_id=coordinator_notifications.id AND v.deleted_at IS NULL)) AT TIME ZONE 'Europe/Madrid','YYYY-MM-DD') AS arrival_day,to_char(COALESCE(arrival_at,(SELECT MIN(v.arrival_at) FROM vehicle_records v WHERE v.notification_id=coordinator_notifications.id AND v.deleted_at IS NULL)) AT TIME ZONE 'Europe/Madrid','HH24:MI') AS arrival_time,to_char(created_at AT TIME ZONE 'Europe/Madrid','YYYY-MM-DD') AS sent_day,to_char(created_at AT TIME ZONE 'Europe/Madrid','HH24:MI') AS sent_time,to_char(acknowledged_at AT TIME ZONE 'Europe/Madrid','YYYY-MM-DD') AS done_day,to_char(acknowledged_at AT TIME ZONE 'Europe/Madrid','HH24:MI') AS done_time FROM coordinator_notifications ORDER BY created_at DESC`),pool.query(hourlySql),pool.query("SELECT * FROM record_audit ORDER BY id DESC")]);
 const w=new ExcelJS.Workbook();w.creator='Registro EES';
 function sheet(name,heads,data,dateCols=[],timeCols=[]){const s=w.addWorksheet(name);s.addRow(heads);data.forEach(row=>s.addRow(row));s.columns.forEach((c,i)=>c.width=Math.max(16,Math.min(42,heads[i].length+5)));for(const col of dateCols)s.getColumn(col).numFmt='dd/mm/yyyy';for(const col of timeCols)s.getColumn(col).numFmt='hh:mm';s.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};s.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFC54A0B'}};s.views=[{state:'frozen',ySplit:1}];s.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,s.rowCount),column:heads.length}};return s;}
 const heads=detailHeaders;
 sheet('Resumen',summaryHeaders,summaryRows(r.rows),[1,4],[5]);
 sheet('Embarque por hora',['Día','Hora de inicio','Hora de fin','EES'],h.rows.map(x=>[day(x.day),time(x.hour),(time(x.hour)+1/24)%1,x.ees]),[1],[2,3]);
 const detail=(name,rows)=>{const s=sheet(name,heads,rows.map(record),[5],[6]);s.getColumn(2).width=26;s.getColumn(4).width=26;for(const [i,x] of rows.entries()){const row=s.getRow(i+2);if(x.deleted_at||x.edited_at)row.eachCell({includeEmpty:true},c=>c.fill={type:'pattern',pattern:'solid',fgColor:{argb:x.deleted_at?'FFFFE0E0':'FFDDEEFF'}});for(const [j,key] of ['without_sign','with_sign','special_sign','total'].entries())row.getCell(24+j).value=x.deleted_at?0:key==='total'?x.without_sign+x.with_sign+x.special_sign:x[key];}for(let i=24;i<=27;i++)s.getColumn(i).hidden=true;s.getColumn(11).numFmt='dd/mm/yyyy hh:mm';s.getColumn(12).numFmt='dd/mm/yyyy hh:mm';return s;};
 detail('Todos los registros',r.rows);detail('Desembarque',r.rows.filter(x=>x.operation==='desembarque'));
 for(const ship of SHIPS){const s=detail(ship,r.rows.filter(x=>x.operation==='desembarque'&&x.ship===ship));const end=Math.max(2,s.rowCount);s.getCell('N1').value='Totales visibles (vigentes)';for(const [i,label,col] of [[2,'Sin cartel','X'],[3,'Con cartel','Y'],[4,'EES','Z'],[5,'Total','AA']]){s.getCell('N'+i).value=label;s.getCell('O'+i).value={formula:`SUBTOTAL(109,${col}2:${col}${end})`};}s.getColumn('N').width=29;s.getColumn('O').width=16;}
 sheet('Avisos',['ID','Barco','Pasajeros','Vehículos','Camiones','Observación','Día de envío','Hora de envío','Día de llegada','Hora de llegada','Estado','Día realizado','Hora realizado','Trabajador'],n.rows.map(x=>[String(x.id),x.ship,x.passenger_count,x.vehicle_count,x.truck_count,x.comment,day(x.sent_day),time(x.sent_time),day(x.arrival_day),time(x.arrival_time),x.acknowledged_at?'Realizado':'Activo',day(x.done_day),time(x.done_time),x.acknowledged_by||'']),[7,9,12],[8,10,13]);
 sheet('Historial de cambios',['ID cambio','Registro','Acción','Fecha','Antes (JSON)','Después (JSON)'],audit.rows.map(x=>[String(x.id),String(x.record_id),x.action==='edit'?'Edición':'Eliminación',new Date(x.created_at),JSON.stringify(x.before_data),JSON.stringify(x.after_data)]));
 const charts=[];
 for(const [name,key] of [['Estadística EES','special_sign'],['Estadística sin cartel','without_sign'],['Estadística con cartel','with_sign']]){
  const data=rankShips(r.rows,SHIPS,key);const ss=sheet(name,['Puesto','Barco','Vehículos','Registros','Clasificación'],data);ss.getColumn(2).width=26;ss.getColumn(5).width=24;ss.getCell('A12').value='Sin registros = sin datos; no se incluye en máximos ni mínimos.';ss.mergeCells('A12:E12');ss.getCell('A12').font={italic:true,color:{argb:'FF666666'}};charts.push({sheetId:ss.id,name,rows:data});
 }

 return {workbook:w,charts};
}

export async function buildExportBuffer(){const {workbook,charts}=await buildWorkbook();return addStatisticsCharts(await workbook.xlsx.writeBuffer(),charts);}
