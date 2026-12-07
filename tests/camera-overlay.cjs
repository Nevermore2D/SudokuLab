'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
assert.match(html,/<div class="boardWorld" id="boardWorld"><div class="boardGrid" id="boardGrid"><\/div><svg id="overlay"[^>]*><\/svg><\/div><button id="boardZoomReset"/,'Grid and rule graphics must share one camera; reset is outside it');
assert.match(html,/\.board\.hintTour \.boardWorld\{transform:translate\(var\(--cam-x/);
assert.match(html,/\.board:not\(\.hintTour\) \.boardWorld\{transform:translate\(var\(--player-x/);
assert.match(html,/\.boardWorld>\.boardGrid,\.boardWorld>\.gridOverlay\{transform:none;transition:none;/);
assert.doesNotMatch(html,/\.board(?:\.hintTour|:not\(\.hintTour\)) \.boardGrid/);
assert.match(html,/\.gameInfo>\.gameIdentity\{white-space:normal;overflow:visible/);
assert.match(html,/new DOMMatrixReadOnly\(getComputedStyle\(world\)\.transform\)/);
console.log('PASS: shared camera layer, separate fixed controls, wrapping rule title');
// Exercise actual camera math, not just CSS declarations.
const vm=require('node:vm');
const fn=vm.runInNewContext(html.slice(html.indexOf('function fitHintCamera('),html.indexOf('function updateHintCamera('))+'\nfitHintCamera');
for(const n of [4,6,9]){
 const sp={id:'classic',n};
 for(let a=0;a<n*n;a++)for(let b=0;b<n*n;b++){
  const {zoom,tx,ty}=fn(sp,[a,b],true);
  assert.ok(zoom>=1&&zoom<=1.7);
  const side=n/zoom;
  for(const t of [tx,ty]){
   const origin=n/2-side/2-t/100*side;
   assert.ok(Math.abs(origin-Math.round(origin))<1e-8,'Viewport starts at a cell boundary');
   assert.ok(origin>=-1e-8&&origin+side<=n+1e-8,'Viewport stays inside board');
  }
  for(const i of [a,b]){
   const x=i%n/n,y=Math.floor(i/n)/n;
   for(const [v,t] of [[x,tx],[y,ty]]){
    assert.ok((v-.5)*zoom+.5+t/100>=-1e-8);
    assert.ok((v+1/n-.5)*zoom+.5+t/100<=1+1e-8);
   }
  }
 }
 assert.equal(fn(sp,[0],true).zoom,n/Math.ceil(n/1.7));
 assert.equal(fn(sp,[0,n*n-1],true).zoom,1);
 assert.equal(fn(sp,[0],false).zoom,1);
}
assert.match(html,/fitHintCamera\(sp,cells,prefs\.animateHints\)/,'Camera must work for all proof stages');
console.log('PASS: camera bounds for all square cell pairs and preference toggle');
const coords=[];
for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++)if(Math.abs(q+r)<=3)coords.push([q,r]);
const hex={id:'septoku',n:7,coords};
for(let a=0;a<coords.length;a++)for(let b=0;b<coords.length;b++){
 const {zoom,tx,ty}=fn(hex,[a,b],true);
 for(const i of [a,b]){
  const [q,r]=coords[i],x=Math.sqrt(3)*(q+r/2)/12.38,y=1.5*r/12.38;
  assert.ok(Math.abs(x*zoom+tx/100)+Math.sqrt(3)/2/12.38*zoom<=.5+1e-8);
  assert.ok(Math.abs(y*zoom+ty/100)+1/12.38*zoom<=.5+1e-8);
 }
}
console.log('PASS: Septoku camera bounds for all cell pairs');

assert.match(html,/#board\{overflow:hidden;overflow:clip;contain:paint/);
assert.match(html,/board\.scrollLeft=0;board\.scrollTop=0/);

 // Check every intermediate frame, not merely the endpoints. Cover both
 // single-cell corner flights and changes in scale between broad deductions.
 const camera=vm.runInNewContext(html.slice(html.indexOf('function fitHintCamera('),html.indexOf('function updateHintCamera('))+'\n({fitHintCamera,clampCameraPose,interpolateCameraPose,cameraContainsCells,chooseHintCameraPose,sameCameraPose})');
 let frames=0;
 function checkPose(p){
  assert.ok(p.zoom>=1&&p.zoom<=2.4);
  const limit=(p.zoom-1)*50;
  assert.ok(Math.abs(p.tx)<=limit+1e-8,'Horizontal background exposed');
  assert.ok(Math.abs(p.ty)<=limit+1e-8,'Vertical background exposed');
 }
 for(const sp of [{id:'classic',n:4,size:16},{id:'classic',n:6,size:36},{id:'classic',n:9,size:81},{...hex,size:coords.length}]){
  const poses=Array.from({length:sp.size},(_,i)=>camera.fitHintCamera(sp,[i],true));
  for(let a=0;a<sp.size;a++)for(let b=0;b<sp.size;b++){
   const desired=camera.fitHintCamera(sp,[a,b],true);
   const target=camera.chooseHintCameraPose(sp,[a,b],desired,poses[a]);
   assert.ok(camera.cameraContainsCells(sp,[a,b],target),'All proof cells remain visible in final pose');
   if(camera.cameraContainsCells(sp,[a,b],poses[a]))assert.equal(target,poses[a],'Do not move a camera that already shows the proof');
   for(let f=0;f<=24;f++){
    checkPose(camera.interpolateCameraPose(poses[a],poses[b],f/24));
    checkPose(camera.interpolateCameraPose(poses[a],target,f/24));
    frames+=2;
   }
  }
 }
 for(const from of [{zoom:1,tx:0,ty:0},{zoom:2.4,tx:70,ty:-70}]){
  const to={zoom:1.5,tx:-25,ty:25};
  for(let f=0;f<=100;f++)checkPose(camera.interpolateCameraPose(from,to,f/100));
 }
 assert.match(html,/function stopHintFlight\(\)\{[\s\S]*?cancelAnimationFrame\(hintCameraFrame\)/);
 assert.match(html,/if\(hintCameraFrame\)cancelAnimationFrame\(hintCameraFrame\);\s*hintCameraFrame=0;hintCameraGoal=goal/);
 assert.match(html,/if\(!hint.hidden&&coachLayoutKey===layoutKey\)return/);
 assert.match(html,/#boardWorld\{overflow:visible;transition:none!important/);
 console.log('PASS: '+frames+' intermediate camera frames, stable composition and viewport');
