'use strict';
// Regression tests for theme-wide accents and visible Septoku killer boundaries.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.resolve(__dirname,'../app/src/main/assets/index.html'),'utf8');
const js=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
assert.ok(js.length>=3);
const ctx={console,setTimeout,clearTimeout};ctx.globalThis=ctx;
vm.createContext(ctx);
vm.runInContext(js[1][1],ctx,{timeout:10000});
const E=ctx.SudokuEngine;
const ui=js[2][1];
const a=ui.indexOf('function hexBoard('),b=ui.indexOf('function renderBoard(',a);
assert.ok(a>0&&b>a);
ctx.prefs={highlightSame:true};ctx.selected=-1;ctx.wrongCells=new Set();ctx.hintStep=null;
ctx.hasRule=(sp,rule)=>sp.rules?sp.rules.includes(rule):sp.id===rule;
vm.runInContext(ui.slice(a,b),ctx,{timeout:10000});
(async()=>{
 const s=await E.generatePuzzle('combo','beginner',()=>{},'VISUAL_THEME_653',['killer','parity'],'septoku');
 const sp=E.makeSpec('combo',s.cages,s.parities,['killer','parity'],'septoku');
 const svg=ctx.hexBoard(s,sp,new Set(),new Set(),0);
 const borders=[...svg.matchAll(/<path class="hexCageOutline" d="([^"]+)"\/>/g)].map(m=>m[1]);
 assert.ok(borders.length>20,'must draw many hex cage outlines');
 assert.ok(svg.includes('hexCageEdgeBase'),'cage edge should have dark underlying stroke');
 assert.ok(svg.includes('hexSumPlate'),'cage sum should have contrast backing');
 assert.ok(svg.includes('hexCageSum'),'cage sums should be shown');
 for(const d of borders){
  const nums=(d.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
  assert.ok(nums.length>=4);
  assert.ok(nums.every(n=>Math.abs(n)<=.821),`boundary must be inside hex (got ${nums})`);
 }
 for(const part of ['.assistRow .hintBtn','--hint-focus-color','--cage-line','.setting input:checked+i','.hexNote.noteMatch','.hexCageOutline'])assert.ok(html.includes(part));
 assert.match(html,/body\[data-accent="mint"\]/);
 assert.match(html,/body\[data-accent="violet"\]/);
 assert.match(html,/body\[data-accent="amber"\]/);
 assert.match(html,/body\[data-accent="mint"\]\{--related:/);
 console.log('SudokuLab: hex cage insets/sums and shared theme accents PASS.');
})().catch(err=>{console.error(err);process.exitCode=1;});
