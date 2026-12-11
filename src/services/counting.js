// Pure helpers used by the live API and Excel statistics.
export const companies=Object.freeze({'Ciudad de Málaga':'Balearia','Morocco Star':'AML','Volcán de Tamasite':'DFDS','Stena Europe':'AML','Tanger Express':'DFDS','Poeta':'Balearia','Wasa Express':'AML','Nápoles':'Balearia','Kattegat':'DFDS'});
export function boundedDelta(current,delta){return Math.max(0,Math.min(9999,current+delta))-current;}
export function rankShips(rows,ships,key){
 const valid=rows.filter(x=>!x.deleted_at&&x.operation==='desembarque'&&(x.finished_at||x.without_sign+x.with_sign+x.special_sign>0));
 const data=ships.map(ship=>{const rr=valid.filter(x=>x.ship===ship);return {ship,count:rr.reduce((a,x)=>a+x[key],0),records:rr.length};}).sort((a,b)=>Number(!!b.records)-Number(!!a.records)||b.count-a.count||a.ship.localeCompare(b.ship,'es'));
 const measured=data.filter(x=>x.records);const max=measured[0]?.count,min=measured.at(-1)?.count;
 return data.map(x=>[x.records?1+measured.filter(y=>y.count>x.count).length:null,x.ship,x.count,x.records,!x.records?'Sin registros':x.count===max&&x.count===min?'Máximo y mínimo':x.count===max?'Máximo':x.count===min?'Mínimo':'']);
}
