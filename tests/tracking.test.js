import test from 'node:test';
import assert from 'node:assert/strict';
import { widgetUrl } from '../src/services/tracking.js';
test('accepts a secure Shyppy embed URL and preserves query',()=>assert.equal(widgetUrl('https://shyppy.cy/example?x=1&amp;y=2'),'https://shyppy.cy/example?x=1&y=2'));
test('rejects empty or unrelated addresses',()=>{for(const u of ['',null,'http://shyppy.cy/','https://shyppy.cy.evil.test/','javascript:alert(1)','https://user:pass@shyppy.cy/','https://shyppy.cy:444/'])assert.equal(widgetUrl(u),null)});
