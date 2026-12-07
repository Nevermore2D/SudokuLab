'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
const ctx={console,setTimeout,clearTimeout};vm.createContext(ctx);vm.runInContext(scripts[1][1],ctx);
const E=ctx.SudokuEngine,g=require('./fixtures/disjoint-chain.json'),sp=E.makeSpec(g.mode,g.cages,g.parities,g.comboRules,g.comboGeometry);
const before=JSON.stringify(g),h=E.getHint(g.entries,sp,g.solution,-1,g.bans,g.notes);
assert.equal(h.title,'Цепочка от противного');assert.ok(h.steps.length>3);
const b=g.entries.slice();let prev=0;
for(const step of h.steps.slice(0,-2)){
 const items=step.hypothetical;assert.equal(items.length,prev+1);prev=items.length;
 const {cell,digit}=items.at(-1),m=E.candidateMasks(b,sp,g.bans);
 assert.ok(m[cell]&(1<<(digit-1)),'Conditional digit must be a live candidate');
 if(prev>1){
  const single=m[cell]===(1<<(digit-1));
  const hidden=sp.groups.some(group=>group.length===sp.n&&group.includes(cell)&&!group.some(i=>b[i]===digit)&&group.filter(i=>!b[i]&&(m[i]&(1<<(digit-1)))).length===1);
  assert.ok(single||hidden,'Every propagation step must be forced');
  assert.ok(step.facts.length>0);for(const fact of step.facts){assert.ok(fact.why);assert.ok(fact.source.every(i=>i>=0&&i<sp.size));}
 }
 b[cell]=digit;
}
const end=h.steps.at(-2),m=E.candidateMasks(b,sp,g.bans);
assert.ok(E.checkConflicts(b,sp).size||b.some((v,i)=>!v&&!m[i])||sp.groups.some(group=>group.length===sp.n&&Array.from({length:sp.n},(_,i)=>i+1).some(d=>!group.some(i=>b[i]===d||(!b[i]&&(m[i]&(1<<(d-1))))))),'Proof must end in actual contradiction');
assert.ok(end.facts.length);assert.equal(h.steps.at(-1).hypothetical.length,0);
if(h.kind==='placement')assert.equal(h.digit,g.solution[h.cell]);else assert.ok(!h.eliminate.digits.includes(g.solution[h.cell]));
assert.equal(JSON.stringify(g),before,'Proof must never mutate entries, bans or notes');
console.log(`PASS: disjoint contradiction, ${h.steps.length-3} forced moves, valid final conclusion and immutable game state`);
