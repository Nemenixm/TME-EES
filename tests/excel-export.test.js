import {test} from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {summaryRows,summaryHeaders,detailHeaders,record,day,time} from '../src/services/excel-data.js';
import {addStatisticsCharts,chartXml} from '../src/services/excel-charts.js';
import {rankShips} from '../src/services/counting.js';
const base={id:1,worker_name:'Prueba',ship:'Nápoles',operation:'desembarque',count_day:'2026-12-10',count_time:'10:15',arrival_day:'2026-12-10',arrival_time:'09:45',arrival_at:'2026-12-10T08:45:00Z',saved_day:'2026-12-10',saved_time:'10:20:00',without_sign:2,with_sign:3,special_sign:4};
test('Resumen usa la hora de llegada real, no la hora de conteo o envío, y separa llegadas',()=>{
 const rows=summaryRows([base,{...base,id:2,special_sign:2},{...base,id:3,arrival_time:'12:30',arrival_at:'2026-12-10T11:30:00Z'},{...base,id:4,deleted_at:'2026-12-10'},{...base,id:5,arrival_at:null,arrival_day:null,arrival_time:null}]);
 assert.equal(rows.length,3);assert.equal(summaryHeaders[4],'Hora de llegada');assert.equal(rows[0][4],time('09:45'));assert.equal(rows[0][7],6);assert.equal(rows[1][4],time('12:30'));assert.equal(rows[2][4],null);assert.equal(rows[2][3],null);
});
test('Detalle elimina las siete columnas solicitadas y conserva fecha/hora de llegada y cantidades',()=>{
 for(const name of ['Día del conteo','Hora del conteo','Aviso ID','Día de guardado','Hora de guardado','Estado','Último cambio por'])assert.ok(!detailHeaders.includes(name));
 assert.equal(record(base).length,detailHeaders.length);assert.equal(record(base)[4],day('2026-12-10'));assert.equal(record(base)[5],time('09:45'));assert.equal(record(base)[9],9);assert.equal(record({...base,operation:'embarque',arrival_day:null,arrival_time:null})[5],null);
});
test('Gráficos de columnas enlazan las celdas reales y escapan nombres XML',()=>{
 const rows=rankShips([base,{...base,deleted_at:'2026-12-10',special_sign:500}],['Nápoles','A & B'],'special_sign');const chart=chartXml({name:'Estadística EES',rows});
 assert.match(chart,/<c:barDir val="col"\/>/);assert.match(chart,/\$B\$2:\$B\$3/);assert.match(chart,/\$C\$2:\$C\$3/);assert.match(chart,/A &amp; B/);assert.match(chart,/<c:pt idx="0"><c:v>4<\/c:v><\/c:pt>/);assert.ok(!chart.includes('<c:v>500</c:v>'));
});
test('XLSX contiene tres gráficos, dibujos, relaciones y tipos MIME sin alterar las otras hojas',async()=>{
 const zip=new JSZip();zip.file('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>');
 const sheet='<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>';
 for(let i=1;i<=4;i++)zip.file(`xl/worksheets/sheet${i}.xml`,sheet);
 const charts=['Estadística EES','Estadística sin cartel','Estadística con cartel'].map((name,i)=>({name,sheetId:i+2,rows:[[1,'Nápoles',4,1,'Máximo']]}));
 const input=await zip.generateAsync({type:'nodebuffer'});const out=await JSZip.loadAsync(await addStatisticsCharts(input,charts));
 assert.equal(await out.file('xl/worksheets/sheet1.xml').async('string'),sheet);const types=await out.file('[Content_Types].xml').async('string');
 for(let i=1;i<=3;i++){
  assert.match(await out.file(`xl/worksheets/sheet${i+1}.xml`).async('string'),/<drawing[^>]+r:id="rId1"/);
  assert.ok((await out.file(`xl/worksheets/_rels/sheet${i+1}.xml.rels`).async('string')).includes(`../drawings/eesStats${i}.xml`));
  assert.ok((await out.file(`xl/drawings/_rels/eesStats${i}.xml.rels`).async('string')).includes(`../charts/eesStats${i}.xml`));
  assert.ok(out.file(`xl/charts/eesStats${i}.xml`));assert.ok(types.includes(`/xl/charts/eesStats${i}.xml`));assert.ok(types.includes(`/xl/drawings/eesStats${i}.xml`));
 }
 assert.equal((types.match(/spreadsheetml\.drawing|drawingml\.chart\+xml/g)||[]).length,3);assert.equal((types.match(/officedocument\.drawing\+xml/g)||[]).length,3);
 await assert.rejects(async()=>addStatisticsCharts(await out.generateAsync({type:'nodebuffer'}),charts),/ya contiene/);
});
