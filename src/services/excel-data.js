// Excel-native date serial and time fraction, independently filterable.
export const day=v=>v?Date.parse(v+'T00:00:00Z')/86400000+25569:null;
export const time=v=>{if(!v)return null;const [h,m,s=0]=v.split(':').map(Number);return (h*3600+m*60+s)/86400;};
export const detailHeaders=['ID','Trabajador','Operación','Barco','Día de llegada','Hora de llegada','Sin cartel','Con cartel','EES','Total','Modificado','Eliminado'];
export const record=x=>[String(x.id),x.worker_name,x.operation,x.ship,day(x.arrival_day),time(x.arrival_time),x.without_sign,x.with_sign,x.special_sign,x.without_sign+x.with_sign+x.special_sign,x.edited_at?new Date(x.edited_at):null,x.deleted_at?new Date(x.deleted_at):null];
export const summaryHeaders=['Día del conteo','Operación','Barco','Día de llegada','Hora de llegada','Sin cartel','Con cartel','EES','Total','Registros'];
export function summaryRows(rows){
 const totals=new Map();
 for(const x of rows){
  if(x.deleted_at||x.without_sign+x.with_sign+x.special_sign<=0)continue;
  // Do not merge distinct arrivals merely because they share the same ship and day.
  // If arrival is not known, keep disembarkation rows separate; never substitute send/count time.
  const arrivalKey=x.operation==='desembarque'?(x.arrival_at?new Date(x.arrival_at).toISOString():x.arrival_day&&x.arrival_time?`${x.arrival_day}T${x.arrival_time}`:`unknown:${x.id}`):'';
  const key=JSON.stringify([x.count_day,x.operation,x.ship,arrivalKey]);
  const a=totals.get(key)||[day(x.count_day),x.operation,x.ship,day(x.arrival_day),time(x.arrival_time),0,0,0,0,0];
  a[5]+=x.without_sign;a[6]+=x.with_sign;a[7]+=x.special_sign;a[8]+=x.without_sign+x.with_sign+x.special_sign;a[9]++;totals.set(key,a);
 }
 return [...totals.values()];
}
