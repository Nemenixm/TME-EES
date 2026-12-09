import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filters,hourlySql,positive} from '../src/services/reporting.js';
test('Los filtros de llegada se aplican de forma independiente y parametrizada',()=>{const f=filters({day:'2026-12-02',hour:'08:15',operation:'desembarque'});assert.deepEqual(f.values,['2026-12-02','08:15','desembarque']);assert.match(f.where,/YYYY-MM-DD'\)=\$1/);assert.match(f.where,/HH24:MI'\)=\$2/);assert.match(f.where,/operation=\$3/);});
test('Sin filtros se incluyen ambas operaciones y se excluyen conteos a cero',()=>{assert.equal(filters().where,positive);assert.deepEqual(filters({day:"x' OR 1=1",hour:'25:00'}).values,[]);});
test('Embarque agrupado por día y hora',()=>{assert.match(hourlySql,/GROUP BY 1,2/);assert.match(hourlySql,/operation='embarque'/);assert.match(hourlySql,/YYYY-MM-DD/);});
