'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.resolve(__dirname,'../app/src/main/assets/index.html'),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,4);
const context={console,setTimeout,clearTimeout,TextEncoder,TextDecoder,atob,btoa};context.globalThis=context;
vm.createContext(context);vm.runInContext(scripts[1][1],context,{timeout:30000});
const js=scripts[2][1];
function fn(name){
 const index=js.indexOf(`function ${name}(`);assert(index>=0,'missing '+name);
 const start=js.indexOf('{',index);let depth=0,quote='',esc=false;
 for(let i=start;i<js.length;i++){
  const c=js[i];if(quote){if(esc){esc=false;continue;}if(c==='\\'){esc=true;continue;}if(c===quote)quote='';continue;}
  if(c==='\''||c==='"'||c==='`'){quote=c;continue;}
  if(c==='{')depth++;if(c==='}'&&!--depth)return js.slice(index,i+1);
 }
 throw Error('unclosed '+name);
}
const src=`const E=globalThis.SudokuEngine;\n${['validateCages','normalizeCustomLibrary','portableHash','encodePortableCustom','decodePortableCustom'].map(fn).join('\n')}\nglobalThis.testFns={encodePortableCustom,decodePortableCustom};`;
vm.runInContext(src,context,{timeout:30000});
const {encodePortableCustom,decodePortableCustom}=context.testFns;
const E=context.SudokuEngine;
const mode4=E.MODES.find(x=>x.n===4);assert(mode4);
const modeSept=E.MODES.find(x=>x.id==='septoku');assert(modeSept);
function testPuzzle(mode,geo,rules){
 let sol=E.generateSolution(geo||mode);assert(sol&&sol.length);
 const cages=rules.includes('killer')||mode==='killer'?sol.map((v,i)=>({sum:v,cells:[i]})):[];
 const parities=rules.includes('parity')||mode==='parity'?sol.map(v=>v%2?1:2):sol.map(()=>0);
 const puzzle=sol.map((v,i)=>i===1?0:v);
 const p={mode,comboGeometry:geo,comboRules:rules,puzzle,parities,cages,name:'Тестовая задача 🧩'};
 const code=encodePortableCustom(p);
 assert(code.startsWith('SLC1:'));
 const rec=decodePortableCustom(code);
 assert.equal(rec.mode,mode);assert.equal(rec.name,p.name);
 assert.equal(JSON.stringify(Array.from(rec.puzzle)),JSON.stringify(puzzle));
 assert.equal(JSON.stringify(Array.from(rec.solution)),JSON.stringify(Array.from(sol)));
 assert.equal(JSON.stringify(Array.from(rec.parities)),JSON.stringify(parities));
 assert.equal(rec.cages.length,cages.length);
 assert.throws(()=>decodePortableCustom(code.slice(0,-1)+(code.endsWith('A')?'B':'A')),/Контрольная сумма/);
 assert.throws(()=>decodePortableCustom('SLC1:broken'),/Неверный формат/);
 if(!rules.includes('killer')){const ambiguous=encodePortableCustom({...p,puzzle:puzzle.map(()=>0)});assert.throws(()=>decodePortableCustom(ambiguous),/несколько решений/);}
 console.log('SLC1 roundtrip PASS',mode,geo||'',rules.join('+'),'length',code.length);
}
testPuzzle(mode4.id,'',[]);
testPuzzle('combo','septoku',['killer','parity']);
assert.match(html,/body\.sepia\[data-accent\]/);
assert.match(html,/\.customExportChoices/);
assert.match(html,/data-custom-json/);
assert.match(html,/data-custom-txt/);
console.log('Portable custom seeds, checksums and sepia styles PASS');
