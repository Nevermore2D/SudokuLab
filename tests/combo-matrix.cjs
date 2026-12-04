// SudokuLab combo regression matrix (runs with Node built-ins only).
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
if(scripts.length<2)throw new Error('SudokuLab engine script missing');
const context={console,setTimeout,clearTimeout};vm.createContext(context);
vm.runInContext(scripts[1][1],context);
const E=context.SudokuEngine;
(async()=>{
 let passed=0,groups={};
 for(const geo of E.COMBO_GEOMETRIES.map(g=>g.id)){
  const rules=E.comboAvailableRules(geo);
  for(let i=0;i<rules.length;i++)for(let j=i+1;j<rules.length;j++){
   const pair=[rules[i],rules[j]];
   try{E.comboValidated(pair,geo);}catch(_){continue;}
   for(const diff of ['beginner','easy','medium','hard','expert','master']){
    const seed=`SL4_TEST:${geo}:${pair.join('+')}:${diff}`;
    const game=await E.generatePuzzle('combo',diff,()=>{},seed,pair,geo);
    const sp=E.makeSpec('combo',game.cages,game.parities,pair,geo);
    const check=E.solveCount(game.puzzle,sp,2,500000);
    if(check.count!==1||check.limited||E.checkConflicts(game.solution,sp).size)
     throw Error(`Puzzle invalid: ${geo} ${pair.join('+')} ${diff}`);
    const copy=await E.generatePuzzle('combo',diff,()=>{},seed,pair,geo);
    for(const field of ['puzzle','cages','parities'])if(JSON.stringify(game[field])!==JSON.stringify(copy[field]))
     throw Error(`Seed mismatch for ${field}: ${geo} ${pair.join('+')} ${diff}`);
    groups[geo]=(groups[geo]||0)+1;passed++;
   }
  }
 }
 if(passed!==252)throw Error(`Unexpected number of tests: ${passed}`);
 console.log('Verified SudokuLab combos:',passed,'generations',JSON.stringify(groups));
})().catch(err=>{console.error(err);process.exitCode=1;});
