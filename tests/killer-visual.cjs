'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.resolve(__dirname,'../app/src/main/assets/index.html'),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length>=3);
const ctx={console,setTimeout,clearTimeout};ctx.globalThis=ctx;
vm.createContext(ctx);
vm.runInContext(scripts[1][1],ctx,{timeout:10000});
const E=ctx.SudokuEngine;
const ui=scripts[2][1];
const start=ui.indexOf('function cagePaletteIndexes('),end=ui.indexOf('function renderBoard(',start);
assert.ok(start>0&&end>start,'cage coloring and renderer must exist');
ctx.prefs={highlightSame:true};ctx.selected=-1;ctx.wrongCells=new Set();ctx.hintStep=null;
ctx.hasRule=(sp,r)=>sp.rules?sp.rules.includes(r):sp.id===r;
vm.runInContext(ui.slice(start,end),ctx,{timeout:10000});
function checkAdjacent(sp,tones){
 assert.equal(tones.length,sp.cages.length);
 let links=0;
 function test(i,j){const a=sp.cageAt[i],b=sp.cageAt[j];if(a<0||b<0||a===b)return;links++;assert.notEqual(tones[a],tones[b],`neighboring cages ${a}/${b} must differ`);}
 if(sp.id==='septoku'){
  const loc=new Map(sp.coords.map((v,i)=>[v.join(','),i]));
  sp.coords.forEach(([q,r],i)=>{for(const [dq,dr] of [[1,-1],[1,0],[0,1]]){const j=loc.get([q+dq,r+dr].join(','));if(j!==undefined)test(i,j);}});
 }else for(let i=0;i<sp.size;i++){
  if(i%sp.n<sp.n-1)test(i,i+1);
  if(i+sp.n<sp.size)test(i,i+sp.n);
 }
 assert.ok(links>0);
}
(async()=>{
 const sq=await E.generatePuzzle('combo','beginner',()=>{},'KILLER_VISUAL_654_SQ',['killer','parity'],'classic');
 const sp=E.makeSpec('combo',sq.cages,sq.parities,['killer','parity'],'classic');
 const tones=ctx.cagePaletteIndexes(sp);
 checkAdjacent(sp,tones);
 const svg=ctx.cageBorderSvg(sq,sp,tones);
 assert.ok(svg.includes('cageEdge'));
 assert.match(svg,/--cage-color:var\(--cage-palette-/);
 // At a cage junction, the left cell's right line and the right cell's left
 // line must have distinct coordinates, separated by the 2 * inset.
 let checked=false;
 for(let r=0;r<sp.n&&!checked;r++)for(let c=0;c<sp.n-1&&!checked;c++){
  const a=r*sp.n+c,b=a+1;
  if(sp.cageAt[a]===sp.cageAt[b])continue;
  const x=(c+1)*100/sp.n;
  const re=/d="M([\d.]+) ([\d.]+) V([\d.]+)"/g;
  const v=[...svg.matchAll(re)].map(m=>Number(m[1]));
  assert.ok(v.some(vx=>Math.abs(vx-(x-.64))<.003),'first dashed boundary missing');
  assert.ok(v.some(vx=>Math.abs(vx-(x+.64))<.003),'second dashed boundary missing');
  checked=true;
 }
 assert.ok(checked,'must find two cages sharing vertical side');
 const he=await E.generatePuzzle('combo','beginner',()=>{},'KILLER_VISUAL_654_HEX',['killer','parity'],'septoku');
 const spHex=E.makeSpec('combo',he.cages,he.parities,['killer','parity'],'septoku');
 const hexTones=ctx.cagePaletteIndexes(spHex);
 checkAdjacent(spHex,hexTones);
 const markup=ctx.hexBoard(he,spHex,new Set(),new Set(),0,hexTones);
 assert.ok((markup.match(/class="hexCageOutline"/g)||[]).length>20);
 assert.ok(markup.includes('--cage-color:var(--cage-palette-'));
 assert.match(html,/\.hexCageOutline\{stroke:var\(--cage-line\);stroke-width:\.040/);
 assert.match(html,/\.hexCageEdgeBase\{stroke:var\(--bg\);stroke-width:\.082/);
 assert.match(html,/id="killerColored"/);
 assert.match(html,/killerColored:false/);
 assert.match(html,/classList\.toggle\('killer-colored',prefs\.killerColored\)/);
 assert.match(html,/--cage-line:color-mix\(in srgb,var\(--accent\)/);
 console.log('Killer UI PASS: double dashed square edges, thin hex edges, 6-color adjacency and preferences');
})().catch(err=>{console.error(err);process.exitCode=1;});
