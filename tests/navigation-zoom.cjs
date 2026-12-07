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
assert.match(gradle,/versionCode = 83/);
assert.match(gradle,/versionName = "6\.5\.15"/);
console.log('Navigation + board-only pinch zoom + pause semantics PASS');
