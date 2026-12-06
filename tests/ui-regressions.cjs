'use strict';
// Regression tests for digit inventory and privacy-safe mistake counting.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.resolve(__dirname, '../app/src/main/assets/index.html'),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length>=3, 'Expected game engine and UI scripts');
const ctx={console,setTimeout,clearTimeout};ctx.globalThis=ctx;
vm.createContext(ctx);
vm.runInContext(scripts[1][1],ctx,{timeout:10000});
const ui=scripts[2][1];
const a=ui.indexOf('function digitInventory('),b=ui.indexOf('function inputDigit(',a);
assert.ok(a>0&&b>a,'UI logic helpers must exist');
ctx.E=ctx.SudokuEngine;
vm.runInContext(ui.slice(a,b),ctx,{timeout:2000});
const inv=(entries,solution,n)=>vm.runInContext(`digitInventory(${JSON.stringify(entries)},${JSON.stringify(solution)},${n})`,ctx);
const mistake=(entries,sol,sp,cell,value,prefs)=>{
 ctx.testArgs={entries,sol,sp,cell,value,prefs};
 return vm.runInContext('shouldCountMistake(testArgs.entries,testArgs.sol,testArgs.sp,testArgs.cell,testArgs.value,testArgs.prefs)',ctx);
};
const E=ctx.SudokuEngine;
const sol=E.generateSolution('septoku');
assert.equal(sol.length,37);
const invAll=inv(Array(37).fill(0),sol,7);
assert.equal(Array.from(invAll.total).slice(1).reduce((a,b)=>a+b),37);
assert.ok(Array.from(invAll.total).slice(1).some(n=>n!==7));
assert.ok(Array.from(invAll.remaining).slice(1).every((n,i)=>n===invAll.total[i+1]));
const entries=Array(37).fill(0);entries[0]=sol[0];entries[1]=sol[1];
const partial=inv(entries,sol,7);
for(let d=1;d<=7;d++){
 const expected=sol.filter(x=>x===d).length-entries.filter(x=>x===d).length;
 assert.equal(partial.remaining[d],expected,`Digit ${d} remaining in Septoku`);
}
const classic=E.makeSpec('classic');
const solved=Array.from({length:81},(_,i)=>((Math.floor(i/9)*3+Math.floor(Math.floor(i/9)/3)+i%9)%9)+1);
const board=Array(81).fill(0);
const hidden={checkSolution:false,showConflicts:true};
assert.equal(mistake(board,solved,classic,0,2,hidden),false,'Hidden wrong digit must NOT be counted');
board[0]=2;
assert.equal(mistake(board,solved,classic,1,2,hidden),true,'New visible duplicate must count');
assert.equal(mistake(board,solved,classic,0,2,hidden),false,'Re-entered digit is not new conflict');
assert.equal(mistake(board,solved,classic,1,0,hidden),false,'Erase must not count');
assert.equal(mistake(board,solved,classic,1,2,{checkSolution:false,showConflicts:false}),false,'Disabled checks must not count');
assert.equal(mistake(board,solved,classic,1,4,{checkSolution:true,showConflicts:false}),true,'Solution checking can count wrong digit');
assert.equal(mistake(board,solved,classic,1,4,{checkSolution:true,showConflicts:true}),true);
assert.equal(mistake(board,solved,classic,1,2,{checkSolution:true,showConflicts:true}),false,'Correct digit never counted');
// Variant-specific conflicts (e.g. even/odd markers) are visible and count.
const pars=Array(81).fill(0);pars[0]=1;const parity=E.makeSpec('parity',[],pars);
assert.equal(mistake(Array(81).fill(0),solved,parity,0,2,hidden),true);
assert.equal(mistake(Array(81).fill(0),solved,parity,0,1,hidden),false);
// Cell style priority must be the same across special rule tiles and hex boards.
assert.match(html,/\.cell\.same:not\(\.selected\)[^\{]+\{\s*background:var\(--same\)!important/);
assert.match(html,/\.hexCell\.same:not\(\.selected\)[^\{]+\.hexShape\{\s*fill:var\(--same\)!important/);
assert.match(html,/class="hexDigit"/);
assert.match(html,/classes\.push\('same'\)/);
console.log('SudokuLab 6.5.1: Septoku counts, error privacy, and highlight style regressions PASS.');
