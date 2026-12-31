// 가게 바깥: 하늘, 이웃집, 차양과 간판, 골목길. 가게 캔버스 뒤에 깔리는 캔버스 하나이고, 픽셀 크기가 가게와 같다. 창밖 풍경(sky.js)과 같은 시각과 계절을 쓴다.
// 하늘(back)과 거리(town)는 크기, 시각, 가게가 바뀔 때만 다시 그려 둔다. 매 프레임에는 별, 구름, 지나가는 사람, 떨어지는 것만 그린다.
// 자리가 좁으면(폰이 작거나 가게가 크면) 집과 길은 빠지고 차양만 남는다.
import { PETS, SHOP_TYPES } from './data.js';
import { PET_IDS, dressedSprite, wearSprite } from './sprites.js';
import { NIGHT, css, mix, rgb, skyColors } from './sky.js';
import { HAT_ROOM } from './render.js';

const INK = '#3b2b2b', SNOW = '#ffffff';

// 이웃집: 왼쪽부터 되풀이해서 세운다. gable은 세모 지붕, flat은 납작한 지붕과 굴뚝
const HOUSES = [
  { w: 25, h: 17, wall: '#f6dcb4', roof: '#d4694a', dark: '#a84c34', gable: true },
  { w: 22, h: 21, wall: '#e8c9a8', roof: '#8a6a9c', dark: '#6b4f7c' },
  { w: 27, h: 15, wall: '#fbe9c8', roof: '#6f9a6a', dark: '#527a50', gable: true },
  { w: 23, h: 20, wall: '#dfc3b6', roof: '#5f7fa8', dark: '#466389', gable: true },
  { w: 26, h: 16, wall: '#f3d7a2', roof: '#b5794a', dark: '#8c5a34' },
  { w: 24, h: 18, wall: '#efd9c4', roof: '#c65b6c', dark: '#9c4050', gable: true },
];
// 계절마다 다른 풀밭 [바탕, 풀, 점점이 떨어진 꽃], 나뭇잎 [밝은 쪽, 그늘], 떨어지는 것 [색, 떨어지는 빠르기(px/초)]
// 겨울에는 눈이 덮여서 풀도 꽃도 없다. 눈밭에 점점이 찍으면 발자국처럼 보인다.
const GROUND = {
  spring: ['#a8d48e', '#8cc276', '#f7a8c0'], summer: ['#86c26e', '#69a856', '#ffd34d'],
  autumn: ['#cdb06a', '#b39550', '#e8852f'], winter: ['#f4f7fb'],
};
const LEAVES = { spring: ['#f7a8c0', '#e588a6'], summer: ['#5fa556', '#438440'], autumn: ['#e08a35', '#bd6526'], winter: ['#6f9c78', '#557d5e'] };
const FALLING = { spring: ['#fbd0dc', 5], autumn: ['#e8852f', 6], winter: [SNOW, 5] };

// 길가에 놓인 것들. 글자 한 칸이 픽셀 하나이고, n과 N은 계절의 나뭇잎 색이다.
const COLORS = { k: INK, y: '#ffe9a0', Y: '#8f929c', w: SNOW, g: '#7b7e8a', G: '#5f626e', r: '#e2432c', R: '#a82a1c', b: '#9a6842', B: '#6b4329', t: '#d19a62', o: '#f58a1f', O: '#cf6410', c: '#fbe3bf' };
const ART = {
  lamp: ['..kkkkk..', '.kYYYYYk.', '.kyyyyyk.', '.kywwyyk.', '.kyyyyyk.', '..kkkkk..', ...Array(11).fill('...kgk...'), '..kgggk..', '..kkkkk..'],
  mailbox: ['..kkkkkk..', '.krrrrrrk.', 'krrrrrrrrk', 'krwwwwwwrk', 'krrrrrrrrk', 'krrrrrrrRk', 'kRRRRRRRRk', '.kkkkkkkk.', '...kbbk...', '...kbbk...', '...kbbk...', '..kkkkkk..'],
  bench: ['kkkkkkkkkkkkkkkkkk', 'kbbbbbbbbbbbbbbbbk', 'kkkkkkkkkkkkkkkkkk', 'kttttttttttttttttk', 'kbbbbbbbbbbbbbbbbk', 'kkkkkkkkkkkkkkkkkk', '.kGk..........kGk.', '.kGk..........kGk.', '.kkk..........kkk.'],
  pot: ['..kkkkk...', '.knnNnnk..', 'knNnnnNnk.', 'knnnNnnnk.', '.kknnnkk..', '..kooook..', '..koOOOk..', '...kkkk...'],
  tree: ['.....kkkkkk.....', '...kknnnnnnkk...', '..knnnNnnnnnnk..', '.knnNnnnnNnnnnk.', '.knnnnnnnnNnnnk.', 'knnnNnnnNnnnnnnk', 'knNnnnnnnnnNnnnk', '.knnnnNnnnnnnNk.', '.kkNnnnnnNnnnkk.', '...kkkNNkkkk....', '.....kbbk.......', '.....kbBk.......', '.....kbbk.......', '....kkbBkk......', '....kkkkkk......'],
  fir: ['.......kk.......', '......kwwk......', '.....knwwnk.....', '.....knnnnk.....', '....kwwnnwwk....', '....knnnnnnk....', '...kwwnnnnwwk...', '...knnnNnnnnk...', '..kwwwnnnwwwwk..', '..knnnnnNnnnnk..', '..kkkkkkkkkkkk..', '......kbbk......', '......kkkk......'],
  fence: ['.kk....kk....', 'kcck..kcck...', 'kccckkkccckkk', 'kcccccccccccc', 'kccckkkccckkk', 'kcccccccccccc', 'kccckkkccckkk', 'kcck..kcck...', 'kkkk..kkkk...'],
};

const BED = 4, WALK_H = 20; // 가게 앞의 화단과 보도블록의 폭(px)
const CLEAR = 12; // 이웃집 지붕 위로 비워 두는 하늘(px). 작은 폰에서도 해와 달과 구름이 보이게
const STEP = 13; // 지나가는 사람의 빠르기(px/초)

// 간판 글자: 한 번 그린 다음 흐린 가장자리를 버려서 픽셀이 또렷한 그림으로 만든다. 글자가 있는 줄만 남겨서 간판 가운데에 맞춘다.
function stamp(name) {
  const font = 'bold 11px Galmuri11', c = document.createElement('canvas'), k = c.getContext('2d', { willReadFrequently: true });
  k.font = font;
  const w = c.width = Math.max(1, Math.ceil(k.measureText(name).width)), h = c.height = 14;
  k.font = font; k.fillText(name, 0, 11); // 크기를 바꾸면 글꼴이 풀린다
  const img = k.getImageData(0, 0, w, h), px = img.data, inked = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] <= 96) { px[i + 3] = 0; continue; }
    [px[i], px[i + 1], px[i + 2]] = rgb(INK); px[i + 3] = 255;
    inked.push(Math.floor(i / 4 / w));
  }
  k.putImageData(img, 0, 0);
  const top = inked[0] ?? 0, out = document.createElement('canvas');
  out.width = w; out.height = (inked.at(-1) ?? 0) - top + 1;
  out.getContext('2d').drawImage(c, 0, -top);
  return out;
}

export function createOutside(canvas, atlas) {
  const g = canvas.getContext('2d'), back = document.createElement('canvas'), town = document.createElement('canvas');
  let box = null, seen = {}, key = ''; // box: 자리 { w, h, shop: { x, y, w, h } } (px), seen·key: 다시 그릴지 가리는 값
  // 글꼴은 게임이 켜진 뒤에 도착할 수 있다. 그때 간판을 다시 그린다.
  document.fonts?.load('bold 11px Galmuri11', '가').then(() => { seen = {}; key = ''; });

  // 자리를 정한다. shop은 이 캔버스 위에서 가게가 놓인 네모이다.
  function fit(next) {
    box = next; seen = {}; key = '';
    for (const c of [canvas, back, town]) { c.width = box.w; c.height = box.h; }
  }

  // 해와 달은 왼쪽에서 떠서 오른쪽으로 진다. 간판에 가리지 않게 그 위의 좁은 하늘로 지나간다.
  const orbAt = ({ sunT, moonT }) => { const t = sunT ?? moonT, up = box.shop.y; return { x: Math.round(8 + t * (box.w - 22)), y: Math.round(Math.max(2, up * (0.4 - Math.sin(t * Math.PI) * 0.34))) }; };

  function paintBack(sky) {
    const c = back.getContext('2d'), { top, low } = skyColors(sky), { w, shop } = box, horizon = shop.y + 24, bands = 6, orb = orbAt(sky);
    const R = (x, y, rw, rh, color) => { c.fillStyle = color; c.fillRect(x, y, rw, rh); };
    for (let i = 0; i < bands; i++) R(0, Math.floor(i * horizon / bands), w, Math.ceil(horizon / bands) + 1, css(mix(top, low, i / (bands - 1))));
    if (sky.sunT != null) { R(orb.x, orb.y - 1, 5, 7, '#ffd34d'); R(orb.x - 1, orb.y, 7, 5, '#ffd34d'); R(orb.x, orb.y, 5, 5, '#fff3b0'); }
    else for (const [x, y, n] of [[2, 0, 3], [1, 1, 3], [0, 2, 3], [0, 3, 3], [0, 4, 3], [6, 4, 1], [1, 5, 5], [2, 6, 3]]) R(orb.x + x, orb.y + y, n, 1, '#fff2c2'); // 초승달
  }

  function paintTown({ season }, dark, type, name) {
    const c = town.getContext('2d'), { w, h, shop } = box, night = dark > 0.5, snowy = season === 'winter';
    const [grass, blade, petal] = GROUND[season], [leaf, leafDark] = LEAVES[season];
    const shade = color => css(mix(rgb(color), NIGHT, dark * 0.62)); // 밤에는 바깥 것들이 어두워진다
    const R = (x, y, rw, rh, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), rw, rh); };
    const art = (id, x, y) => ART[id].forEach((row, dy) => [...row].forEach((ch, dx) => {
      if (ch === '.') return;
      const color = ch === 'n' ? leaf : ch === 'N' ? leafDark : COLORS[ch];
      R(x + dx, y + dy, 1, 1, night && id === 'lamp' && 'yw'.includes(ch) ? color : shade(color));
    }));
    const snowOn = (x, y, n) => { if (snowy) R(x, y, n, 2, shade(SNOW)); };
    c.clearRect(0, 0, w, h);

    // 이웃집: 가게 뒤로 지붕과 창문이 보인다. 밤에는 몇 집에 불이 켜진다.
    const base = shop.y + 26, tall = shop.y - CLEAR - 6; // tall: 집의 벽이 가게 위로 올라올 수 있는 높이(6은 지붕)
    if (tall >= 3) for (let i = 0, x = -7; x < w; x += HOUSES[i % HOUSES.length].w + 3, i++) {
      const o = HOUSES[i % HOUSES.length], y = shop.y - Math.min(o.h, tall);
      R(x, y, o.w, base - y, INK); R(x + 1, y + 1, o.w - 2, base - y - 1, shade(o.wall));
      if (o.gable) {
        for (let r = 0; r < 6; r++) { R(x + 5 - r, y - 5 + r, o.w - 10 + r * 2, 1, INK); if (r) R(x + 6 - r, y - 5 + r, o.w - 12 + r * 2, 1, shade(o.roof)); }
        R(x - 1, y + 1, o.w + 2, 3, INK); R(x, y + 1, o.w, 2, shade(o.dark));
        snowOn(x + 5, y - 5, o.w - 10); snowOn(x + 3, y - 3, o.w - 6);
      } else {
        R(x - 1, y - 2, o.w + 2, 5, INK); R(x, y - 1, o.w, 3, shade(o.roof));
        R(x + o.w - 8, y - 6, 4, 5, INK); R(x + o.w - 7, y - 5, 2, 4, shade(o.dark)); // 굴뚝
        snowOn(x, y - 2, o.w);
      }
      for (const k of [0, 1]) {
        const wx = x + 5 + k * (o.w - 15), wy = y + 6, lit = night && (i * 3 + k) % 3 !== 1;
        R(wx - 1, wy - 1, 7, 7, INK); R(wx, wy, 5, 5, lit ? '#ffd98a' : shade('#bfe0f2')); R(wx + 2, wy, 1, 5, INK);
        if (!lit) R(wx, wy, 1, 2, shade(SNOW));
      }
    }

    // 풀밭: 가게 아래와 양옆
    const bottom = shop.y + shop.h, space = h - bottom, wide = space >= 26;
    R(0, base - 1, w, h - base + 1, shade(grass));
    if (blade) for (let y = base + 3, i = 0; y < h; y += 5, i++) for (let x = (i % 2) * 6 + 2; x < w; x += 13) { R(x, y, 1, 2, shade(blade)); R(x + 1, y + 1, 1, 1, shade(blade)); }

    // 가게 앞: 화단과 보도블록. 자리가 좁으면 보도블록만 깐다.
    const path = bottom + (wide ? BED : 0), walk = Math.min(WALK_H, h - path), feet = path + 18; // feet: 길가에 놓인 것들의 발치
    if (walk >= 5) {
      const [stone, joint] = snowy ? ['#e6ebf2', '#cdd6e2'] : ['#e9cfa4', '#d2b384'], curb = shade('#b0905f');
      R(0, bottom, w, 2, css(mix(mix(rgb(grass), [40, 30, 30], 0.35), NIGHT, dark * 0.62))); // 가게 그림자
      R(0, path, w, walk, shade(stone)); R(0, path, w, 1, curb); R(0, path + walk - 1, w, 1, curb);
      for (let y = path + 6, i = 0; y < path + walk - 2; y += 6, i++) { R(0, y, w, 1, shade(joint)); for (let x = (i % 2) * 7 + 3; x < w; x += 14) R(x, y - 5, 1, 5, shade(joint)); }
    }
    if (wide) {
      if (petal) for (let x = 3; x < w; x += 9) R(x, bottom + 2, 2, 2, shade(petal));
      // 풀밭이 넉넉하면 나무와 울타리를 세우고, 아니면 꽃만 흩는다.
      if (space >= 42) {
        const id = snowy ? 'fir' : 'tree';
        for (let x = 24; x < w - 26; x += 13) art('fence', x, h - 11);
        for (const x of [4, w - 21]) art(id, x, h - 2 - ART[id].length);
      } else if (petal) for (let i = 0; i < 9; i++) R((i * 31 + 24) % (w - 6), path + WALK_H + 1 + i % 3, 2, 2, shade(petal));
      const bench = Math.round(w * 0.6);
      art('pot', shop.x + 26, feet - 8); snowOn(shop.x + 28, feet - 8, 5);
      art('mailbox', w - 19, feet - 12); snowOn(w - 17, feet - 12, 6);
      art('bench', bench, feet - 9); snowOn(bench + 1, feet - 10, 16);
      art('lamp', 7, feet - 19); snowOn(9, feet - 20, 5);
      if (night) { // 가로등 불빛
        const glow = c.createRadialGradient(11, feet - 16, 1, 11, feet - 16, 26);
        glow.addColorStop(0, 'rgba(255,224,140,0.75)'); glow.addColorStop(1, 'rgba(255,224,140,0)');
        c.globalCompositeOperation = 'lighter'; c.fillStyle = glow; c.fillRect(0, feet - 43, 40, 56); c.globalCompositeOperation = 'source-over';
      }
    }

    // 차양: 가게 색 줄무늬가 가게 위쪽 끝에 걸린다.
    const { awning: [main, light, low] } = SHOP_TYPES[type], ah = Math.min(8, shop.y - 1), ay = shop.y - ah, ax = shop.x - 2, aw = shop.w + 4;
    if (ah < 4) return;
    R(ax, ay, aw, ah + 1, INK);
    for (let x = 0, i = 0; x < aw - 2; x += 8, i++) {
      const sw = Math.min(8, aw - 2 - x), color = i % 2 ? light : main;
      R(ax + 1 + x, ay + 1, sw, ah - 2, shade(color));
      R(ax + 1 + x, ay + 1, sw, 1, css(mix(mix(rgb(color), [255, 255, 255], 0.35), NIGHT, dark * 0.62))); R(ax + 1 + x, ay + ah - 2, sw, 1, shade(i % 2 ? '#d9cfc2' : low));
    }
    snowOn(ax + 1, ay, aw - 2);
    // 간판: 가게 이름. 밤에는 불이 켜진다.
    if (!name || shop.y < 23) return;
    const text = stamp(name), tw = Math.min(text.width, w - 10), bw = Math.min(tw + (tw > 110 ? 8 : 14), w - 4), bx = Math.round(shop.x + (shop.w - bw) / 2), by = ay - 13;
    R(bx + 6, by + 14, 3, 3, INK); R(bx + bw - 9, by + 14, 3, 3, INK);
    R(bx, by, bw, 16, INK); R(bx + 1, by + 1, bw - 2, 14, shade(low)); R(bx + 2, by + 2, bw - 4, 12, night ? '#fff0c4' : '#fff7ea');
    R(bx + 2, by + 12, bw - 4, 2, night ? '#f5d58e' : '#f3dfbe');
    c.imageSmoothingEnabled = false; // 판보다 긴 이름은 폭만 조금 줄여서 넣는다
    c.drawImage(text, bx + Math.round((bw - tw) / 2), by + 2 + Math.round((11 - text.height) / 2), tw, text.height);
    if (night) for (let i = 0; i < 4; i++) R(bx + 8 + i * Math.round((bw - 18) / 3), by - 1, 2, 2, '#ffe9a0');
    if (snowy) { R(bx + 1, by - 1, bw - 2, 2, SNOW); R(bx + 6, by + 1, 6, 1, SNOW); }
  }

  // 밤의 어둠을 입힌 그림(지나가는 사람과 강아지)
  const dims = new WeakMap();
  function dimmed(img) {
    if (!dims.has(img)) {
      const d = document.createElement('canvas'), c = d.getContext('2d');
      d.width = img.width; d.height = img.height;
      c.drawImage(img, 0, 0);
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(20,26,54,0.5)'; c.fillRect(0, 0, d.width, d.height);
      dims.set(img, d);
    }
    return dims.get(img);
  }
  // 골목을 지나가는 사람: 한 명씩 번갈아 오른쪽과 왼쪽으로 간다. 셋에 하나는 동물과 산책한다.
  // pick은 지나갈 사람 { look 손님 그림 번호, outfit 옷가게에서 사 입은 것, dog 그때 데려온 강아지 }을 고른다.
  let walker = {};
  function drawWalker(time, night, place, pick) { // place: 어느 가게 앞인지. 가게를 옮기면 다른 사람이 지나간다
    const { w, h, shop } = box, foot = shop.y + shop.h + BED + WALK_H - 1, every = (w + 50) / STEP + 4;
    if (h - shop.y - shop.h < 26) return;
    const turn = Math.floor(time / every), t = time % every, right = turn % 2 === 0, x = Math.round(right ? t * STEP - 20 : w + 4 - t * STEP), flip = right ? '' : '~';
    if (walker.turn !== turn || walker.place !== place) {
      const who = pick();
      walker = { turn, place, ...who, dog: who.dog || (!who.outfit && turn % 3 === 1 ? { species: PET_IDS[turn % PET_IDS.length], wear: {} } : null) };
    }
    const step = Math.floor(time * 6) % 2 ? 'a' : 'b', { look, outfit, dog } = walker, beside = x + (right ? -16 : 16);
    const put = (name, at, y) => { const img = atlas[name + flip]; g.drawImage(night ? dimmed(img) : img, at, y); };
    // 화면 안에 있으면 발밑 그림자를 그리고 그림의 맨 위 줄을 돌려준다. 안 보이면 null
    const stand = (name, at) => { if (at <= -16 || at >= w) return null; g.fillStyle = 'rgba(59,43,43,0.25)'; g.fillRect(at + 3, foot - 1, 10, 2); const y = foot - atlas[name].height + 1; put(name, at, y); return y; };
    stand(outfit ? dressedSprite(atlas, look, `side_${step}`, outfit) : `cust${look}_side_${step}`, x);
    const top = dog ? stand(`pet_${dog.species}_${step}1`, beside) : null;
    if (top == null) return;
    const { hat, neck, body } = dog.wear;
    for (const id of [body, neck]) if (id) put(wearSprite(atlas, id), beside, top);
    if (hat) put(wearSprite(atlas, hat), beside, top - HAT_ROOM + PETS[dog.species].hatDy);
  }

  // time: 흘러간 시간(초), type·name: 가게 종류와 이름, dim: 밤에 어두워지는 설정
  function draw({ sky, time, type, name, dim, pick }) {
    if (!box) return;
    const { w, h, shop } = box, dark = dim === false ? 0 : sky.dark, night = dark > 0.5;
    // 하늘(sky)은 1초마다 새로 계산된다. 눈에 보일 만큼 달라졌을 때만 다시 그린다.
    if (seen.sky !== sky || seen.type !== type || seen.name !== name || seen.dim !== dim) {
      seen = { sky, type, name, dim };
      const orb = orbAt(sky), next = [type, name, dim, sky.season, sky.sunT == null, orb.x, orb.y, Math.round(sky.dark * 40), Math.round(sky.glow * 40)].join('|');
      if (next !== key) { key = next; paintBack(sky); paintTown(sky, dark, type, name); }
    }
    g.drawImage(back, 0, 0);
    if (sky.dark > 0.3) {
      g.fillStyle = '#fff7d6';
      for (let i = 0; i < 26; i++) { g.globalAlpha = sky.dark * (0.55 + 0.45 * Math.sin(time * 1.4 + i * 2.3)); g.fillRect(Math.round((i * 53.7) % w), Math.round((i * 17.3) % Math.max(8, shop.y - 6)), 1, 1); }
    }
    if (sky.dark < 0.85) {
      g.globalAlpha = (1 - sky.dark) * 0.95; g.fillStyle = css(mix([255, 255, 255], skyColors(sky).low, sky.glow * 0.5));
      for (const [from, y, big] of [[6, 5, 1], [74, 11, 0], [118, 4, 1]]) {
        const x = Math.round((time * 1.2 + from) % (w + 30)) - 24;
        g.fillRect(x, y + 2, 16 + big * 4, 3); g.fillRect(x + 3, y, 8 + big * 3, 3);
      }
    }
    g.globalAlpha = 1;
    g.drawImage(town, 0, 0);
    drawWalker(time, night, `${type}|${name}`, pick);
    const falling = FALLING[sky.season];
    if (!falling) return;
    g.fillStyle = css(mix(rgb(falling[0]), NIGHT, dark * 0.62));
    for (let i = 0; i < 34; i++) {
      const size = sky.season === 'winter' && i % 3 ? 1 : 2;
      g.fillRect(Math.round((i * 23.7 + Math.sin(time * 0.8 + i * 1.7) * 4 + w) % w), Math.round((time * falling[1] + i * 37.3) % h), size, size);
    }
  }
  return { fit, draw };
}
