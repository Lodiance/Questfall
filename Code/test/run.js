#!/usr/bin/env node
/**
 * test/run.js — 依序執行 test/cases/*.test.js(各自獨立 node process,環境隔離)。
 * 用法:node test/run.js   (於 Code/ 下:node test/run.js)
 * 任一斷言失敗 → 整體 exit 1。
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'cases');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.test.js')).sort();
let totalPass = 0, totalFail = 0, suitesFailed = 0;

for (const f of files) {
  let out = '', crashed = false;
  try { out = execFileSync('node', [path.join(dir, f)], { encoding: 'utf8' }); }
  catch (e) { out = (e.stdout || '') + (e.stderr || ''); crashed = true; }
  const pass = (out.match(/✓/g) || []).length;
  const fail = (out.match(/✗/g) || []).length;
  totalPass += pass; totalFail += fail;
  const bad = fail > 0 || crashed;
  if (bad) suitesFailed++;
  console.log(`${bad ? 'FAIL' : 'PASS'}  ${f.replace('.test.js', '').padEnd(16)} ${pass}✓ ${fail}✗`);
  if (bad) {
    out.split('\n').filter((l) => l.includes('✗') || /Error|not defined|undefined/.test(l)).forEach((l) => console.log('        ' + l.trim()));
  }
}

console.log(`\n總計:${totalPass} ✓ / ${totalFail} ✗ · ${files.length} 套件(${suitesFailed} 失敗)`);
process.exit(totalFail > 0 || suitesFailed > 0 ? 1 : 0);
