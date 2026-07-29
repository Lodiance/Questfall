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
  documentElement: new El('html'),
  addEventListener: (e, fn) => { document._dom = fn; },
  querySelectorAll: (s) => qsa(document.body, s),
};
['page-container', 'main-nav', 'modal-layer', 'toast-layer', 'app'].forEach((id) => { const e = new El('div'); e.setAttribute('id', id); document.body.appendChild(e); });

// ---------- 全域 ----------
const store = {};
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] };
if (!global.crypto) global.crypto = require('crypto').webcrypto;
global.document = document;
/* languages 固定給 zh-TW:i18n.detect() 依此決定預設語系,測試斷言全以繁體原文為準。
 * Node 18+ 自帶唯讀的 navigator 全域(languages 會是 en-US),直接指派無效,
 * 必須用 defineProperty 覆蓋 —— 否則測試會在英文語系下比對中文字串而失敗。 */
Object.defineProperty(global, 'navigator', {
  value: { languages: ['zh-TW'], language: 'zh-TW', userAgent: 'node', platform: 'node', maxTouchPoints: 0, standalone: false },
  writable: true, configurable: true,
});
global.window = { scrollTo() {}, requestAnimationFrame: (fn) => setTimeout(fn, 0), matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, navigator: global.navigator };
global.requestAnimationFrame = (fn) => setTimeout(fn, 0);
global.URL = { createObjectURL: () => 'blob:x', revokeObjectURL() {} };
global.Blob = class {};
global.QF = { data: {}, core: {}, systems: {}, ui: { pages: {} } };
global.byId = byId;
global.qsa = qsa;

/* ---------- 載入順序 ----------
 * 直接從 build.js 的 BUILD_ORDER 解析,而非另抄一份清單 ——
 * 之前手抄版本漏了 i18n / auth / friends 等模組,測試整套掛掉才被發現。
 * build.js 結尾會自我執行 build(),故不能 require(),改讀原始碼取陣列。 */
const BUILD_JS = fs.readFileSync(path.join(__dirname, '..', 'build.js'), 'utf8');
const ORDER_SRC = BUILD_JS.match(/const BUILD_ORDER = \[([\s\S]*?)\n\];/);
if (!ORDER_SRC) throw new Error('harness:無法從 build.js 解析 BUILD_ORDER');
const ORDER = ORDER_SRC[1].match(/'([^']+\.js)'/g).map((s) => s.slice(1, -1));
for (const f of ORDER) vm.runInThisContext(fs.readFileSync(path.join(SRC, f), 'utf8'), { filename: f });

/* 測試一律走 offline 模式(同 build.js 的離線版覆寫)。
 * online 模式下 boot() 會走 Supabase 登入牆而不建存檔,測到的就不是遊戲邏輯了。 */
QF.data.CONFIG.cloud.mode = 'offline';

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
