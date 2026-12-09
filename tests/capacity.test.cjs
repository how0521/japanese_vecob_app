const {test}=require('node:test'),assert=require('node:assert/strict'),L=require('../core.js'),words=require('../data/vocab_combined.json');
// Firestore storage-size accounting: UTF-8+1 strings, 8-byte numbers, map fields+32.
function size(value){if(value===null)return 1;if(typeof value==='string')return Buffer.byteLength(value)+1;if(typeof value==='number')return 8;return 32+Object.entries(value).reduce((n,[key,v])=>n+size(key)+size(v),0)}
test('all 1686 progress records fit in one Firestore document with headroom',()=>{
 const now=Date.parse('2026-12-09T12:00:00+08:00'),progress={};for(const w of words)progress[w.id]={...L.answer(null,w.id,true,now),review_count:Number.MAX_SAFE_INTEGER,updated_at:new Date(now).toISOString()};
 const bytes=size({version:1,progress,updatedAt:'2026-12-09T04:00:00.000Z'})+1024;
 assert.ok(bytes<800000,`Estimated document size ${bytes}`);
 console.log(`Full progress document estimate (including 1 KiB path allowance): ${bytes} bytes`);
});
