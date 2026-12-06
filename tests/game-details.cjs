// Smoke checks for the game info / top settings changes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const p=require('node:path');
const html=fs.readFileSync(p.join(__dirname,'..','app','src','main','assets','index.html'),'utf8');
assert.match(html,/id="gameSettingsTop"[^>]+aria-label="Открыть настройки"/);
assert.doesNotMatch(html,/id="homeNavBtn"/);
assert.match(html,/id="gameHomeQuick"/);
assert.match(html,/\$\('gameHomeQuick'\)\.addEventListener\('click',showHome\)/);
assert.match(html,/id="gameDifficulty"/);
assert.match(html,/\$\('gameDifficulty'\)\.textContent=DIFF_NAMES\[s\.difficulty\]/);
assert.match(html,/\$\('gameSettingsTop'\)\.addEventListener\('click'/);
console.log('PASS game details and top settings smoke checks');
