/* SudokuLab 7.0 — experimental composite constraint engine. */
(function monsterModule(){
 'use strict';
 const FULL=511,bit=d=>1<<(d-1),digits=m=>Array.from({length:9},(_,i)=>i+1).filter(d=>m&bit(d));
 const check=(v,m)=>{if(!v)throw new Error(m);};
 function compile(engine,fields,links=[]){
  check(Array.isArray(fields)&&fields.length>0&&fields.length<=9,'Choose 1–9 fields');
  check(Array.isArray(links),'Invalid links');
  const ids=new Map();let total=0;
  const local=fields.map(f=>{
   check(typeof f.id==='string'&&f.id&&!ids.has(f.id),'Invalid or duplicate field ID');
   check(engine.COMBO_GEOMETRIES.some(g=>g.id===f.geometry),'Unknown geometry');
   const rules=f.rules||[];
   check(Array.isArray(rules),'Invalid rules');
   if(rules.length)engine.comboValidated(rules,f.geometry);
   const spec=engine.makeSpec(rules.length?'combo':f.geometry,f.cages||[],f.parities||null,rules,f.geometry);
   const item={id:f.id,geometry:f.geometry,offset:total,spec,rules:rules.slice()};
   total+=spec.size;ids.set(f.id,item);return item;
  });
  const parent=Array.from({length:total},(_,i)=>i);
  function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
  function index(ref){const f=ids.get(ref.field);check(f&&Number.isInteger(ref.cell)&&ref.cell>=0&&ref.cell<f.spec.size,'Invalid cell reference');return f.offset+ref.cell;}
  for(const link of links){check(Array.isArray(link)&&link.length>=2,'A link needs at least two cells');const a=index(link[0]);for(const x of link.slice(1))parent[root(index(x))]=root(a);}
  const roots=new Map(),cells=[];
  for(const f of local){
   f.map=Array.from({length:f.spec.size},(_,i)=>{
    const r=root(f.offset+i);if(!roots.has(r)){roots.set(r,cells.length);cells.push({mask:FULL,refs:[],peers:new Set(),nonconsecutive:new Set(),cages:[]});}
    const k=roots.get(r),c=cells[k];check(!c.refs.some(ref=>ref.field===f.id),'Cannot identify two cells of the same field');
    c.refs.push({field:f.id,cell:i});c.mask&=(1<<f.spec.n)-1;
    const parity=f.spec.parities[i];if(parity)c.mask&=digits(FULL).filter(d=>d%2===(parity===1?1:0)).reduce((m,d)=>m|bit(d),0);
    return k;
   });
  }
  const groups=[],cages=[];
  const pair=(a,b,key)=>{check(a!==b,'A rule forbids a cell from matching itself');cells[a][key].add(b);cells[b][key].add(a);};
  for(const f of local){
   const {spec,map}=f;
   spec.groups.forEach((g,i)=>{const members=g.map(k=>map[k]);groups.push({field:f.id,local:i,n:spec.n,cells:members,complete:g.length===spec.n});});
   for(let i=0;i<spec.size;i++){
    for(const j of spec.same[i])pair(map[i],map[j],'peers');
    if(f.rules.includes('nonconsecutive'))for(const j of spec.orth[i])pair(map[i],map[j],'nonconsecutive');
   }
   for(const cage of spec.cages){
    check(f.rules.includes('killer')&&Array.isArray(cage.cells)&&cage.cells.length>0&&cage.cells.length<=spec.n&&Number.isInteger(cage.sum)&&cage.sum>0,'Invalid cage');
    check(cage.cells.every(i=>Number.isInteger(i)&&i>=0&&i<spec.size)&&new Set(cage.cells).size===cage.cells.length,'Invalid cage cells');
    const members=cage.cells.map(i=>map[i]),ci=cages.length;
    cages.push({field:f.id,cells:members,sum:cage.sum});
    for(const a of members){cells[a].cages.push(ci);for(const b of members)if(a!==b)pair(a,b,'peers');}
   }
  }
  for(const c of cells){c.peers=[...c.peers];c.nonconsecutive=[...c.nonconsecutive];}
  return {fields:local,cells,groups,cages,size:cells.length};
 }
 function candidates(board,spec,i){
  const c=spec.cells[i];let mask=c.mask;
  for(const j of c.peers)if(board[j])mask&=~bit(board[j]);
  for(const j of c.nonconsecutive)if(board[j]){const d=board[j];if(d>1)mask&=~bit(d-1);if(d<9)mask&=~bit(d+1);}
  for(const ci of c.cages){
   const cage=spec.cages[ci];let sum=0,used=0;const empty=[];
   for(const j of cage.cells)if(j!==i){if(board[j]){sum+=board[j];used|=bit(board[j]);}else empty.push(j);}
   for(const d of digits(mask)){
    let min=0,max=0,possible=true;
    for(const j of empty){
     const ds=digits(spec.cells[j].mask&~used&~bit(d));if(!ds.length){possible=false;break;}min+=ds[0];max+=ds[ds.length-1];
    }
    const rem=cage.sum-sum-d;
    if(!possible||rem<min||rem>max)mask&=~bit(d);
   }
  }
  return mask&FULL;
 }
 function solveCount(grid,spec,maximum=2,budget=100000){
  check(Array.isArray(grid)&&grid.length===spec.size,'Invalid grid length');
  check(Number.isInteger(maximum)&&maximum>0&&Number.isInteger(budget)&&budget>0,'Invalid solver limits');
  const board=grid.slice();let count=0,nodes=0,limited=false,solution=null,alternative=null;
  function result(){return {count,nodes,limited,solution,alternative};}
  for(let i=0;i<board.length;i++){
   const d=board[i];if(!Number.isInteger(d)||d<0||d>9)return result();
   if(d&&!(candidates(board,spec,i)&bit(d)))return result();
  }
  function dfs(){
   if(limited||count>=maximum)return;
   if(++nodes>budget){limited=true;return;}
   let best=-1,options=null;
   for(let i=0;i<board.length;i++)if(!board[i]){
    const ds=digits(candidates(board,spec,i));if(!ds.length)return;
    if(!options||ds.length<options.length){best=i;options=ds;if(ds.length===1)break;}
   }
   if(best<0){count++;if(!solution)solution=board.slice();else if(!alternative)alternative=board.slice();return;}
   for(const d of options){board[best]=d;dfs();board[best]=0;if(limited||count>=maximum)return;}
  }
  dfs();return result();
 }
 function mergeGivens(spec,byField){
  const grid=Array(spec.size).fill(0);
  for(const f of spec.fields){
   const values=byField[f.id];if(!values)continue;
   check(Array.isArray(values)&&values.length===f.map.length,'Invalid local grid');
   values.forEach((d,i)=>{check(Number.isInteger(d)&&d>=0&&d<=f.spec.n,'Invalid local digit');if(!d)return;const k=f.map[i];check(!grid[k]||grid[k]===d,'Conflicting linked givens');grid[k]=d;});
  }
  return grid;
 }
 function carve(solution,spec,{remove=30,budget=100000,random=Math.random}={}){
  check(Number.isInteger(remove)&&remove>=0,'Invalid removal target');
  const verified=solveCount(solution,spec,2,budget);check(verified.count===1&&!verified.limited&&!solution.includes(0),'Invalid complete solution');
  const puzzle=solution.slice(),order=Array.from({length:spec.size},(_,i)=>i);
  for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  let removed=0;
  for(const i of order){if(removed>=remove)break;puzzle[i]=0;const r=solveCount(puzzle,spec,2,budget);if(r.count===1&&!r.limited)removed++;else puzzle[i]=solution[i];}
  return {puzzle,solution:solution.slice(),removed};
 }
 const api={compile,candidates,solveCount,mergeGivens,carve};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.MonsterEngine=api;
})();
