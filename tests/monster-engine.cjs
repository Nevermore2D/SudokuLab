'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
const engine=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('globalThis.SudokuEngine='));
const ctx=vm.createContext({});vm.runInContext(engine,ctx);
const M=require('../app/src/main/assets/monster-engine.js');
function testMonster(E,M){
 const check=(v,msg)=>{if(!v)throw Error(msg);};
 const make=(id,geometry,rules=[])=>({id,geometry,rules});
 const defs=[make("C","classic",["diagonal","hyper"]),make("N","mini6",["antiKnight"]),make("W","mini4",["diagonal"]),make("E","septoku",["parity","killer"]),make("S","classic",["nonconsecutive"])];
 const solutions={};
 for(const f of defs){
  const spec=E.makeSpec("combo",[],null,f.rules,f.geometry);
  // Solve the local structure; use an existing verified template for the
  // more expensive two-structure 9×9 combination.
  if(f.id==="C")solutions[f.id]=E.COMBO_PAIR_SOLUTIONS["diagonal+hyper"].slice();
  else if(f.id==="S")solutions[f.id]=E.generateSolution("nonconsecutive");
  else if(f.id==="E")solutions[f.id]=E.generateSolution("septoku");
  else {const r=E.solveCount(Array(spec.size).fill(0),spec,1,100000);check(r.count===1,`local ${f.id}`);solutions[f.id]=r.solution;}
  if(f.id==="E"){f.cages=E.makeCages(solutions[f.id],"septoku");f.parities=solutions[f.id].map(d=>d%2?1:2);}
 }
 const center=solutions.C,links=defs.slice(1).map((f,i)=>[{field:"C",cell:center.indexOf(i+1)},{field:f.id,cell:solutions[f.id].indexOf(i+1)}]);
 const spec=M.compile(E,defs,links),full=M.mergeGivens(spec,solutions);
 check(spec.size===81+36+16+37+81-4,"global cell count");
 check(M.solveCount(full,spec).count===1,"mixed full solution");
 check(spec.cells[spec.fields[0].map[center.indexOf(2)]].mask===15,"4x4 linked domain");
 const result=M.carve(full,spec,{remove:24,random:()=>.37});check(result.removed===24,"carve");const unique=M.solveCount(result.puzzle,spec);check(unique.count===1&&!unique.limited,"global uniqueness");
 const overlapFields=[make("A","mini4",["killer"]),make("B","mini4",["killer"])];
 const solved=[1,2,3,4,3,4,1,2,2,1,4,3,4,3,2,1];
 overlapFields[0].cages=[{cells:[0,1],sum:3}];overlapFields[1].cages=[{cells:[0,4],sum:4}];
 const shared=M.compile(E,overlapFields,[[{field:"A",cell:0},{field:"B",cell:0}]]);
 check(shared.cells[shared.fields[0].map[0]].cages.length===2,"multiple cages");
 const givens=M.mergeGivens(shared,{A:solved,B:solved});check(M.solveCount(givens,shared).count===1,"overlap cages valid");
 const bad=givens.slice();bad[shared.fields[0].map[1]]=4;check(M.solveCount(bad,shared).count===0,"invalid cage or row");
 check(M.solveCount(Array(shared.size).fill(0),shared,2,1).limited,"budget limit");
 let rejected=false;try{M.compile(E,overlapFields,[[{field:"A",cell:0},{field:"A",cell:1}]]);}catch(e){rejected=true;}check(rejected,"same field alias rejected");
 rejected=false;try{M.mergeGivens(shared,{A:solved,B:[2,...solved.slice(1)]});}catch(e){rejected=true;}check(rejected,"conflicting linked givens");
 return {globalCells:spec.size,removed:result.removed,unique:unique.count,nodes:unique.nodes};
}
console.log('PASS: mixed monster constraints',testMonster(ctx.SudokuEngine,M));
