// 골목 창의 그림: 여섯 가게의 앞모습을 두 채씩 세 줄로 세운다. 이름, 표시, 누르는 단추는 ui-alley.js가 그 위에 얹는다.
import { SHOP_TYPES } from './data.js';
import { NIGHT, css, mix, rgb, skyColors } from './sky.js';

const INK = '#3b2b2b', FADED = [120, 112, 108]; // FADED: 아직 안 연 가게는 이 색으로 빛이 바랬다
const ALLEY_W = 130, LOT_H = 62; // 그림의 폭과 가게 한 줄의 높이(px)
const FACADE = { bunsik: '#ffe2ae', cafe: '#fbe4e0', clothes: '#e4d9f3', conv: '#dcedfa', pc: '#3c4672', bath: '#cfeee4' }; // 가게 앞벽의 색

// lots: 왼쪽 위부터 [{ type, open: 연 가게인지, goods: 창가에 놓을 그림 이름들, keeper: 점장의 종, pet: 가게 앞에 서 있는 친구의 종 }]
export function drawAlley(canvas, atlas, lots, sky, dark) {
  canvas.width = ALLEY_W; canvas.height = LOT_H * Math.ceil(lots.length / 2);
  const g = canvas.getContext('2d'), night = dark > 0.5, { top, low } = skyColors(sky);
  const tint = c => css(mix(c, NIGHT, dark * 0.55)), shade = c => tint(rgb(c));
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  for (let i = 0; i < 5; i++) R(0, i * 6, ALLEY_W, 6, css(mix(top, low, i / 4)));
  R(0, 30, ALLEY_W, canvas.height, shade('#a8d48e'));
  for (const [x, y] of [[18, 3], [92, 7]]) { R(x, y + 2, 13, 3, shade('#ffffff')); R(x + 3, y, 7, 3, shade('#ffffff')); } // 구름
  for (let y = 47, r = 0; y < canvas.height; y += LOT_H, r++) { // 줄마다 가게 앞의 길
    R(0, y, ALLEY_W, 15, shade('#e9cfa4')); R(0, y, ALLEY_W, 1, shade('#b0905f')); R(0, y + 14, ALLEY_W, 1, shade('#c9a875'));
    for (let x = 6 + (r % 2) * 5; x < ALLEY_W; x += 12) R(x, y + 5 + (x % 3) * 2, 3, 1, shade('#d2b384'));
  }

  lots.forEach(({ type, open, goods, keeper, pet }, i) => {
    const x = 4 + (i % 2) * 64, y = Math.floor(i / 2) * LOT_H + 10, { icon, awning: [main, light, low] } = SHOP_TYPES[type];
    const paint = c => tint(open ? rgb(c) : mix(rgb(c), FADED, 0.55));
    // 벽과 지붕
    R(x, y, 58, 38, INK); R(x + 1, y + 1, 56, 36, paint(FACADE[type])); R(x + 1, y + 34, 56, 3, paint(low));
    R(x - 1, y - 2, 60, 4, INK); R(x, y - 1, 58, 2, paint(low));
    // 차양
    R(x - 1, y + 7, 60, 9, INK);
    for (let k = 0; k < 58; k += 8) { const w = Math.min(8, 58 - k), c = paint((k / 8) % 2 ? light : main); R(x + k, y + 8, w, 6, c); R(x + k + 1, y + 14, w - 2, 1, c); }
    // 문
    R(x + 4, y + 17, 15, 21, INK); R(x + 5, y + 18, 13, 20, paint('#9a6842')); R(x + 7, y + 20, 9, 8, open ? (night ? '#ffd98a' : '#bfe0f2') : '#5f5a58'); R(x + 15, y + 30, 2, 2, paint('#ffd34d'));
    // 창가: 진열한 것과 점장의 얼굴. 안 연 가게는 셔터가 내려와 있다.
    R(x + 23, y + 17, 31, 18, INK);
    if (open) {
      R(x + 24, y + 18, 29, 16, night ? '#fff0c4' : '#fff7ea'); R(x + 24, y + 31, 29, 3, paint('#d19a62'));
      goods.slice(0, keeper ? 1 : 2).forEach((name, k) => g.drawImage(atlas[name], x + 23 + k * 15, y + 16));
      if (keeper) g.drawImage(atlas[`pet_${keeper}_a`], 6, 0, 10, 10, x + 41, y + 21, 10, 10);
    } else for (let k = 0; k < 16; k += 3) { R(x + 24, y + 18 + k, 29, 2, shade('#a9a19c')); R(x + 24, y + 20 + k, 29, 1, shade('#8a827e')); }
    // 간판
    R(x + 2, y - 10, 18, 18, INK); R(x + 3, y - 9, 16, 16, open ? '#fff7ea' : '#cfc7c1');
    g.globalAlpha = open ? 1 : 0.45; g.drawImage(atlas[icon], x + 3, y - 9); g.globalAlpha = 1;
    if (pet) { const img = atlas[`pet_${pet}_a`]; g.drawImage(img, x + 7, y + 40 - img.height); }
  });
}
