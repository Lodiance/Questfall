/**
 * test/harness — 測試共用環境:離線 DOM shim + 依 build 順序載入 src 全部模組。
 * 每個 test case 以獨立 node process 執行(見 run.js),故環境天然隔離。
 * 用法:const { S, K, P, T, assert } = require('../harness');
 *       (QF / document / byId / qsa 為全域)
 * 基準獎勵設為確定值(variance=0、bonus 關閉);需要隨機的測試自行覆寫 CONFIG.reward。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const SRC = path.join(__dirname, '..', 'src');

// ---------- 最小 DOM shim ----------
const byId = {};
class El {
  constructor(t) { this.tagName = (t || 'div').toUpperCase(); this.children = []; this.parent = null; this._h = {}; this.style = {}; this.dataset = {}; this.attributes = {}; this._class = ''; this._text = ''; this.value = ''; this.files = []; this.hidden = false; this.nodeType = 1;
    const s = this;
    this.classList = {
      add: (...c) => { const x = set(s._class); c.forEach((k) => x.add(k)); s._class = [...x].join(' '); },
      remove: (...c) => { const x = set(s._class); c.forEach((k) => x.delete(k)); s._class = [...x].join(' '); },
      toggle: (c, f) => { const x = set(s._class); const on = f === undefined ? !x.has(c) : f; on ? x.add(c) : x.delete(c); s._class = [...x].join(' '); return on; },
      contains: (c) => set(s._class).has(c),
    };
  }
  get className() { return this._class; } set className(v) { this._class = v || ''; }
  get textContent() { return this._text || this.children.map((c) => c.textContent || c._text || '').join(''); } set textContent(v) { this._text = String(v); this.children = []; }
  set innerHTML(v) { this._text = v === '' ? '' : this._text; this.children = []; } get innerHTML() { return ''; }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); }
  get firstChild() { return this.children[0] || null; }
  insertBefore(c, ref) { c.parent = this; const i = ref ? this.children.indexOf(ref) : -1; if (i >= 0) this.children.splice(i, 0, c); else this.children.push(c); return c; }
  remove() { this.parent && this.parent.removeChild(this); }
  setAttribute(k, v) { this.attributes[k] = v; if (k === 'id') { this._id = v; byId[v] = this; } }
  getAttribute(k) { return this.attributes[k]; }
  addEventListener(e, fn) { (this._h[e] || (this._h[e] = [])).push(fn); }
  dispatch(e) { (this._h[e] || []).forEach((fn) => fn({ target: this, currentTarget: this, stopPropagation() {}, preventDefault() {} })); }
  click() { this.dispatch('click'); }
  focus() {}
  querySelectorAll(s) { return qsa(this, s); }
  set id(v) { this._id = v; byId[v] = this; } get id() { return this._id; }
}
function set(s) { return new Set(String(s).split(/\s+/).filter(Boolean)); }
function descend(el, o) { for (const c of el.children) { o.push(c); descend(c, o); } return o; }
function qsa(root, sel) {
  const parts = sel.trim().split(/\s+/); let scope = [root];
  if (parts[0].startsWith('#')) { const e = byId[parts[0].slice(1)]; scope = e ? [e] : []; parts.shift(); }
  const cls = parts.map((p) => p.replace(/^\./, ''));
  let all = []; scope.forEach((s) => descend(s, all));
  return all.filter((e) => cls.every((c) => e.classList.contains(c)));
}
const document = {
  createElement: (t) => new El(t),
  createTextNode: (t) => { const e = new El('#text'); e._text = String(t); e.nodeType = 3; return e; },
  getElementById: (id) => byId[id] || null,
  body: new El('body'),
  addEventListener: (e, fn) => { document._dom = fn; },
  querySelectorAll: (s) => qsa(document.body, s),
};
['page-container', 'main-nav', 'modal-layer', 'toast-layer', 'app'].forEach((id) => { const e = new El('div'); e.setAttribute('id', id); document.body.appendChild(e); });

// ---------- 全域 ----------
const store = {};
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] };
if (!global.crypto) global.crypto = require('crypto').webcrypto;
global.document = document;
global.window = { scrollTo() {}, requestAnimationFrame: (fn) => setTimeout(fn, 0), matchMedia: () => ({ matches: false }) };
global.requestAnimationFrame = (fn) => setTimeout(fn, 0);
global.URL = { createObjectURL: () => 'blob:x', revokeObjectURL() {} };
global.Blob = class {};
global.QF = { data: {}, core: {}, systems: {}, ui: { pages: {} } };
global.byId = byId;
global.qsa = qsa;

// ---------- 載入順序(需與 Code/build.js 的 BUILD_ORDER 一致)----------
const ORDER = [
  'data/config.js', 'data/continents.js', 'data/skills.js', 'data/classes.js', 'data/gacha_pools.js', 'data/bosses.js', 'data/instructors.js', 'data/recipes.js', 'data/armor.js', 'data/lore.js',
  'core/utils.js', 'core/events.js', 'core/state.js',
  'systems/tasks.js', 'systems/progression.js', 'systems/combat.js', 'systems/gacha.js', 'systems/forge.js', 'systems/pets.js', 'systems/classes.js', 'systems/importer.js', 'systems/ai_prompt.js', 'systems/battlecode.js',
  'ui/components.js', 'ui/pages/home.js', 'ui/pages/tasks.js', 'ui/pages/publish.js', 'ui/pages/import.js', 'ui/pages/worldmap.js', 'ui/pages/continent.js', 'ui/pages/tower.js', 'ui/pages/battle.js', 'ui/pages/gacha.js', 'ui/pages/inventory.js', 'ui/pages/guild.js', 'ui/pages/codex.js', 'ui/pages/settings.js', 'ui/router.js',
];
for (const f of ORDER) vm.runInThisContext(fs.readFileSync(path.join(SRC, f), 'utf8'), { filename: f });

// 基準獎勵確定化(讓固定值斷言可行;需要隨機的測試自行覆寫)
QF.data.CONFIG.reward.variance = 0;
QF.data.CONFIG.reward.bonus.baseChance = 0;
QF.data.CONFIG.reward.bonus.perRankChance = 0;

// ---------- 斷言 ----------
function assert(cond, msg) {
  if (!cond) { console.error('  ✗ ' + msg); process.exitCode = 1; }
  else console.log('  ✓ ' + msg);
}

module.exports = {
  QF, document, byId, qsa, assert,
  S: QF.core.state, K: QF.systems.combat, P: QF.systems.progression, T: QF.systems.tasks,
  F: QF.systems.forge, G: QF.systems.gacha, X: QF.systems.classes, PET: QF.systems.pets,
  A: QF.systems.aiPrompt, B: QF.systems.battlecode,
  boot: () => document._dom && document._dom(),
};
