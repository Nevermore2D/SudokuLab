'use strict';
// Regression tests for one-rule combinations in the off-line SudokuLab engine.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.resolve(__dirname, '../app/src/main/assets/index.html'), 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
const context = {console, setTimeout, clearTimeout};
context.globalThis = context;
vm.createContext(context);
vm.runInContext(scripts[1][1], context, {timeout: 20000});
const E = context.SudokuEngine;
(async () => {
 let count = 0;
 for (const {id: geometry} of E.COMBO_GEOMETRIES) {
  for (const rule of E.comboAvailableRules(geometry)) {
   const rules = E.comboValidated([rule], geometry);
   assert.equal(rules.length, 1);
   const seed = `SL5:combo:${geometry}:easy:${rule}:ABCD4567`;
   const result = await E.generatePuzzle('combo','easy',()=>{},seed,rules,geometry);
   const sp = E.makeSpec('combo',result.cages,result.parities,rules,geometry);
   const check = E.solveCount(result.puzzle,sp,2,200000);
   assert.equal(check.count,1,`${geometry}/${rule} has no unique solution`);
   assert.equal(check.limited,false,`${geometry}/${rule} hit search budget`);
   assert.equal(result.solution.join(','),check.solution.join(','));
   count++;
  }
 }
 assert.equal(count,20);
 for (const invalid of [[],['diagonal','parity','killer']]) assert.throws(()=>E.comboValidated(invalid,'classic'));
 assert.throws(()=>E.comboValidated(['antiKing'],'mini4'));
 assert.throws(()=>E.comboValidated(['nonconsecutive'],'mini4'));
 assert.throws(()=>E.comboValidated(['hyper','nonconsecutive'],'classic'));
 console.log(`Single-rule combos: ${count}/20 passed, unsupported combinations rejected.`);
})().catch(err=>{console.error(err);process.exitCode=1;});
