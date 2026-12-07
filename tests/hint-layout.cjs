'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.resolve(__dirname, '../app/src/main/assets/index.html'), 'utf8');
assert.match(html, /area\.style\.setProperty\('--hint-cols','1'\)/, 'Evidence uses one column');
assert.match(html, /#hintFacts:not\(\[hidden\]\)\{\s*grid-template-columns:minmax\(0,1fr\)!important/);
assert.match(html, /hintPanel:not\(\[hidden\]\),\s*body\.hint-mode \.hintPanel:not\(\[hidden\]\):has\(\.hintFacts:not\(\[hidden\]\)\)\{/,'Same size with or without facts');
assert.match(html, /body\.drawer-rules \.modeRules\[open\] \.modeRulesBody\{[\s\S]*?overflow:auto/,'Rules have their own scroll area');
assert.match(html, /grid-auto-rows:max-content!important/, 'Grid rows size to their content');
assert.match(html, /\.hintFacts \.hintFact\{[\s\S]*?height:auto!important;[\s\S]*?overflow:visible!important/, 'Cards must not clip text');
assert.match(html, /\.hintFacts \.hintFact span\{[\s\S]*?overflow-wrap:anywhere!important/, 'Explanation words wrap inside tiles');
assert.match(html, /area\.dataset\.scrollKey===scrollKey&&area\.childElementCount===step\.facts\.length/,'Tapping a candidate preserves DOM and scroll');
assert.match(html, /scroll\.dataset\.key=key;if\(newStep\)scroll\.scrollTop=0/,'Reset scroll only when changing proof step');
assert.match(html, /if\(child===hint&&!hint\.hidden\)continue/,'Avoid cyclic board and hint layout sizing');
assert.match(html, /height:auto!important;min-height:0!important;max-height:var\(--hint-room,40dvh\)!important/,'Hint panel height follows content within available room');
console.log('PASS: hint cards grow to fit text and scroll without clipping');

 // Inspect the last effective proof-row rules rather than old overridden styles.
 const lastRule=selector=>{
  const css=html.slice(html.indexOf('<style>'),html.indexOf('</style>'));
  const i=css.lastIndexOf(selector+'{');
  assert.ok(i>=0,'Missing '+selector);
  return css.slice(i,css.indexOf('}',i)+1);
 };
 const row=lastRule('body.hint-mode .hintPanel #hintFacts .hintFact');
 const label=lastRule('body.hint-mode .hintPanel #hintFacts .hintFact b');
 const reason=lastRule('body.hint-mode .hintPanel #hintFacts .hintFact span');
 assert.match(row,/display:flex!important;flex-direction:row!important/);
 assert.match(row,/gap:6px!important/);
 assert.doesNotMatch(row,/grid-template-columns/,'No fixed-width label column');
 assert.match(label,/flex:0 0 auto;width:auto;min-width:0;max-width:40%/);
 assert.match(reason,/flex:1 1 0%;width:auto;min-width:0/);
 assert.match(lastRule('body.hint-mode main'),/justify-content:flex-start/);
 assert.match(lastRule('body.hint-mode .hintPanel .hintScroll'),/padding:0/);
 console.log('PASS: intrinsic label width, compact proof rows, no distributed screen gaps');
