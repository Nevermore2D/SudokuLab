'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.resolve(__dirname, '../app/src/main/assets/index.html'), 'utf8');
const native = fs.readFileSync(path.resolve(__dirname,'../app/src/main/java/org/sudokulab/app/MainActivity.kt'),'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,4);
const context = {console, setTimeout, clearTimeout};
context.globalThis=context;
vm.createContext(context);
vm.runInContext(scripts[1][1], context, {timeout: 20000});
// Extract real app functions without booting UI; browser UI is tested separately.
const app = scripts[2][1];
function fnSource(name){
 const at=app.indexOf(`function ${name}(`);
 assert.ok(at >= 0, `Missing ${name}`);
 let open=app.indexOf('{',at),depth=0,quote='',escaped=false;
 for(let i=open;i<app.length;i++){
  const c=app[i];
  if(quote){if(escaped){escaped=false;continue;}if(c==='\\'){escaped=true;continue;}if(c===quote)quote='';continue;}
  if(c==='\''||c==='"'||c==='`'){quote=c;continue;}
  if(c==='{')depth++;if(c==='}'&&!--depth)return app.slice(at,i+1);
 }
 throw Error(`Unclosed ${name}`);
}
// Do not extract parseSeedCode naively: function nesting is handled by scanning braces,
// template strings inside tested functions do not contain unmatched literal braces.
vm.runInContext('const E=globalThis.SudokuEngine;\n'+fnSource('parseSeedCode')+'\n'+fnSource('parseSeedText')+'\n'+ 'globalThis.testParseSeedText=parseSeedText;',context);
const parse=context.testParseSeedText;
const cases=[
 'SL1:classic:hard:ABCD1234',
 'SL1:septoku:master:ABCD1234',
 'SL2:combo:hard:diagonal+parity:ABCD1234',
 'SL3:combo:hard:diagonal+antiKnight:ABCD1234',
 'SL4:combo:classic:hard:diagonal+killer:ABCD1234',
 'SL5:combo:classic:hard:parity:ABCD1234'
];
for(const code of cases){assert.equal(parse(`\uFEFF${code}\n`).code,code,`Seed roundtrip ${code}`);}
for(const broken of ['','garbage','SL1:classic:hard:ABCD1234\nSL1:classic:easy:ABCD1234','X'.repeat(2048),'SL6:classic:hard:ABCD1234'])assert.throws(()=>parse(broken));
for(const id of ['copySeed','saveSeedFile','pasteSeed','openSeedFile','seedFile','seedInput','loadSeed'])assert.match(html,new RegExp(`id="${id}"`));
for(const id of ['copySeedToClipboard','readSeedClipboard','saveSeedFile'])assert.match(native,new RegExp(`fun ${id}\\(`));
assert.match(native,/Intent\.ACTION_CREATE_DOCUMENT/);
assert.match(native,/Intent\.ACTION_OPEN_DOCUMENT/);
assert.match(native,/"text\/plain"/);
assert.match(html,/Seed задаёт ту же головоломку, но не переносит заполнение и заметки/);
console.log(`Seed exchange PASS: ${cases.length} formats, invalid inputs, native/document/clipboard hooks`);
