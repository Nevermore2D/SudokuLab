'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'app/src/main/assets/index.html'),'utf8');
const android=fs.readFileSync(path.join(root,'app/src/main/java/org/sudokulab/app/MainActivity.kt'),'utf8');
const gradle=fs.readFileSync(path.join(root,'app/build.gradle.kts'),'utf8');
for(const id of ['puzzleHubBackdrop','hubModeGrid','hubDifficultyGrid','hubGenerate','hubContinue','hubBack','hubSeedPanel','hubSeedContent','hubCustom','settingsHubBackdrop','settingsHubBack','settingsHubContent','gameHomeQuick','boardZoomReset']){
 assert.ok(html.includes(`id="${id}"`),`Missing new navigation element ${id}`);
}
assert.match(html,/main>\.setup[^}]*display:none!important/,'In-game generator must not occupy puzzle screen');
assert.match(html,/\$\('homeNew'\)\.addEventListener\('click',showPuzzleHub\)/,'Home -> puzzle hub transition missing');
assert.match(html,/\$\('homeStats'\)\.addEventListener\('click',openStats\)/,'Stats must be reachable directly from home');
assert.match(html,/\$\('hubSeedContent'\)\.appendChild\(document\.querySelector\('#newGameGallery \.seedTools'\)\)/,'Seed tools should live in the puzzle hub');
assert.match(html,/\$\('settingsHubContent'\)\.appendChild\(\$\('optionsPanel'\)\)/,'Settings must be mounted in the settings hub');
assert.match(html,/\$\('gameHomeQuick'\)\.addEventListener\('click',showHome\)/,'The game must expose a menu shortcut');
assert.match(html,/\$\('puzzleHubBackdrop'\)\.hidden&&\$\('settingsHubBackdrop'\)\.hidden/,'Clock must pause behind hub screens');
assert.match(html,/maximum-scale=1, user-scalable=no/,'Browser page pinch zoom must be disabled');
assert.match(html,/#board\{touch-action:none\}/,'Board must own touch zoom gestures');
assert.match(html,/boardZoom=1,boardPanX=0,boardPanY=0/,'Board-local zoom state missing');
assert.match(html,/touchmove[^\n]*e=>\{/,'Board pinch move handler missing');
assert.match(html,/sudoku-board-reset-zoom/,'Board zoom must be reset when opening a different puzzle');
assert.match(android,/setSupportZoom\(false\)/,'Android WebView should not zoom the entire app');
assert.match(android,/builtInZoomControls = false/);
assert.match(android,/displayZoomControls = false/);
assert.match(gradle,/versionCode = 88/);
assert.match(gradle,/versionName = "6\.5\.20"/);
console.log('Navigation + board-only pinch zoom + pause semantics PASS');

 // Android 8+ uses adaptive launcher resources for every launcher mask.
 const res=path.join(root,'app/src/main/res');
 const manifest=fs.readFileSync(path.join(root,'app/src/main/AndroidManifest.xml'),'utf8');
 assert.match(manifest,/android:icon="@mipmap\/ic_launcher"/);
 assert.match(manifest,/android:roundIcon="@mipmap\/ic_launcher_round"/);
 for(const api of [26,33])for(const name of ['ic_launcher','ic_launcher_round']){
  const icon=fs.readFileSync(path.join(res,'mipmap-anydpi-v'+api,name+'.xml'),'utf8');
  assert.match(icon,/<adaptive-icon\b/);
  assert.match(icon,/<background android:drawable="@drawable\/ic_launcher_background"/);
  assert.match(icon,/<foreground android:drawable="@drawable\/ic_launcher_foreground"/);
  if(api===33)assert.match(icon,/<monochrome android:drawable="@drawable\/ic_launcher_monochrome"/);
 }
 const foreground=fs.readFileSync(path.join(res,'drawable/ic_launcher_foreground.xml'),'utf8');
 assert.match(foreground,/android:viewportWidth="108" android:viewportHeight="108"/);
 assert.match(foreground,/#163D62/);
 assert.match(foreground,/#7FC8FF/);
 assert.match(foreground,/M46.5,31.5 V76.5 M61.5,31.5 V76.5 M31.5,46.5 H76.5 M31.5,61.5 H76.5/);
 assert.match(fs.readFileSync(path.join(res,'drawable/ic_launcher_background.xml'),'utf8'),/#0E1420/);
 assert.match(fs.readFileSync(path.join(res,'drawable/ic_launcher_monochrome.xml'),'utf8'),/<vector\b/);
 console.log('Launcher adaptive icons and theme resources PASS');

assert.ok(foreground.includes('M36.5,35.8 L39,34.8 V42.7 M36.4,42.7 H41.6 M55.8,49.8 V58.2 M55.8,49.8 L50.5,55.3 H57.5 M65.8,65 H72.3 L67.8,73.4'),'Launcher contains three given digits');
assert.ok(fs.readFileSync(path.join(res,'drawable/ic_launcher_monochrome.xml'),'utf8').includes('M36.5,35.8 L39,34.8 V42.7 M36.4,42.7 H41.6 M55.8,49.8 V58.2 M55.8,49.8 L50.5,55.3 H57.5 M65.8,65 H72.3 L67.8,73.4'),'Themed launcher retains digits');
