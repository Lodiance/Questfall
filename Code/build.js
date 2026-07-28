#!/usr/bin/env node
/**
 * Questfall 建置腳本 — 將 src/ 合併為單一離線 HTML(規格原則 5)
 * 用法:node build.js  →  dist/questfall.html
 * 無 npm 依賴。
 */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const DIST = path.join(__dirname, 'dist');

/** JS 合併順序(依賴由上而下:data → core → systems → ui) */
const BUILD_ORDER = [
  // data(§13.4 靜態資料區)
  'data/config.js',
  'data/continents.js',
  'data/skills.js',
  'data/classes.js',
  'data/gacha_pools.js',
  'data/bosses.js',
  'data/instructors.js',
  'data/recipes.js',
  'data/armor.js',
  'data/lore.js',
  // core
  'core/utils.js',
  'core/events.js',
  'core/state.js',
  // systems
  'systems/tasks.js',
  'systems/progression.js',
  'systems/combat.js',
  'systems/gacha.js',
  'systems/forge.js',
  'systems/pets.js',
  'systems/classes.js',
  'systems/importer.js',
  'systems/ai_prompt.js',
  'systems/battlecode.js',
  'systems/cloud.js',      // Supabase client + Auth
  'systems/cloudsync.js',  // 存檔雲端拉/推 + profiles
  'systems/social.js',     // 好友 + 好友排行榜
  // ui
  'ui/components.js',
  'ui/pages/auth.js',      // 登入/註冊登入牆
  'ui/pages/home.js',
  'ui/pages/tasks.js',
  'ui/pages/publish.js',
  'ui/pages/import.js',
  'ui/pages/worldmap.js',
  'ui/pages/continent.js',
  'ui/pages/tower.js',
  'ui/pages/battle.js',
  'ui/pages/gacha.js',
  'ui/pages/inventory.js',
  'ui/pages/guild.js',
  'ui/pages/codex.js',
  'ui/pages/friends.js',   // 好友 + 好友排行榜
  'ui/pages/settings.js',
  'ui/router.js', // router 最後載入並啟動 app
];

const CSS_FILES = ['styles/main.css'];

function read(rel) {
  return fs.readFileSync(path.join(SRC, rel), 'utf8');
}

function assemble(js, css) {
  let html = read('template.html');
  html = html.replace('/*INJECT:CSS*/', () => css);
  html = html.replace('/*INJECT:JS*/', () => js);
  return html;
}

function build() {
  const js = BUILD_ORDER
    .map((f) => `/* ===== ${f} ===== */\n${read(f)}`)
    .join('\n');
  const css = CSS_FILES.map(read).join('\n');

  fs.mkdirSync(DIST, { recursive: true });

  // 1) 線上版(mode 依 config = online):Vercel 入口 index.html 的來源
  const online = assemble(js, css);
  const outOnline = path.join(DIST, 'questfall.html');
  fs.writeFileSync(outOnline, online);
  console.log(`✔ 已產出 ${outOnline}(${(online.length / 1024).toFixed(1)} KB)`);

  // 2) 離線版:同一份程式,結尾覆寫 mode='offline'(免登入、純本地)。
  //    供線上「下載離線版」抓取後注入存檔;需與 index.html 一併部署到站台根目錄。
  const jsOffline = js + "\n/* ===== offline 覆寫 ===== */\nQF.data.CONFIG.cloud.mode = 'offline';\n";
  const offline = assemble(jsOffline, css);
  const outOffline = path.join(DIST, 'questfall-offline.html');
  fs.writeFileSync(outOffline, offline);
  console.log(`✔ 已產出 ${outOffline}(${(offline.length / 1024).toFixed(1)} KB)`);
}

build();
