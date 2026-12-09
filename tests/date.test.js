import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getMadridDate} from '../src/utils.js';
test('Cambio de clave a las 05:30 Madrid en invierno',()=>{assert.equal(getMadridDate(new Date('2026-12-02T04:29:59Z')),'2026-12-01');assert.equal(getMadridDate(new Date('2026-12-02T04:30:00Z')),'2026-12-02');});
test('Cambio de clave a las 05:30 Madrid en verano',()=>{assert.equal(getMadridDate(new Date('2026-07-22T03:29:59Z')),'2026-07-21');assert.equal(getMadridDate(new Date('2026-07-22T03:30:00Z')),'2026-07-22');});
