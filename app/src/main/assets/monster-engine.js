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
 function solveCount(grid,spec,maximum=2,budget=100000,options={}){
  check(Array.isArray(grid)&&grid.length===spec.size,'Invalid grid length');
  check(Number.isInteger(maximum)&&maximum>0&&Number.isInteger(budget)&&budget>0,'Invalid solver limits');
  const board=grid.slice();let count=0,nodes=0,limited=false,solution=null,alternative=null;
  function result(){return {count,nodes,limited,solution,alternative};}
  for(let i=0;i<board.length;i++){
   const d=board[i];if(!Number.isInteger(d)||d<0||d>9)return result();
   if(d&&!(candidates(board,spec,i)&bit(d)))return result();
  }
  const preferred=options.preferred||[];
  function dfs(){
   if(limited||count>=maximum)return;
   if(++nodes>budget){limited=true;return;}
   let best=-1,options=null;
   for(let i=0;i<board.length;i++)if(!board[i]){
    const ds=digits(candidates(board,spec,i));if(!ds.length)return;
    if(!options||ds.length<options.length){best=i;options=ds;if(ds.length===1)break;}
   }
   if(best<0){count++;if(!solution)solution=board.slice();else if(!alternative)alternative=board.slice();return;}
   const p=preferred[best];if(p&&options.includes(p))options=[p,...options.filter(d=>d!==p)];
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

function layoutDiamond(engine,fields,connection='auto'){
 check(Array.isArray(fields)&&fields.length===5,'Diamond requires center, north, west, east, south');
 const geos=fields.map(f=>engine.MODES.find(m=>m.id===f.geometry));
 check(geos.every(Boolean),'Unknown geometry');
 check(['auto','overlap','linked'].includes(connection),'Unknown connection type');
 const square=fields.every(f=>f.geometry===fields[0].geometry)&&fields[0].geometry!=='septoku';
 const physical=connection==='overlap'||connection==='auto'&&square;
 check(!physical||square,'Physical diamond requires identical square geometry');
 const links=[],positions=[];
 if(physical){
  const {n,br,bc}=geos[0],dx=n-bc,dy=n-br;
  const origins=[[dx,dy],[dx,0],[0,dy],[dx*2,dy],[dx,dy*2]];
  const at=new Map();
  fields.forEach((f,i)=>{
   const [x,y]=origins[i];positions.push({id:f.id,x,y,geometry:f.geometry});
   for(let r=0;r<n;r++)for(let c=0;c<n;c++){
    const key=(x+c)+','+(y+r);if(!at.has(key))at.set(key,[]);
    at.get(key).push({field:f.id,cell:r*n+c});
   }
  });
  for(const refs of at.values())if(refs.length>1)links.push(refs);
 }else{
  const slots=[[1,1],[1,0],[0,1],[2,1],[1,2]];
  fields.forEach((f,i)=>positions.push({id:f.id,x:slots[i][0],y:slots[i][1],geometry:f.geometry}));
  const edge=(f,direction)=>{
   const m=engine.MODES.find(g=>g.id===f.geometry);
   if(f.geometry==='septoku'){
    const s=engine.makeSpec('septoku'),xy=s.coords.map(([q,r],i)=>({x:q+r/2,y:r,i}));
    const vector={N:[0,-1],W:[-1,0],E:[1,0],S:[0,1]}[direction];
    xy.sort((a,b)=>(b.x*vector[0]+b.y*vector[1])-(a.x*vector[0]+a.y*vector[1])||Math.abs(a.x*vector[1]-a.y*vector[0])-Math.abs(b.x*vector[1]-b.y*vector[0]));
    return xy[0].i;
   }
   const k=Math.floor((m.n-1)/2);
   return {N:k,W:k*m.n,E:k*m.n+m.n-1,S:(m.n-1)*m.n+k}[direction];
  };
  [['N','S'],['W','E'],['E','W'],['S','N']].forEach(([a,b],i)=>links.push([{field:fields[0].id,cell:edge(fields[0],a)},{field:fields[i+1].id,cell:edge(fields[i+1],b)}]));
 }
 return {shape:'diamond',connection:physical?'overlap':'linked',positions,links};
}
function shuffledWith(items,random){
 const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
function templateGuide(engine,spec,layout,random){
 const guide=Array(spec.size).fill(0);
 if(layout?.connection==='overlap'){
  const pos=new Map(layout.positions.map(p=>[p.id,p]));
  const {n,br,bc}=engine.MODES.find(m=>m.id===spec.fields[0].geometry);
  const perm=shuffledWith(Array.from({length:n},(_,i)=>i+1),random);
  for(const f of spec.fields){
   const {x,y}=pos.get(f.id);
   for(let i=0;i<f.map.length;i++){
    const r=(y+Math.floor(i/n))%n,c=(x+i%n)%n;
    guide[f.map[i]]=perm[(bc*(r%br)+Math.floor(r/br)+c)%n];
   }
  }
  return guide;
 }
 for(const f of spec.fields){
  // Templates only guide search; fixed links and all constraints are validated globally.
  const template=f.rules.length?engine.generateComboSolution(f.rules,f.geometry):engine.generateSolution(f.geometry);
  const n=f.spec.n,allowed=Array(n+1).fill((1<<n)-1);
  template.forEach((d,i)=>{const k=f.map[i];allowed[d]&=spec.cells[k].mask;if(guide[k])allowed[d]&=bit(guide[k]);});
  let map=null;
  if(f.rules.includes('nonconsecutive')){
   const maps=[Array.from({length:n+1},(_,i)=>i),Array.from({length:n+1},(_,i)=>i?n+1-i:0)];
   map=shuffledWith(maps,random).find(m=>m.slice(1).every((d,i)=>allowed[i+1]&bit(d)))||null;
  }else{
   const candidate=Array(n+1).fill(0);
   const order=Array.from({length:n},(_,i)=>i+1).sort((a,b)=>digits(allowed[a]).length-digits(allowed[b]).length);
   function assign(i,used){
    if(i===n)return true;const d=order[i];
    for(const v of shuffledWith(digits(allowed[d]&~used),random)){candidate[d]=v;if(assign(i+1,used|bit(v)))return true;}
    return false;
   }
   if(assign(0,0))map=candidate;
  }
  template.forEach((d,i)=>{const k=f.map[i];if(!guide[k])guide[k]=map?map[d]:d;});
 }
 return guide;
}
function generatedCages(solution,spec,random){
 const unused=new Set(solution.map((_,i)=>i)),cages=[];
 const near=i=>{
  if(spec.id!=='septoku')return spec.orth[i];
  const [q,r]=spec.coords[i];return spec.coords.map(([a,b],j)=>[a-q,b-r,j]).filter(([a,b])=>Math.max(Math.abs(a),Math.abs(b),Math.abs(a+b))===1).map(x=>x[2]);
 };
 while(unused.size){
  const seed=shuffledWith([...unused],random)[0],cells=[seed],seen=new Set([solution[seed]]);unused.delete(seed);
  const target=2+Math.floor(random()*3);
  while(cells.length<target){
   const frontier=[...new Set(cells.flatMap(near))].filter(i=>unused.has(i)&&!seen.has(solution[i]));
   if(!frontier.length)break;
   const i=frontier[Math.floor(random()*frontier.length)];cells.push(i);seen.add(solution[i]);unused.delete(i);
  }
  cages.push({cells:cells.sort((a,b)=>a-b),sum:cells.reduce((s,i)=>s+solution[i],0)});
 }
 return cages;
}
function generate(engine,fields,layout,{difficulty='medium',remove=null,budget=50000,attempts=4,random=Math.random}={}){
 check(layout&&Array.isArray(layout.links),'Layout with fixed links required');
 check(Number.isInteger(attempts)&&attempts>=1&&attempts<=20,'Invalid attempt count');
 const fractions={beginner:.25,easy:.35,medium:.45,hard:.55,expert:.65,master:.75};
 check(Object.hasOwn(fractions,difficulty),'Unknown difficulty');
 const initial=compile(engine,fields,layout.links);let solution=null,searchNodes=0;
 for(let a=0;a<attempts;a++){
  const preferred=templateGuide(engine,initial,layout,random);
  const full=solveCount(preferred,initial,1,budget);
  if(full.count===1){solution=full.solution;break;}
  const search=solveCount(Array(initial.size).fill(0),initial,1,budget,{preferred});
  searchNodes+=search.nodes;
  if(search.count===1){solution=search.solution;break;}
  if(!search.limited)return {status:'unsatisfiable',searchNodes};
 }
 if(!solution)return {status:'limited',searchNodes};
 const decorated=fields.map((f,i)=>{
  const local=initial.fields[i],values=local.map.map(k=>solution[k]),out={...f,rules:(f.rules||[]).slice()};
  if(out.rules.includes('killer')&&!f.cages)out.cages=generatedCages(values,local.spec,random);
  if(out.rules.includes('parity')&&!f.parities)out.parities=values.map(d=>d%2?1:2);
  return out;
 });
 const spec=compile(engine,decorated,layout.links);
 const requested=remove===null?Math.floor(spec.size*fractions[difficulty]):remove;
 const result=carve(solution,spec,{remove:requested,budget,random});
 return {status:'ok',fields:decorated,layout,spec,difficulty,requested,searchNodes,...result};
}
 const api={compile,candidates,solveCount,mergeGivens,carve,layoutDiamond,generate};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.MonsterEngine=api;
})();
