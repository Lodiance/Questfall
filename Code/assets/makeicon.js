// 產生 Questfall Web Clip 圖示(180x180 PNG,無外部依賴)
const zlib = require('zlib');
const fs = require('fs');

const SIZE = parseInt(process.argv[3], 10) || 180;
const MASKABLE = process.argv[4] === 'maskable';
const W = SIZE, H = SIZE;
// 所有繪圖沿用 180x180 設計稿座標;取樣時把實際像素換算回設計座標。
// maskable 需在四周留安全邊界(內容縮到約 72%)。
const SCALE = (SIZE / 180) * (MASKABLE ? 0.72 : 1);
const toDesign = (v) => (v - SIZE / 2) / SCALE + 90;

// --- CRC32 ---
const crcTable = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

// --- 畫布 ---
const px = new Uint8Array(W * H * 3);
function set(x, y, r, g, b) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = r; px[i + 1] = g; px[i + 2] = b;
}
function blend(x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 3;
  px[i] = Math.round(px[i] * (1 - a) + r * a);
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + g * a);
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + b * a);
}

// 背景:深色 + 紫色徑向光暈(遊戲主色 --bg #14141b / --accent #7f77dd)
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const gx = (toDesign(x + 0.5) - 90) / 96, gy = (toDesign(y + 0.5) - 74) / 96;
    const d = Math.sqrt(gx * gx + gy * gy);
    const glow = Math.max(0, 1 - d) ** 2;
    set(x, y,
      Math.round(0x14 + glow * 0x2c),
      Math.round(0x14 + glow * 0x26),
      Math.round(0x1b + glow * 0x50));
  }
}

// 反鋸齒填色工具:以覆蓋率函式繪製
function fill(test, r, g, b) {
  const S = 3; // 3x3 supersample
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let hit = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          if (test(toDesign(x + (sx + 0.5) / S), toDesign(y + (sy + 0.5) / S))) hit++;
        }
      }
      if (hit) blend(x, y, r, g, b, hit / (S * S));
    }
  }
}

const CX = 90;
// 劍身:上細下寬的長條 + 尖端(y 20→118)
fill((x, y) => {
  if (y < 20 || y > 118) return false;
  const t = (y - 20) / 98;
  const halfW = y < 40 ? (y - 20) / 20 * 9 : 9;   // 尖端漸寬
  return Math.abs(x - CX) <= halfW && t >= 0;
}, 0xd9, 0xdc, 0xe6);

// 劍身中脊(亮線)
fill((x, y) => y >= 24 && y <= 116 && Math.abs(x - CX) <= 2.2, 0xf4, 0xf5, 0xfa);
// 劍身左側陰影
fill((x, y) => {
  if (y < 26 || y > 117) return false;
  const halfW = y < 40 ? (y - 20) / 20 * 9 : 9;
  return x - CX >= halfW - 3.2 && x - CX <= halfW;
}, 0x8d, 0x92, 0xa4);

// 護手(金色橫棒)
fill((x, y) => y >= 118 && y <= 130 && Math.abs(x - CX) <= 40
  && Math.abs(x - CX) <= 40 - Math.max(0, (y - 124)) * 1.4, 0xef, 0x9f, 0x27);
// 護手高光
fill((x, y) => y >= 119 && y <= 122 && Math.abs(x - CX) <= 37, 0xff, 0xc9, 0x6b);

// 握把
fill((x, y) => y >= 130 && y <= 158 && Math.abs(x - CX) <= 7, 0x5b, 0x46, 0x68);
// 握把纏繩
for (let k = 0; k < 5; k++) {
  const yy = 133 + k * 5.5;
  fill((x, y) => y >= yy && y <= yy + 2.4 && Math.abs(x - CX) <= 7.6, 0x3c, 0x2c, 0x47);
}

// 劍柄頭(圓)
fill((x, y) => {
  const dx = x - CX, dy = y - 163;
  return dx * dx + dy * dy <= 9.5 * 9.5;
}, 0xef, 0x9f, 0x27);
fill((x, y) => {
  const dx = x - (CX - 2.5), dy = y - 160.5;
  return dx * dx + dy * dy <= 4 * 4;
}, 0xff, 0xd2, 0x86);

// --- 編碼 PNG ---
const raw = Buffer.alloc((W * 3 + 1) * H);
let o = 0;
for (let y = 0; y < H; y++) {
  raw[o++] = 0; // filter none
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    raw[o++] = px[i]; raw[o++] = px[i + 1]; raw[o++] = px[i + 2];
  }
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const out = process.argv[2] || 'icon.png';
fs.writeFileSync(out, png);
console.log('wrote', out, png.length, 'bytes');
