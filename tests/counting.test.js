import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {boundedDelta,rankShips,companies} from '../src/services/counting.js';
import {positive} from '../src/services/reporting.js';
test('Los incrementos y decrementos no superan los límites',()=>{assert.equal(boundedDelta(0,-1),0);assert.equal(boundedDelta(5,-1),-1);assert.equal(boundedDelta(9999,1),0);assert.equal(boundedDelta(2,1),1);});
test('Las estadísticas excluyen eliminados y embarque, distinguen cero real de ausencia de registros y marcan empates',()=>{
 const row=(ship,ees,extra={})=>({ship,operation:'desembarque',without_sign:1,with_sign:0,special_sign:ees,...extra});
 const ranking=rankShips([row('A',3),row('A',2),row('B',5),row('C',0),row('D',90,{deleted_at:'2026-12-08'}),row('C',40,{operation:'embarque'})],['A','B','C','D'],'special_sign');
 assert.deepEqual(ranking,[[1,'A',5,2,'Máximo'],[1,'B',5,1,'Máximo'],[3,'C',0,1,'Mínimo'],[null,'D',0,0,'Sin registros']]);assert.match(positive,/deleted_at IS NULL/);
});
test('Las nueve relaciones barco-compañía coinciden con la configuración del proyecto',()=>{assert.deepEqual(Object.values(companies),['Balearia','AML','DFDS','AML','DFDS','Balearia','AML','Balearia','DFDS']);const js=readFileSync(new URL('../public/js/register.js',import.meta.url),'utf8');const names=js.match(/const ships=(\[[^;]+\])/)[1].replaceAll("'",'"');const values=js.match(/\[('Balearia','AML','DFDS','AML','DFDS','Balearia','AML','Balearia','DFDS')\]/)[0].replaceAll("'",'"');assert.deepEqual(Object.fromEntries(JSON.parse(names).map((ship,i)=>[ship,JSON.parse(values)[i]])),companies);});
