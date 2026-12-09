// Reporting uses civil dates in peninsular Spain, not the password's 05:30 cut-off.
export const positive = 'deleted_at IS NULL AND (without_sign + with_sign + special_sign) > 0';
const local = column => `(${column} AT TIME ZONE 'Europe/Madrid')`;
export const fields = `*, to_char(${local('arrival_at')},'YYYY-MM-DD') AS arrival_day, to_char(${local('arrival_at')},'HH24:MI') AS arrival_time, to_char(${local('counted_at')},'YYYY-MM-DD') AS count_day, to_char(${local('counted_at')},'HH24:MI') AS count_time, to_char(${local('created_at')},'YYYY-MM-DD') AS saved_day, to_char(${local('created_at')},'HH24:MI:SS') AS saved_time`;
export const hourlySql = `SELECT to_char(${local('counted_at')},'YYYY-MM-DD') AS day, to_char(${local('counted_at')},'HH24') || ':00' AS hour, SUM(special_sign)::int AS ees FROM vehicle_records WHERE operation='embarque' AND ${positive} GROUP BY 1,2 ORDER BY 1 DESC,2 DESC`;
export function filters(query={}){
 const conditions=[query.includeDeleted?'(shared OR deleted_at IS NOT NULL OR edited_at IS NOT NULL OR (without_sign+with_sign+special_sign)>0)':positive], values=[];
 const add=(sql,v)=>{values.push(v);conditions.push(sql.replace('?',`$${values.length}`));};
 if(/^\d{4}-\d{2}-\d{2}$/.test(query.day||''))add(`to_char(${local('arrival_at')},'YYYY-MM-DD')=?`,query.day);
 if(/^([01]\d|2[0-3]):[0-5]\d$/.test(query.hour||''))add(`to_char(${local('arrival_at')},'HH24:MI')=?`,query.hour);
 if(['embarque','desembarque'].includes(query.operation))add('operation=?',query.operation);
 return {where:conditions.join(' AND '),values};
}
