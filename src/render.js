// 캔버스 그리기. 논리 해상도(1칸 = 16px)로 그리고, 확대는 CSS가 한다.
import { G, MAX_COLS, TREAT_TIME, cookState, patienceLeft, recipeOf, petById, furnOf, heldOn, canRestock, queueLine, pcSeats, wallSlots, WALL_ROW, doneThemes, lessonMaker } from './game.js';
import { FURN, FLOORS, WALLS, PETS, PHOTO_W, PHOTO_H, START_DOOR, SHOP_TYPES, SHELF_CAP, EMPTY_WAIT, PC_REQUEST_TIME, PC_HEARTS, PC_FIX_TAPS, ASK_TIME, widthOf, worksIn } from './data.js';
import { createBathPainter } from './render-bath.js';
import { createCafePainter } from './render-cafe.js';
import { teaching } from './cafe.js';
import { washedToday } from './bath.js';
import { FOAMS } from './sprites-bath.js';
import { FLY_TIME, PUFF_EVERY, panFull } from './care.js';
import { SHOT_W, SHOT_H } from './album.js';
import { LESSON_SEAT, PC_EAT, pcGuest, pcEmpty, pcHungry, messAt } from './pc.js';
import { petSpot, playing, throwRatio, pounceRatio } from './play.js';
import { wornSprite, facedSprite, tintedSprite, petPaw, napFrame, blinkFrame, NAP_DROP } from './sprites.js';
import { bustOf } from './sprites-people.js';
import { skyAt, skyCSS, drawView } from './sky.js';

export const TILE = 16;
export const PAD = 4; // 좌우·아래 벽 두께
export const WALL_H = 40;
export const viewW = cols => cols * TILE + PAD * 2;
export const viewH = rows => WALL_H + rows * TILE + PAD;
export const tileAt = (px, py) => ({ x: Math.floor((px - PAD) / TILE), y: Math.floor((py - WALL_H) / TILE) });
// 벽에 걸린 것들의 자리(처음 가게 기준). 가게를 왼쪽으로 넓히면 문과 함께 그만큼 오른쪽으로 밀린다.
const WINDOW_X = PAD + 4, WINDOW_Y = 6, PET_FRAME_X = PAD + 38;
const wallShift = s => (s.door - START_DOOR) * TILE;
// 큰 액자는 누르면 사진을 고를 수 있어서 자리를 밖에서도 쓴다.
export const photoRect = s => ({ x: PAD + 62 + wallShift(s), y: 4, w: 28, h: 24 });
// 벽 장식을 거는 자리의 가운데(px). 작은 액자 자리(창문에서 두 칸 오른쪽)는 액자 가운데에 맞춘다.
const slotCenter = (s, x) => (x === s.door - START_DOOR + 2 ? PET_FRAME_X + 9 + wallShift(s) : PAD + x * TILE + 8);
const HANG_MID = 15; // 벽 장식의 가운데 높이(px)
// 문은 누르면 골목(가게 고르기)으로 나간다.
export const doorRect = s => ({ x: PAD + s.door * TILE, y: WALL_H - 24, w: TILE, h: 24 });
// 옷걸이를 올려다보는 손님의 말풍선은 옷걸이 위로 올린다(머리 위에 두면 옷걸이를 덮는다). 올리는 높이(px).
export const bubbleLift = c => (c.seat?.stand && c.seat.ty < c.seat.y ? 8 : 0);
const GLOW_R = 22; // 밤에 조명이 밝히는 둘레의 반지름
const SCREEN_R = 15; // 밤에 PC방의 켜진 모니터가 밝히는 둘레의 반지름

const INK = '#3b2b2b';
const INK_RGB = 'rgb(59,43,43)'; // INK를 캔버스가 돌려주는 색 값으로 적은 것
const HAT_ROOM = 3; // 모자가 동물 그림 위로 올라가는 줄 수
const TREAT_DROP = 0.5; // 받은 간식이 입까지 내려오는 시간(초)
const CHAIR_TUCK = 3; // PC석 의자와 앉은 손님을 책상 쪽으로 당기는 높이(px)
const PUFF_TIME = 1.6; // 물을 기다리는 손님이 한 번에 불을 뿜는 시간(초)
// 옆으로 걷는 손님(동물)이 보는 쪽: 왼쪽 -1, 오른쪽 1. 옆으로 걷는 중이 아니면 0
export const goingSide = ({ x, y, path: [to] }) => (to && Math.abs(to.x - x) > 0.02 && Math.abs(to.y - y) < 0.02 ? Math.sign(to.x - x) : 0);
// 사람과 동물이 눈을 깜박이는 순간인지. id가 다르면 때가 다르다.
export const blinking = (time, id) => (time + id * 1.7) % 3.7 < 0.13;
// 동물 친구가 가만히 있을 때 하는 짓의 그림. 서 있는 그림의 세로줄(왼쪽이 꼬리, 오른쪽이 머리)을 몇 줄씩 아래로 내려 만든다.
// 바닥 아래로 내려간 다리는 잘려서, 엉덩이를 내리면 앉은 모습이 되고 앞쪽을 내리면 기지개를 켜는 모습이 된다.
const PET_POSES = {
  sit: [2, 2, 2, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  sitNod: [2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // 앉아서 긁을 때 번갈아 보여 준다
  bow: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  bowLow: [0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
};
const DIGITS = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111',
  4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010',
  8: '111101111101111', 9: '111101111001111', '+': '000010111010000', x: '000101010101000',
};

function makeCanvas(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'));
  return c;
}

const FLOOR_PAINT = {
  wood(g) {
    g.fillStyle = '#d9a56c'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#e4b47e'; for (const y of [0, 4, 8, 12]) g.fillRect(0, y, 16, 1);
    g.fillStyle = '#b98450'; for (const y of [3, 7, 11, 15]) g.fillRect(0, y, 16, 1);
    for (const [x, y] of [[5, 0], [12, 4], [2, 8], [9, 12]]) g.fillRect(x, y, 1, 3);
  },
  tile(g) {
    g.fillStyle = '#fbe9cf'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#e3c59a'; g.fillRect(15, 0, 1, 16); g.fillRect(0, 15, 16, 1);
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 15, 1); g.fillRect(0, 0, 1, 15);
  },
  check(g) {
    g.fillStyle = '#fff0d6'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#ffb35c'; g.fillRect(0, 0, 8, 8); g.fillRect(8, 8, 8, 8);
    g.fillStyle = '#f59a3a'; g.fillRect(0, 7, 8, 1); g.fillRect(8, 15, 8, 1);
  },
  mint(g) {
    g.fillStyle = '#b7e6da'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#7fc4b3'; g.fillRect(15, 0, 1, 16); g.fillRect(0, 15, 16, 1);
    g.fillStyle = '#e9fbf5'; g.fillRect(7, 6, 2, 4); g.fillRect(6, 7, 4, 2);
  },
  parquet(g) {
    g.fillStyle = '#d2a070'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#b07a48';
    for (const [bx, by] of [[0, 0], [8, 8]]) for (const y of [3, 7]) g.fillRect(bx, by + y, 8, 1); // 가로로 놓인 널
    for (const [bx, by] of [[8, 0], [0, 8]]) for (const x of [3, 7]) g.fillRect(bx + x, by, 1, 8); // 세로로 놓인 널
  },
  carpet(g) {
    g.fillStyle = '#9c3848'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#b44a5c'; for (const [x, y] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11], [15, 15]]) g.fillRect(x, y, 1, 1);
    g.fillStyle = '#84303e'; g.fillRect(0, 15, 15, 1);
  },
  vinyl(g) {
    g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#d9dee4'; g.fillRect(15, 0, 1, 16); g.fillRect(0, 15, 16, 1);
    g.fillStyle = '#e6eaee'; for (const [x, y] of [[4, 3], [10, 6], [6, 11], [12, 12]]) g.fillRect(x, y, 2, 1);
  },
  stone(g) {
    g.fillStyle = '#8f8a84'; g.fillRect(0, 0, 16, 16);
    for (const [x, y, w, h, c] of [[0, 0, 7, 5, '#b9b3aa'], [8, 0, 7, 7, '#aaa49b'], [0, 6, 5, 9, '#a59f96'], [6, 8, 9, 7, '#beb8af'], [6, 6, 1, 1, '#aaa49b']]) {
      g.fillStyle = c; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, y, w, 1);
    }
  },
  sand(g) {
    g.fillStyle = '#efd9a4'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#e0c587'; for (const [x, y] of [[2, 3], [9, 1], [13, 6], [5, 8], [11, 11], [3, 13]]) g.fillRect(x, y, 2, 1);
    g.fillStyle = '#fbeecb'; for (const [x, y] of [[6, 4], [12, 3], [1, 9], [8, 13], [14, 14]]) g.fillRect(x, y, 1, 1);
  },
  grass(g) {
    g.fillStyle = '#93c979'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#79b562'; for (const [x, y] of [[2, 2], [10, 1], [6, 6], [13, 7], [1, 10], [9, 12]]) { g.fillRect(x, y, 1, 2); g.fillRect(x + 1, y + 1, 1, 2); }
    g.fillStyle = '#fff7ea'; g.fillRect(5, 12, 1, 1); g.fillRect(14, 3, 1, 1);
  },
  maru(g) {
    g.fillStyle = '#c4884e'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#9b6434'; g.fillRect(0, 15, 16, 1); g.fillRect(15, 0, 1, 16); g.fillRect(5, 0, 1, 15); g.fillRect(10, 0, 1, 15);
    g.fillStyle = '#d59c63'; for (const x of [0, 6, 11]) g.fillRect(x, 0, 1, 15);
  },
  marble(g) {
    g.fillStyle = '#f4f1ee'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#d5d0cb'; g.fillRect(15, 0, 1, 16); g.fillRect(0, 15, 16, 1);
    g.fillStyle = '#e2dcd7'; for (const [x, y] of [[2, 4], [3, 5], [4, 5], [5, 6], [6, 7], [10, 2], [11, 3], [9, 11], [10, 12], [11, 12]]) g.fillRect(x, y, 1, 1);
  },
  pccarpet(g) {
    g.fillStyle = '#39446b'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#2f385a'; for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) g.fillRect(x, y, 2, 2);
    g.fillStyle = '#5a6fb5'; g.fillRect(7, 7, 1, 1); g.fillRect(15, 15, 1, 1);
  },
  bathtile(g) {
    g.fillStyle = '#dcedf0'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#c6dfe4'; for (const v of [7, 15]) { g.fillRect(v, 0, 1, 16); g.fillRect(0, v, 16, 1); }
    g.fillStyle = '#eef8f9'; for (const y of [0, 8]) for (const x of [0, 8]) { g.fillRect(x, y, 7, 1); g.fillRect(x, y, 1, 7); }
  },
};

const WALL_PAINT = {
  cream(g, w, h) {
    g.fillStyle = '#fbe9cf'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3d6ae'; for (let x = 3; x < w; x += 8) g.fillRect(x, 0, 1, h);
  },
  orange(g, w, h) {
    g.fillStyle = '#ffd9a0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb35c'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
  },
  brick(g, w, h) {
    g.fillStyle = '#c9553c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f0d2b0';
    for (let y = 5, row = 0; y < h; y += 6, row++) {
      g.fillRect(0, y, w, 1);
      for (let x = row % 2 ? 6 : 0; x < w; x += 12) g.fillRect(x, y - 5, 1, 5);
    }
  },
  mint(g, w, h) {
    g.fillStyle = '#b7e6da'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9fbf5';
    for (let y = 3, row = 0; y < h; y += 6, row++) for (let x = row % 2 ? 6 : 2; x < w; x += 8) g.fillRect(x, y, 2, 2);
  },
  gingham(g, w, h) {
    g.fillStyle = '#fff1ee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f9cdc8';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 4);
    g.fillStyle = '#f2a09c';
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) g.fillRect(x, y, 4, 4);
  },
  tile(g, w, h) {
    g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#cfd6de';
    for (let y = 5, row = 0; y < h; y += 6, row++) {
      g.fillRect(0, y, w, 1);
      for (let x = row % 2 ? 5 : 0; x < w; x += 10) g.fillRect(x, y - 5, 1, 5);
    }
  },
  plank(g, w, h) {
    g.fillStyle = '#c98f5a'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      g.fillStyle = '#d9a56c'; g.fillRect(x, 0, 1, h);
      g.fillStyle = '#a56f3f'; g.fillRect(x + 7, 0, 1, h);
      g.fillStyle = '#b47b46'; g.fillRect(x + 3, (x * 5) % (h - 6), 1, 4); // 나뭇결
    }
  },
  flower(g, w, h) {
    g.fillStyle = '#fff4dc'; g.fillRect(0, 0, w, h);
    for (let y = 3, row = 0; y < h; y += 8, row++) {
      for (let x = row % 2 ? 9 : 3; x < w; x += 12) {
        g.fillStyle = '#f58a1f'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3);
        g.fillStyle = '#ffd34d'; g.fillRect(x, y, 1, 1);
        g.fillStyle = '#66ad5c'; g.fillRect(x + 1, y + 2, 1, 1);
      }
    }
  },
  navy(g, w, h) {
    g.fillStyle = '#2c3a66'; g.fillRect(0, 0, w, h);
    for (let y = 4, row = 0; y < h; y += 7, row++) {
      for (let x = row % 2 ? 10 : 3; x < w; x += 14) {
        g.fillStyle = '#ffd34d'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3);
        g.fillStyle = '#5b6ea3'; g.fillRect(x + 6, y + 3, 1, 1);
      }
    }
  },
  gold(g, w, h) {
    g.fillStyle = '#f0c060'; g.fillRect(0, 0, w, h);
    for (let y = 4, row = 0; y < h; y += 7, row++) {
      for (let x = row % 2 ? 10 : 3; x < w; x += 14) {
        g.fillStyle = '#fff6d0'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3);
        g.fillStyle = '#d9a03a'; g.fillRect(x + 6, y + 3, 1, 1);
      }
    }
  },
  sage(g, w, h) {
    g.fillStyle = '#d3e2cb'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b9cfae'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
  },
  lilac(g, w, h) {
    g.fillStyle = '#e4d9f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#cfc0e8'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
  },
  sky(g, w, h) {
    g.fillStyle = '#d9edfb'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#bcdcf4'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
  },
  hanji(g, w, h) {
    g.fillStyle = '#f8eed8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b98a55';
    for (let x = 0; x < w; x += 16) { g.fillRect(x, 0, 1, h); g.fillRect(x + 8, 0, 1, h); }
    for (let y = 6; y < h; y += 9) g.fillRect(0, y, w, 1);
  },
  wave(g, w, h) {
    g.fillStyle = '#bfe3f2'; g.fillRect(0, 0, w, h);
    for (let y = 3, row = 0; y < h; y += 7, row++) {
      g.fillStyle = row % 2 ? '#8cc4ee' : '#ffffff';
      for (let x = 0; x < w; x++) g.fillRect(x, y + [0, 0, 1, 2, 2, 2, 1, 0][(x + row * 4) % 8], 1, 1);
    }
  },
  cloud(g, w, h) {
    g.fillStyle = '#a9d6f5'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    for (let y = 5, row = 0; y < h; y += 12, row++) for (let x = row % 2 ? 18 : 4; x < w; x += 28) { g.fillRect(x, y, 12, 3); g.fillRect(x + 2, y - 2, 5, 2); g.fillRect(x + 6, y - 1, 4, 1); }
  },
  forest(g, w, h) {
    g.fillStyle = '#cfe6c4'; g.fillRect(0, 0, w, h);
    for (let x = 4, i = 0; x < w; x += 12, i++) {
      const top = 6 + (i * 5) % 9;
      g.fillStyle = i % 2 ? '#7db36e' : '#9ccb8b';
      for (let k = 0; k < 4; k++) g.fillRect(x - k - 1, top + k * 4, 2 * k + 3, 4);
      g.fillStyle = '#8a6240'; g.fillRect(x, top + 16, 1, h);
    }
  },
  cherry(g, w, h) {
    g.fillStyle = '#fdeef2'; g.fillRect(0, 0, w, h);
    for (let y = 4, row = 0; y < h; y += 9, row++) {
      for (let x = row % 2 ? 11 : 3; x < w; x += 16) {
        g.fillStyle = '#f6b3c6'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y + 1, 1, 1); g.fillRect(x + 1, y + 1, 1, 1);
        g.fillStyle = '#e88ba8'; g.fillRect(x, y, 1, 1);
        g.fillStyle = '#fad4df'; g.fillRect(x + 6, y + 3, 2, 1);
      }
    }
  },
  pcgrid(g, w, h) {
    g.fillStyle = '#232a47'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3f59a8'; for (let x = 0; x < w; x += 10) g.fillRect(x, 0, 1, h);
    for (let y = 4; y < h; y += 8) g.fillRect(0, y, w, 1);
    g.fillStyle = '#8ce0ff'; for (let y = 4; y < h; y += 8) for (let x = (y * 5) % 20; x < w; x += 20) g.fillRect(x, y, 1, 1);
    g.fillStyle = '#ff7ac8'; g.fillRect(0, h - 3, w, 1);
  },
  galaxy(g, w, h) {
    g.fillStyle = '#1c1a3a'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x++) { // 비스듬히 흐르는 은하수
      const mid = 26 - (x * 14) / w + Math.round(Math.sin(x / 9) * 2);
      g.fillStyle = '#3a2f6b'; g.fillRect(x, mid - 6, 1, 12);
      g.fillStyle = '#5b458f'; g.fillRect(x, mid - 3, 1, 6);
    }
    for (let i = 0; i < w; i++) {
      g.fillStyle = ['#ffffff', '#ffe9a0', '#a9d6f5'][i % 3];
      g.fillRect((i * 37) % w, (i * 23) % h, 1, 1);
    }
  },
  bathwall(g, w, h) { // 민트 타일에 주황 띠
    g.fillStyle = '#c3ebe0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9ed6c6'; for (let y = 7; y < h; y += 8) g.fillRect(0, y, w, 1); for (let x = 7; x < w; x += 8) g.fillRect(x, 0, 1, h);
    g.fillStyle = '#e2f8f1'; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) g.fillRect(x, y, 3, 1);
    g.fillStyle = '#fff7ea'; g.fillRect(0, h - 13, w, 6);
    g.fillStyle = '#ffb35c'; for (let x = 0; x < w; x += 8) g.fillRect(x, h - 12, 4, 4);
  },
  bubbles(g, w, h) {
    g.fillStyle = '#d3ecfa'; g.fillRect(0, 0, w, h);
    for (let y = 2, row = 0; y < h - 5; y += 9, row++) for (let x = row % 2 ? 9 : 2, i = row; x < w; x += 14, i++) { // 크고 작은 비눗방울
      const r = i % 3 ? 4 : 6;
      g.fillStyle = '#93c7ea'; g.fillRect(x + 1, y, r - 2, 1); g.fillRect(x + 1, y + r - 1, r - 2, 1); g.fillRect(x, y + 1, 1, r - 2); g.fillRect(x + r - 1, y + 1, 1, r - 2);
      g.fillStyle = '#ffffff'; g.fillRect(x + 1, y + 1, r === 6 ? 2 : 1, 1);
    }
  },
};

export function createRenderer(canvas, atlas) {
  const g = canvas.getContext('2d');
  const floors = Object.fromEntries(Object.keys(FLOORS).map(id => [id, makeCanvas(16, 16, FLOOR_PAINT[id])]));
  // 벽지는 가장 넓은 가게 폭으로 만들어 두고 왼쪽부터 필요한 만큼만 쓴다.
  const walls = Object.fromEntries(Object.keys(WALLS).map(id =>
    [id, makeCanvas(viewW(MAX_COLS), WALL_H - 5, c => WALL_PAINT[id](c, viewW(MAX_COLS), WALL_H - 5))]));
  // 밤에 조명 둘레를 밝히는 빛. 원을 세 겹 겹쳐서 가운데가 더 밝다. 빛 색마다 한 장씩 만들어 둔다.
  const glows = new Map();
  function glowOf(color) {
    if (!glows.has(color)) {
      const [red, green, blue] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
      glows.set(color, makeCanvas(GLOW_R * 2 + 1, GLOW_R * 2 + 1, c => {
        for (const [r, alpha] of [[GLOW_R, 0.08], [14, 0.1], [7, 0.1]]) {
          c.fillStyle = `rgba(${red},${green},${blue},${alpha})`;
          for (let y = -r; y <= r; y++) {
            const half = Math.floor(Math.sqrt(r * r - y * y));
            c.fillRect(GLOW_R - half, GLOW_R + y, half * 2 + 1, 1);
          }
        }
      }));
    }
    return glows.get(color);
  }

  // 하늘 모습은 1초에 한 번만 다시 계산한다.
  let sky = skyAt(new Date()), skyMs = Date.now();

  // 액자 사진은 저장에 글(data URL)로 들어 있어서, 바뀔 때만 그림으로 풀어 둔다. 풀리기 전에는 null.
  let photoSrc = null, photoImg = null;
  function photoOf(s) {
    const src = s.photo || null;
    if (src !== photoSrc) {
      photoSrc = src;
      photoImg = null;
      if (src) {
        const img = new Image();
        img.onload = () => { if (photoSrc === src) photoImg = img; };
        img.src = src;
      }
    }
    return photoImg;
  }

  const spr = (name, x, y) => g.drawImage(atlas[name], Math.round(x), Math.round(y));
  // 스프라이트를 칸 아래쪽 가운데에 맞춰 그린다. (tx, ty)는 소수여도 된다.
  const sprOnTile = (name, tx, ty, dy = 0, w = 1) => {
    const s = atlas[name];
    spr(name, PAD + tx * TILE + (TILE * w - s.width) / 2, WALL_H + (ty + 1) * TILE - s.height + dy);
  };
  // 발밑 그림자: 서 있거나 걷는 사람과 동물이 바닥에 붙어 보인다. (x, foot)은 그림자의 왼쪽 끝과 그 칸의 아래
  const shadow = (x, foot, w) => { g.fillStyle = 'rgba(59,43,43,0.22)'; g.fillRect(Math.round(x), Math.round(foot) - 2, w, 2); };
  // ty줄에 놓인 PC석 그림의 맨 위(모니터 윗변)
  const deskTop = ty => WALL_H + (ty + 1) * TILE - atlas.pcseat.height;
  // 벽 장식을 그 자리의 가운데에 그린다. 창문은 창밖 풍경까지 그린다.
  function drawHung(type, x, s, time) {
    const f = FURN[type];
    if (f.wall === 'window') { drawWindow(f.sprite, s, time); return; }
    const name = f.blink && Math.floor(time * 1.5) % 2 ? f.blink : f.sprite, a = atlas[name];
    const left = Math.round(slotCenter(s, x) - a.width / 2), top = Math.round(HANG_MID - a.height / 2) + 1;
    spr(name, left, top);
    if (type === 'clock') {
      // 바늘은 기기 시계를 따른다. 시침은 짧고 분침은 길다.
      const now = new Date(), cx = left + 8, cy = top + 6;
      const hand = (turn, len) => { for (let i = 0; i <= len; i++) g.fillRect(Math.round(cx - 0.5 + Math.sin(turn * Math.PI * 2) * i), Math.round(cy - 0.5 - Math.cos(turn * Math.PI * 2) * i), 1, 1); };
      g.fillStyle = '#fff7ea'; g.fillRect(left + 4, top + 3, 8, 5);
      g.fillStyle = INK; hand(((now.getHours() % 12) + now.getMinutes() / 60) / 12, 1.6);
      g.fillStyle = '#cf6410'; hand(now.getMinutes() / 60, 2.6);
    }
  }
  function drawWindow(name, s, time) {
    const x = WINDOW_X + wallShift(s);
    drawView(g, x + 2, WINDOW_Y + 2, sky, time);
    spr(name, x, WINDOW_Y);
    g.fillStyle = 'rgba(255,255,255,0.4)'; // 유리에 비친 빛
    g.fillRect(x + 9, WINDOW_Y + 5, 1, 1); g.fillRect(x + 8, WINDOW_Y + 6, 1, 1);
  }

  // 동물 한 마리를 옷과 함께 그린다. (x, y)는 동물 그림의 왼쪽 위. 모자는 그 위로 올라간다.
  // 웅크려 자는 그림(nap)에는 등에 멘 것과 옷 대신 담요가 들어 있고, 머리가 내려온 만큼 모자와 안경도 내려 그린다.
  function petAt(ctx, x, y, species, frame, worn, flip = false) {
    const f = flip ? '~' : '', nap = frame.startsWith('nap');
    ctx.drawImage(atlas[`pet_${species}_${frame}${f}`], x, y);
    if (worn.back && !nap) ctx.drawImage(atlas[`wear_${worn.back}${f}`], x, y);
    if (worn.body && !nap) ctx.drawImage(atlas[`wear_${worn.body}${f}`], x, y);
    if (nap) y += NAP_DROP;
    if (worn.neck) ctx.drawImage(atlas[`wear_${worn.neck}${f}`], x, y);
    if (worn.face) ctx.drawImage(atlas[`wear_${worn.face}${f}`], x, y);
    if (worn.hat) ctx.drawImage(atlas[`wear_${worn.hat}${f}`], x, y - HAT_ROOM + PETS[species].hatDy);
  }

  // 딴짓하는 모습(PET_POSES)의 동물 그림. 옷까지 입힌 그림을 세로줄마다 내려서 만들고, 한번 만든 것은 기억해 둔다.
  const posed = new Map();
  function posedPet(species, frame, worn, flip, pose) {
    const key = [species, frame, flip, pose, worn.back, worn.body, worn.neck, worn.face, worn.hat].join('|');
    if (!posed.has(key)) {
      const H = atlas[`pet_${species}_${frame}`].height + HAT_ROOM;
      posed.set(key, makeCanvas(16, H, c => {
        petAt(c, 0, HAT_ROOM, species, frame, worn, flip);
        const img = c.getImageData(0, 0, 16, H), px = img.data;
        for (let x = 0; x < 16; x++) {
          const down = PET_POSES[pose][flip ? 15 - x : x];
          if (!down) continue;
          for (let y = H - 1; y >= 0; y--) {
            const to = (y * 16 + x) * 4, from = ((y - down) * 16 + x) * 4;
            for (let k = 0; k < 4; k++) px[to + k] = y < down ? 0 : px[from + k];
          }
          // 바닥에 닿은 칸은 바깥선 색으로 칠해 마무리한다.
          const foot = ((H - 1) * 16 + x) * 4;
          if (px[foot + 3]) [px[foot], px[foot + 1], px[foot + 2]] = [59, 43, 43];
        }
        c.putImageData(img, 0, 0);
      }));
    }
    return posed.get(key);
  }

  // 음식 그림을 반 크기로 줄인 것(친구가 물고 가는 접시). 2×2칸마다 가장 많은 색을 고르고 바깥선을 다시 두른다.
  // 나만의 메뉴는 고치면 atlas의 그림이 새 것으로 바뀌므로, 그림 자체를 열쇠로 기억해 둔다.
  const minis = new WeakMap();
  function miniOf(src) {
    if (!minis.has(src)) {
      minis.set(src, makeCanvas(10, 10, c => {
        const px = src.getContext('2d').getImageData(0, 0, 16, 16).data;
        const cells = [];
        for (let i = 0; i < 64; i++) {
          const counts = {};
          for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
            const at = (((i >> 3) * 2 + dy) * 16 + (i & 7) * 2 + dx) * 4;
            const color = `rgb(${px[at]},${px[at + 1]},${px[at + 2]})`;
            if (px[at + 3] && color !== INK_RGB) counts[color] = (counts[color] || 0) + 1;
          }
          const [color, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
          cells.push(n >= 2 ? color : null);
        }
        const filled = (x, y) => x >= 0 && y >= 0 && x < 8 && y < 8 && cells[y * 8 + x];
        for (let y = -1; y <= 8; y++) {
          for (let x = -1; x <= 8; x++) {
            const color = filled(x, y) || ((filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) && INK);
            if (color) { c.fillStyle = color; c.fillRect(x + 1, y + 1, 1, 1); }
          }
        }
      }));
    }
    return minis.get(src);
  }

  // 그림의 픽셀을 읽어서 만드는 작은 것들. 그림마다 한 번만 읽는다.
  const reads = new WeakMap();
  function readOf(src) {
    if (!reads.has(src)) {
      const { data } = src.getContext('2d').getImageData(0, 0, src.width, src.height), counts = {};
      // 색이 있는 칸의 색(#rrggbb). 바깥선과 흰 그릇, 회색 그릇은 null이다.
      const tone = (x, y) => {
        const at = (y * src.width + x) * 4, rgb = [data[at], data[at + 1], data[at + 2]];
        return data[at + 3] && Math.max(...rgb) - Math.min(...rgb) >= 40 ? '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('') : null;
      };
      for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) { const c = tone(x, y); if (c) counts[c] = (counts[c] || 0) + 1; }
      reads.set(src, { data, tone, main: Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '#fff7ea' });
    }
    return reads.get(src);
  }
  const colorOf = src => readOf(src).main; // 가장 많이 쓴 색
  // 화구의 팬에 담긴 음식: 메뉴 그림에서 음식이 가장 많이 보이는 세 줄(10칸)을 떼어 온다. 빈칸은 가장 많이 쓴 색으로 채운다.
  const pans = new WeakMap();
  function panFood(src) {
    if (!pans.has(src)) {
      const { data, tone, main } = readOf(src), filled = y => [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(x => tone(x, y)).length;
      let top = 3, most = -1;
      for (let y = 3; y <= 11; y++) { const n = filled(y) + filled(y + 1) + filled(y + 2); if (n > most) { most = n; top = y; } }
      pans.set(src, makeCanvas(10, 3, c => {
        for (let y = 0; y < 3; y++) for (let x = y === 2 ? 1 : 0; x < (y === 2 ? 9 : 10); x++) {
          const at = ((top + y) * src.width + x + 3) * 4, ink = data[at] === 59 && data[at + 1] === 43; // 바깥선(INK)
          c.fillStyle = data[at + 3] && !ink ? `rgb(${data[at]},${data[at + 1]},${data[at + 2]})` : main;
          c.fillRect(x, y, 1, 1);
        }
      }));
    }
    return pans.get(src);
  }

  function num(text, x, y, color = '#fff7ea') {
    for (const pass of [INK, color]) {
      g.fillStyle = pass;
      let cx = x;
      for (const ch of String(text)) {
        const bits = DIGITS[ch];
        for (let i = 0; i < 15; i++) {
          if (bits[i] !== '1') continue;
          const px = cx + (i % 3), py = y + Math.floor(i / 3);
          if (pass === INK) g.fillRect(px - 1, py - 1, 3, 3); else g.fillRect(px, py, 1, 1);
        }
        cx += 4;
      }
    }
  }
  const numWidth = text => String(text).length * 4 - 1;

  // 말풍선: (cx, bottom)이 꼬리 끝. 안에 16×13 아이콘이 들어간다. aside: 꼬리는 그대로 두고 풍선만 옆으로 비키는 폭(px)
  function bubble(cx, bottom, icon, alpha = 1, aside = 0) {
    const x = Math.round(cx - 9) + aside, y = Math.round(bottom - 19), tail = x + 7 - Math.max(-6, Math.min(6, aside));
    g.fillStyle = INK;
    g.fillRect(x + 1, y, 16, 17); g.fillRect(x, y + 1, 18, 15);
    g.fillRect(tail, y + 17, 4, 1); g.fillRect(tail + 1, y + 18, 2, 1);
    g.fillStyle = '#fff7ea';
    g.fillRect(x + 1, y + 1, 16, 15);
    g.fillRect(tail + 1, y + 16, 2, 1);
    g.globalAlpha = alpha;
    g.drawImage(atlas[icon], 0, 2, 16, 13, x + 1, y + 2, 16, 13);
    g.globalAlpha = 1;
    return { x, y };
  }
  // 다시 찾아온 손님의 별. 말풍선이 떠 있으면 그 옆에, 없으면 머리 옆에 붙는다. 부탁을 아직 못 들어줬으면 반짝인다.
  function guestStar(cx, headTop, talking, asking, time) {
    const side = talking && cx > canvas.width - 18 ? -16 : talking ? 7 : 3; // 오른쪽 끝에서는 말풍선 왼쪽에 붙인다
    spr(asking && Math.floor(time * 3) % 2 ? 'gueststar_b' : 'gueststar', cx + side, headTop - (talking ? 16 : 3));
  }

  function bar(x, y, w, ratio, color) {
    g.fillStyle = INK; g.fillRect(x, y, w, 4);
    g.fillStyle = '#fff7ea'; g.fillRect(x + 1, y + 1, w - 2, 2);
    g.fillStyle = color; g.fillRect(x + 1, y + 1, Math.round((w - 2) * Math.max(0, Math.min(1, ratio))), 2);
  }

  // 작은 하트 줄: PC방 손님이 받은 하트(done)를 채운 하트로, 남은 것을 빈 하트로 보여 준다. (cx, y)는 줄의 가운데 위.
  function hearts(cx, y, done, total) {
    const x0 = Math.round(cx - (total * 6 + 1) / 2);
    for (let i = 0; i < total; i++) {
      const x = x0 + i * 6;
      g.fillStyle = INK;
      g.fillRect(x + 1, y, 2, 1); g.fillRect(x + 4, y, 2, 1);
      g.fillRect(x, y + 1, 7, 2); g.fillRect(x + 1, y + 3, 5, 1); g.fillRect(x + 2, y + 4, 3, 1); g.fillRect(x + 3, y + 5, 1, 1);
      g.fillStyle = i < done ? '#e2432c' : '#fff7ea';
      g.fillRect(x + 1, y + 1, 2, 1); g.fillRect(x + 4, y + 1, 2, 1);
      g.fillRect(x + 1, y + 2, 5, 1); g.fillRect(x + 2, y + 3, 3, 1); g.fillRect(x + 3, y + 4, 1, 1);
    }
  }

  // 작은 음표: 레트로 테마의 가구 위에서 떠오른다.
  const note = (x, y, alpha) => bits('note', x - 1, y - 1, '#fff7ea', alpha);

  function drawRoom(s, time) {
    const W = canvas.width, h = canvas.height, shift = wallShift(s);
    // 꾸미기에서 구매 확정을 기다리는 벽지와 바닥은 산 것처럼 미리 보여 준다.
    const pending = G.edit?.pending;
    g.drawImage(walls[pending?.kind === 'wall' ? pending.id : s.wall], 0, 0);
    g.fillStyle = '#6b4329'; g.fillRect(0, WALL_H - 5, W, 5);
    g.fillStyle = '#9a6842'; g.fillRect(0, WALL_H - 5, W, 1);

    // 벽에 건 것. 구매 확정을 기다리거나 끌고 있는 것은 그 자리에 미리 걸어 본다.
    const hung = new Map(s.items.filter(it => it.y === WALL_ROW && it.id !== G.edit?.drag?.id).map(it => [it.x, it.type]));
    if (pending?.kind === 'furn' && pending.y === WALL_ROW) hung.set(pending.x, pending.type);
    const drag = G.edit?.drag;
    if (drag?.ok && drag.y === WALL_ROW) hung.set(drag.x, s.items.find(it => it.id === drag.id).type);
    if (!hung.has(shift / TILE)) drawWindow('window', s, time);
    for (const [x, type] of hung) drawHung(type, x, s, time);

    // 작은 액자: 다른 것을 걸지 않았으면 첫 번째 친구 얼굴이 걸려 있다.
    const frameX = PET_FRAME_X + shift, framed = !hung.has(shift / TILE + 2);
    if (framed) spr('frame', frameX, 8);
    if (framed && s.pets[0]) {
      g.save();
      g.beginPath();
      g.rect(frameX + 2, 10, 14, 12);
      g.clip();
      g.drawImage(atlas[`pet_${s.pets[0].species}_a`], frameX - 1, 10);
      g.restore();
    }

    const photo = photoOf(s), at = photoRect(s);
    if (photo) g.drawImage(photo, at.x + 3, at.y + 3, PHOTO_W, PHOTO_H);
    else spr('painting', at.x + 3, at.y + 3);
    spr('photoframe', at.x, at.y);

    const doorX = PAD + s.door * TILE, doorY = WALL_H - 24;
    // 손님이 드나드는 동안에는 문이 열려 있고, 그 너머로 바깥이 보인다.
    const passing = o => o.path.length && Math.abs(o.x - s.door) < 0.5 && o.y < 0.3;
    if (G.world.customers.some(c => (['in', 'out', 'pc_wait'].includes(c.state) && passing(c)) || (c.pet && passing(c.pet)))) {
      g.fillStyle = skyCSS(sky); g.fillRect(doorX + 2, doorY + 2, 12, 21);
      g.fillStyle = '#c9b08a'; g.fillRect(doorX + 2, doorY + 19, 12, 4); // 바깥 길
      spr('door_open', doorX, doorY);
    } else {
      spr('door', doorX, doorY);
      g.fillStyle = skyCSS(sky); g.fillRect(doorX + 4, doorY + 4, 8, 4); // 문 유리에도 바깥 하늘이 비친다
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(doorX + 6, doorY + 5, 1, 1); g.fillRect(doorX + 5, doorY + 6, 1, 1);
    }
    const trying = pending?.kind === 'floor' ? pending : null;
    for (let y = 0; y < s.rows; y++) {
      for (let x = 0; x < s.cols; x++) {
        const i = y * s.cols + x;
        g.drawImage(floors[trying?.tiles.includes(i) ? trying.id : s.floor[i]], PAD + x * TILE, WALL_H + y * TILE);
      }
    }
    // 문 앞 발매트
    g.fillStyle = '#cf6410'; g.fillRect(doorX + 2, WALL_H, 12, 3);
    g.fillStyle = '#f58a1f'; g.fillRect(doorX + 3, WALL_H, 10, 2);
    g.fillStyle = '#6b4329';
    g.fillRect(0, WALL_H, PAD, h); g.fillRect(W - PAD, WALL_H, PAD, h); g.fillRect(0, h - PAD, W, PAD);
    g.fillStyle = '#9a6842';
    g.fillRect(PAD - 1, WALL_H, 1, h - WALL_H - PAD + 1); g.fillRect(W - PAD, WALL_H, 1, h - WALL_H - PAD + 1);
    g.fillRect(PAD - 1, h - PAD, W - PAD * 2 + 2, 1);
  }

  // 시각에 맞춰 가게 안을 물들인다. 해 뜨고 질 때는 노을빛, 밤에는 어둡게. 밤에는 조명 둘레가 밝다.
  function drawLight(s) {
    const W = canvas.width, h = canvas.height;
    if (sky.glow > 0.02) {
      g.fillStyle = sky.dawn ? `rgba(255,170,150,${sky.glow * 0.08})` : `rgba(255,130,60,${sky.glow * 0.1})`;
      g.fillRect(0, 0, W, h);
    }
    if (sky.dark < 0.02) return;
    g.fillStyle = `rgba(18,22,58,${sky.dark * 0.3})`;
    g.fillRect(0, 0, W, h);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = sky.dark;
    for (const it of s.items) {
      const f = furnOf(it.type);
      if (!f.light) continue;
      // 빛은 그림 윗부분(전등갓, 불꽃)에서 퍼진다.
      const top = f.wall ? HANG_MID - 5 : WALL_H + (it.y + 1) * TILE - atlas[f.sprite].height;
      const mid = f.wall ? slotCenter(s, it.x) : PAD + it.x * TILE + 8 * widthOf(it.type);
      g.drawImage(glowOf(f.light), mid - GLOW_R, top + 5 - GLOW_R);
    }
    // PC방에서 켜져 있는 모니터와, 손님이 뿜는 불도 둘레를 밝힌다.
    for (const c of G.world.customers) {
      if (moodOf(c) === 'fire') g.drawImage(glowOf('#ff9a4c'), PAD + (c.x + c.seat.tx) * TILE / 2 + 8 - GLOW_R, WALL_H + (c.y + c.seat.ty) * TILE / 2 - GLOW_R);
      if (c.state !== 'pc_use' && c.state !== 'pc_request') continue;
      g.drawImage(glowOf('#9fd0ff'), PAD + c.seat.tx * TILE + 8 - SCREEN_R, deskTop(c.seat.ty) + 5 - SCREEN_R, SCREEN_R * 2, SCREEN_R * 2);
    }
    for (const [x, y] of cafe.lit()) g.drawImage(glowOf('#ffd34d'), x - GLOW_R, y - GLOW_R); // 생일 케이크의 촛불
    // 만드는 중인 화구와 조리기의 불빛
    for (const it of s.items) if (it.type === 'stove' && it.cook) g.drawImage(glowOf('#ffb35c'), PAD + it.x * TILE + 8 - SCREEN_R, WALL_H + it.y * TILE + 2 - SCREEN_R, SCREEN_R * 2, SCREEN_R * 2);
    for (const [x, y] of bath.lit()) g.drawImage(glowOf('#ffdf9e'), x - SCREEN_R, y - SCREEN_R, SCREEN_R * 2, SCREEN_R * 2);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  // ── 테마 완성 효과 ── 완성한 테마(doneThemes)마다 가게에 떠다니는 것. 시각만으로 자리를 정해서 따로 기억하는 것이 없다.
  let fx = [], fxItems = null, fxN = 0;
  function readThemes(s) {
    if (fxItems === s.items && fxN === s.items.length) return;
    fxItems = s.items; fxN = s.items.length; fx = doneThemes(s);
  }
  const spread = i => (i * 0.618034) % 1; // i번째 것을 고르게 흩어 놓는다
  const dot = (x, y, w, h, color, alpha) => { g.globalAlpha = Math.max(0, Math.min(1, alpha)); g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); g.globalAlpha = 1; };
  // 글자 한 칸이 픽셀 하나인 작은 그림. 찍을 픽셀 [dx, dy, 색(없으면 그때그때 정하는 색)]만 미리 뽑아 둔다.
  // 벽과 바닥은 밝은 것도 어두운 것도 있다. 어두운 음표에는 밝은 테두리를, 밝은 별과 별똥별에는 남색 테두리를 둘러서 어디서나 보이게 한다.
  const NIGHT = '#4a5ab8';
  const parseBits = (...rows) => rows.flatMap((row, dy) => [...row].flatMap((ch, dx) => (ch === '.' ? [] : [[dx, dy, { '#': INK, w: '#ffffff', n: NIGHT }[ch]]])));
  const BITS = {
    wings: parseBits('oo...oo', 'ooo#ooo', '.oo#oo.', '.o.#.o.'), folded: parseBits('.o.o.', '.o#o.', '.o#o.', '..#..'),
    bubble: parseBits('.oo.', 'ow.o', 'o..o', '.oo.'), big: parseBits('..oo..', '.ow.o.', 'ow...o', 'o....o', '.o..o.', '..oo..'),
    petal: parseBits('.oo', 'ooo', 'oo.'), petal2: parseBits('oo..', '.ooo', '..oo'), paw: parseBits('.o.o.', 'o...o', '.ooo.', '.ooo.'),
    note: parseBits('..ooooo', '..o###o', '..o#ooo', '..o#o..', 'ooo#o..', 'o###o..', 'o###o..', 'ooooo..'), star: parseBits('..n..', '.non.', 'nooon', '.non.', '..n..'),
  };
  function bits(name, x, y, color, alpha) {
    const left = Math.round(x), top = Math.round(y);
    for (const [dx, dy, own] of BITS[name]) dot(left + dx, top + dy, 1, 1, own || color, alpha);
  }
  // 바닥에 찍히는 것(가구와 친구 아래). 어두운 바닥에는 밝게 찍힌다.
  function drawThemeFloor(s, time) {
    if (!fx.includes('pets')) return;
    const W = s.cols * TILE, H = s.rows * TILE, now = Math.floor(time / 0.45);
    for (let j = 0; j < 10; j++) {
      const at = (now - j) * 0.45, x = PAD + W * (0.5 + 0.4 * Math.cos(at * 0.35)), y = WALL_H + H * (0.52 + 0.36 * Math.sin(at * 0.7)) + ((now - j) % 2 ? 4 : 0);
      const { x: cx, y: cy } = tileAt(x, y), dark = ['carpet', 'pccarpet'].includes(s.floor[cy * s.cols + cx]);
      bits('paw', x, y, dark ? '#fbe3bf' : '#6b4329', 0.8 * (1 - j / 10));
    }
  }
  // 가게 안을 떠다니는 것(가구와 손님 위)
  function drawThemeAir(s, time) {
    const W = s.cols * TILE, H = s.rows * TILE, bottom = WALL_H + H;
    if (fx.includes('garden')) for (let i = 0; i < 4; i++) {
      const x = PAD + W * (0.5 + 0.42 * Math.sin(time * 0.23 + i * 2.1)), y = WALL_H + H * (0.42 + 0.4 * Math.sin(time * 0.37 + i * 1.7)) + Math.sin(time * 5 + i) * 1.5;
      const open = Math.floor(time * 7 + i) % 3 > 0;
      bits(open ? 'wings' : 'folded', x - (open ? 3 : 2), y, ['#ffd34d', '#ff7fc4', '#8ce0ff', '#fff7ea'][i], 1);
    }
    if (fx.includes('sea')) for (let i = 0; i < 10; i++) {
      const k = (time * 0.11 + spread(i)) % 1, x = PAD + 2 + (W - 10) * spread(i * 3 + 1) + Math.sin(time * 1.6 + i) * 2;
      bits(i % 3 ? 'bubble' : 'big', x, bottom - 6 - k * (H + 12), '#a9e1ff', 1.5 * (1 - k));
    }
    if (fx.includes('night')) {
      for (let i = 0; i < 12; i++) {
        const a = Math.sin(time * 1.3 + i * 1.9), x = PAD + 4 + (W - 8) * spread(i * 2 + 1), y = WALL_H + 4 + (H - 8) * spread(i * 5 + 2);
        bits('star', x - 2, y - 2, '#ffe06a', a);
      }
      const k = (time % 5) / 1.1, from = PAD + W * (0.1 + 0.5 * spread(Math.floor(time / 5))); // 5초마다 별똥별 하나가 비스듬히 떨어진다
      if (k < 1) for (const edge of [1, 0]) for (let j = 11; j >= 0; j--) {
        const x = from + k * W * 0.45 - j * 1.6, y = 4 + k * H * 0.7 - j * 1.2, head = j < 3;
        dot(x - edge, y - edge, (head ? 3 : 2) + edge * 2, (head ? 2 : 1) + edge * 2, edge ? NIGHT : head ? '#ffffff' : '#ffe06a', (1 - j / 12) * (1.4 - k));
      }
    }
    if (fx.includes('retro')) s.items.filter(it => FURN[it.type].theme === 'retro').forEach((it, i) => {
      const k = (time * 0.35 + spread(i)) % 1, wall = it.y === WALL_ROW;
      const x = wall ? slotCenter(s, it.x) : PAD + it.x * TILE + 8 * widthOf(it.type), y = wall ? HANG_MID : WALL_H + it.y * TILE - 4;
      note(Math.round(x + 2 + Math.sin(time * 2.4 + i) * 3), Math.round(y - k * 12), 1 - k);
    });
    if (fx.includes('hanok')) for (let i = 0; i < 10; i++) {
      const k = (time * 0.09 + spread(i)) % 1, x = PAD + ((W * spread(i * 3 + 2) + k * W * 0.5 + Math.sin(time * 1.2 + i) * 4) % (W - 4)), y = 4 + k * (WALL_H + H - 10);
      bits(Math.floor(time * 2 + i) % 2 ? 'petal' : 'petal2', x, y, i % 3 ? '#ff9fbd' : '#fff0f4', (1 - k) * 4);
    }
    if (fx.includes('cozy')) for (let i = 0; i < 12; i++) {
      const x = PAD + 4 + (W - 10) * spread(i * 2 + 1) + Math.sin(time * 0.6 + i * 1.3) * 7, y = WALL_H + 2 + (H - 8) * spread(i * 3 + 2) + Math.cos(time * 0.5 + i * 2.1) * 6, a = 0.35 + 0.35 * Math.sin(time * 1.7 + i * 1.1);
      dot(x - 1, y, 5, 3, '#ff9a3c', a * 0.7); dot(x, y - 1, 3, 5, '#ff9a3c', a * 0.7); dot(x, y, 3, 3, '#fff3c4', a + 0.3);
    }
  }

  // 김: (x, y)에서 n줄기가 흔들리며 올라간다.
  function steam(x, y, n, time) {
    g.fillStyle = '#fff7ea';
    for (let i = 0; i < n; i++) {
      const t = (time * 0.8 + i / n) % 1;
      g.globalAlpha = 1 - t;
      g.fillRect(x + i * 3 + Math.round(Math.sin(time * 3 + i)), Math.round(y - t * 7), 1, 2);
    }
    g.globalAlpha = 1;
  }

  const bath = createBathPainter({ g, atlas, spr, sprOnTile, bubble, patienceLine, steam, guestStar, shadow });
  // 접시가 놓이는 곳(왼쪽 위). 앉은 쪽으로 조금 당겨서, 마주 앉은 두 손님의 접시가 겹치지 않는다.
  const dishAt = ({ x, y, tx, ty }) => ({ x: PAD + tx * TILE + 3 + (x - tx) * 4, y: WALL_H + ty * TILE - 1 + (y - ty) * 2 });
  const cafe = createCafePainter({ g, canvas, atlas, spr, steam, miniOf, petAt, dishAt });

  function drawItem(it, time) {
    const f = furnOf(it.type);
    if (SHOP_TYPES[G.state.type].bath && bath.item(it, time)) return;
    if (it.type !== 'stove' && cafe.item(it, time)) return;
    if (it.type !== 'stove') {
      // 편의점의 진열대와 냉장고는 놓인 양에 따라 그림이 다르다(비었음, 조금, 가득). 다른 가게에 놓으면 장식이라 가득 찬 그림이다.
      // PC석은 손님이 쓰는 동안 화면이 켜지고, 온 까닭에 맞는 화면이 나온다.
      const held = f.goods && SHOP_TYPES[G.state.type].self ? heldOn(it) : null;
      const user = f.pcSeat && G.world.customers.find(c => c.seat?.id === it.id && (c.state === 'pc_use' || c.state === 'pc_request'));
      // 분식의 떡볶이 철판은 만들어 둔 떡볶이가 있을 때만 끓는다.
      const works = f.role && worksIn(G.state.type, it.type), cold = works && f.role === 'pan' && !panFull();
      sprOnTile(held != null ? `${f.sprite}_${held === 0 ? 0 : held * 2 <= SHELF_CAP ? 1 : 2}`
        : cold ? `${f.sprite}_empty` : f.blink && Math.floor(time * 1.5) % 2 ? f.blink : f.sprite, it.x, it.y, 0, widthOf(it.type));
      const x = PAD + it.x * TILE, bottom = WALL_H + (it.y + 1) * TILE;
      if (works && !cold && (f.role === 'pan' || f.role === 'eomuk')) for (let i = 0; i < widthOf(it.type); i++) steam(x + 4 + i * 13, bottom - atlas[f.sprite].height + 1, 3, time + i * 0.4);
      if (user) {
        // 게임을 이기거나 진 손님의 화면은 잠깐 바뀐다.
        const stuck = user.request === 'fix' && user.state === 'pc_request', top = deskTop(it.y);
        const kind = user.react?.kind, result = (kind === 'win' || kind === 'lose') && kind;
        spr(`pcscr_${stuck ? 'fix' : result || user.purpose}_${Math.floor(time * (stuck ? 9 : result ? 5 : 1.6) + it.id) % 2}`, x + 3, top + 2);
        // 가져다준 음식과 간식은 책상 위에 놓여 있다. 음식을 먹는 동안에는 머리에 가리지 않게 모니터 앞에 올려 두고, 김이 난다.
        if (user.got && time >= user.got.at) {
          const meal = user.got.hot && time < user.got.at + PC_EAT;
          g.drawImage(miniOf(atlas[user.got.icon]), x + 7, top + (meal ? 0 : 5));
          if (meal) steam(x + 10, top - 1, 2, time);
        }
      }
      const mess = f.pcSeat && !user && messAt(it.id);
      if (mess) spr(mess.icon, x + 2, deskTop(it.y) + 5);
      // 마네킹에 입혀 둔 옷은 몸통 위에 겹쳐 그린다. 모자는 머리에 씌운다.
      const shown = it.show && recipeOf(it.show);
      if (shown) g.drawImage(atlas[shown.icon], x, bottom - atlas.mannequin.height + (shown.worn?.cap ? -8 : 5));
      // 탈의실에 손님이 들어가 있으면 커튼 아래로 신발이 보인다.
      if (f.fit && G.world.customers.some(c => c.state === 'fit' && c.room === it.id)) {
        g.fillStyle = '#1e1616';
        g.fillRect(x + 4, bottom - 3, 3, 2); g.fillRect(x + 9, bottom - 3, 3, 2);
      }
      return;
    }
    // 만드는 기구: 쉬는 모습, 만드는 모습(두 가지면 번갈아), 다 만든 모습
    const state = cookState(it), making = it.cook && recipeOf(it.cook.r), beat = Math.floor(time * 4) % 2, x = PAD + it.x * TILE, top = WALL_H + (it.y + 1) * TILE - 24;
    const looks = state === 'cooking' ? [beat && `${f.sprite}_on_b`, `${f.sprite}_on`] : [state === 'done' && `${f.sprite}_done`], sprite = looks.find(name => atlas[name]) || f.sprite;
    sprOnTile(f.cloth && making ? tintedSprite(atlas, sprite, making.worn?.top?.[0] || colorOf(atlas[making.icon])) : f.foam && making ? tintedSprite(atlas, sprite, FOAMS[making.foam || 'white'][0]) : sprite, it.x, it.y);
    if (f.pan && making) {
      // 끓는 동안에는 팬 속의 음식이 좌우로 뒤집히며 들썩인다.
      g.save();
      g.translate(x + 3 + (state === 'cooking' && beat ? 10 : 0), top + 4);
      if (state === 'cooking' && beat) g.scale(-1, 1);
      g.drawImage(panFood(atlas[making.icon]), 0, 0);
      g.restore();
    }
    if (state === 'cooking' && !SHOP_TYPES[G.state.type].stand) steam(x + 5, top + 3, 3, time);
    for (let i = 1; i < it.lv; i++) spr('star', PAD + it.x * TILE + 1 + (i - 1) * 6, WALL_H + it.y * TILE + 1);
  }

  // 자리에 있는 손님인지(앉았거나, 옷걸이·어묵 통 곁에 섰거나)
  const settled = c => c.state === 'wait' || c.state === 'eat' || (c.state === 'ask' && !c.stop) || c.state === 'rest' || c.state === 'with' || c.state === 'nibble';
  // 먹는 손님의 젓가락질: 0에서 1로 되풀이된다. 앞쪽 절반은 음식이 접시에서 입으로 올라가고, 그다음은 씹는다.
  const biteOf = (c, time, shift = 0) => (time * 0.7 + c.id * 0.37 + shift) % 1;
  // 둘이 나란히 앉은 손님 가운데 테이블 쪽에 앉은 친구가 얼마나 비켜 앉았는지(px). 혼자면 0
  const nearOf = c => (c.mate == null ? 0 : c.seat?.tx > c.seat?.x ? 4 : -4);
  // 앉은 키(그림의 높이). 꼬마는 다른 손님보다 작아서 입과 머리의 높이를 이만큼 맞춰야 한다.
  const sitH = look => atlas[`cust${look}_sit`].height;
  const shortOf = c => sitH(0) - sitH(c.look);
  // 손님의 표정(sprites.js의 facedSprite): 매우면 불을 뿜고(fire) 얼굴이 빨개지고(hot), 챙겨 주면 웃는다(smile). 물을 기다리는 동안에는 되풀이해서 뿜는다.
  function moodOf(c) {
    if (c.state === 'ask' && c.request === 'water') return c.t >= PUFF_EVERY && c.t % PUFF_EVERY < PUFF_TIME ? 'fire' : 'hot';
    return c.react && (c.state === 'eat' || c.state === 'ask') ? c.react.kind : c.state === 'pose' && c.kind ? 'smile' : null;
  }

  function drawCustomer(c, time) {
    if (c.state === 'fit') return; // 탈의실 안에 있다
    const inPc = c.state === 'pc_use' || c.state === 'pc_request';
    const waiting = settled(c) || inPc;
    const seated = waiting && c.seat && !c.seat.stand; // 서서 고르는 가게(옷가게)에서는 앉지 않는다
    // 새 옷을 입고 나와 뽐내는 동안(pose)에는 앞을 보고 서서 살짝 뛴다.
    const posing = c.state === 'pose', still = waiting || posing || (c.stop && c.state !== 'in') || (c.state === 'pc_wait' && !c.path.length);
    // PC방 손님의 반응: 이기면 두 팔을 들고 들썩이고, 지면 책상에 엎드리고, 웃길 때는 몸을 흔든다.
    const react = inPc && c.react?.kind, beat = Math.floor(time * 7) % 2;
    const frame = seated ? (react === 'win' && c.up ? 'cheer' : 'sit') : still ? 'b' : Math.floor(c.walk * 6) % 2 ? 'a' : 'b';
    const mood = moodOf(c), dining = (c.state === 'eat' && !c.seat.stand && !mood) || c.state === 'nibble'; // 먹는 중
    const eating = (c.state === 'eat' && c.seat.stand) || (inPc && !react && c.got?.hot && time >= c.got.at && time < c.got.at + PC_EAT);
    const bob = eating ? Math.floor(time * 4) % 2 : dining && biteOf(c, time) > 0.55 ? Math.floor(time * 5) % 2 : mood === 'fire' || mood === 'hot' ? Math.floor(time * 8) % 2 : 0;
    const act = cafe.pose(c, time); // 카페에서 머물며 하는 몸짓. 다른 가게에서는 비어 있다
    const pose = (react === 'win' ? -2 * beat : react === 'lose' ? 4 : 0) + (act.dy || 0), sway = (react === 'lol' ? beat : 0) + (act.dx || 0);
    // 옆으로 걸을 때는 옆모습이다. 테이블이 옆에 있으면 먹고 쉬는 동안 테이블 쪽을 보고 앉는다(기다릴 때와 표정을 지을 때는 앞을 본다).
    const toTable = seated && !inPc && !c.up && !mood && !act.front && c.mate == null && ['eat', 'rest', 'with'].includes(c.state) ? c.seat.tx - c.seat.x : 0;
    const side = still ? toTable : goingSide(c), view = side ? 'side_' : c.up && !act.front ? 'back_' : '', flip = side < 0 ? '~' : '';
    const dy = seated ? -5 + bob + pose - (c.up && inPc ? CHAIR_TUCK : 0) + (toTable ? 1 : 0) : posing && Math.floor(time * 6) % 2 ? -1 : act.dy || 0; // 옆모습으로 앉으면 다리가 한 줄 길다
    if (!seated) shadow(PAD + c.x * TILE + (c.mate == null ? 3 : 0), WALL_H + (c.y + 1) * TILE, c.mate == null ? 10 : 18);
    // 둘이 온 손님은 나란히 다니고 나란히 앉는다.
    const people = c.mate == null ? [[c.look, 0]] : [[c.mate, seated ? 4 : 5], [c.look, seated ? -4 : -3]];
    for (const [i, [look, dx]] of people.entries()) {
      const base = `cust${look}_${view}${frame}`, bite = biteOf(c, time, i * 0.45), mate = c.mate != null && i === 0;
      // 앞을 보는 손님은 표정이 있다. 둘이 왔으면 테이블 쪽 친구가 불을 뿜고, 옆의 친구는 그것을 보고 웃는다.
      const face = act.face || (view && (act.front == null || view === 'back_') ? null : mood ? (c.mate == null || dx === nearOf(c) ? mood : 'smile') : dining && bite > 0.42 && bite < 0.62 ? 'eat' : blinking(time, c.id + look) ? 'blink' : null);
      // 입어 보고 산 손님은 그 옷을 입은 모습으로 나간다.
      sprOnTile((c.worn ? wornSprite(atlas, base, c.worn) : facedSprite(atlas, base, face, act.arms)) + flip, c.x + (dx + sway) / TILE, c.y, dy);
      cafe.over(c, time, PAD + c.x * TILE + sway, WALL_H + (c.y + 1) * TILE - atlas[base].height + dy, view, atlas[base].height);
      // 하굣길 친구 둘은 책가방을 멨다.
      if (c.kind === 'pair' && c.mate != null) spr(`schoolbag_${mate ? 'y' : 'r'}${view && `_${view.slice(0, -1)}`}${flip}`, PAD + c.x * TILE + dx, WALL_H + (c.y + 1) * TILE - atlas[base].height + dy);
    }
    if (dining && !c.up) drawBite(c, time);
    if (c.bag) spr('togobag', PAD + c.x * TILE + (c.dir > 0 ? 8 : -4), WALL_H + c.y * TILE + 4);
    // PC방에서 빌린 헤드셋은 나갈 때 두고 간다.
    if (inPc && time >= c.headset) spr('pcheadset', PAD + (c.x + (c.mate == null ? 0 : -4 / TILE)) * TILE + sway, WALL_H + (c.y + 1) * TILE - sitH(c.look) + dy);
    // 서서 고르는 가게: 받은 것을 몸에 대 보고(eat), 탈의실로 들고 가고(try), 입지 않는 것은 들고 나간다(bought)
    if ((c.state === 'eat' && c.seat.stand) || c.state === 'try' || (c.state === 'out' && c.bought)) {
      const x = PAD + c.x * TILE + (c.dir > 0 ? 8 : -1), y = WALL_H + c.y * TILE + 4 - bob;
      g.drawImage(miniOf(atlas[recipeOf(c.order).icon]), Math.round(x), Math.round(y));
    }
    // 편의점: 고른 것을 바구니에 담아 들고 다닌다.
    if (c.basket?.length) spr('basket', PAD + c.x * TILE + (c.dir > 0 ? 9 : -1), WALL_H + c.y * TILE + 5);
  }

  // 카페에서 마주 앉은 둘의 접시는 반으로 자르기 전까지 테이블 가운데에 놓인다.
  const plateAt = c => dishAt(c.pal && c.split == null ? { ...c.seat, x: c.seat.tx, y: c.seat.ty } : c.seat);
  // 시킨 것은 작은 접시로 테이블에 놓인다. 따뜻한 음식은 김이 나고, 다 먹고 쉬는 동안에는 빈 그릇만 남는다.
  function drawDish(c, time) {
    if (cafe.table(c, time)) return;
    const r = recipeOf(c.order), at = plateAt(c);
    if (c.state === 'rest' || (c.state === 'ask' && c.back === 'rest')) { spr(r.drink ? 'cup_empty' : 'plate_empty', at.x, at.y + 3); return; }
    g.drawImage(miniOf(atlas[r.icon]), at.x, at.y);
    if (r.steam) steam(at.x + 3, at.y, 2, time + c.id);
  }
  // 젓가락(포크)으로 집은 것이 접시에서 입으로 올라간다. 면이면 가닥이 늘어진다. 어묵 손님은 꼬치를 들고 먹는다.
  function drawBite(c, time) {
    const k = biteOf(c, time), left = PAD + c.x * TILE, top = WALL_H + (c.y + 1) * TILE - 18 + shortOf(c), side = c.dir > 0 ? 1 : -1;
    if (c.state === 'nibble') {
      spr('skewer', left + (side > 0 ? 11 : 0), top + (k > 0.4 && k < 0.65 ? 3 : 6));
      return;
    }
    const r = recipeOf(c.order);
    if (k > 0.6 || r.drink) return;
    const lean = cafe.pose(c, time).front ? 0 : (c.seat.tx - c.seat.x) * 5; // 테이블을 보고 앉으면 입도 그쪽에 있다. 안락의자에서는 앞을 본다
    const up = Math.min(1, k / 0.45), dish = plateAt(c), mouth = { x: left + 8 + lean + nearOf(c), y: top + 3 };
    const x = Math.round(dish.x + 5 + (mouth.x - dish.x - 5) * up), y = Math.round(dish.y + 3 + (mouth.y - dish.y - 3) * up);
    g.fillStyle = SHOP_TYPES[G.state.type].stay ? '#8f929c' : '#9a6842'; // 카페에서는 포크, 분식에서는 젓가락
    for (let i = 0; i < 6; i++) g.fillRect(x + side * i, y + 2 + (i >> 1), 1, 1);
    g.fillStyle = INK; g.fillRect(x - 2, y - 1, 4, 4);
    g.fillStyle = colorOf(atlas[r.icon]); g.fillRect(x - 1, y, 2, 2);
    if (r.noodle && up > 0.3) for (const dx of [-1, 1]) g.fillRect(x + dx, y + 3, 1, Math.max(1, Math.min(6, dish.y + 3 - y)));
  }
  // 매운 것을 먹고 뿜는 불: 테이블 쪽으로 뿜는다. 처음에는 작게 터지고 커진다. 뒤돌아 앉은 손님의 불은 머리 너머로 솟는다.
  const flames = {};
  function flame(name, dir) {
    if (dir === 'right') return atlas[name];
    if (dir === 'left') return atlas[`${name}~`];
    const src = atlas[name];
    return (flames[name + dir] ||= makeCanvas(src.height, src.width, c => { c.translate(src.height / 2, src.width / 2); c.rotate(dir === 'down' ? Math.PI / 2 : -Math.PI / 2); c.drawImage(src, -src.width / 2, -src.height / 2); }));
  }
  function drawFire(c, time) {
    const { x, y, tx, ty } = c.seat, dir = tx > x ? 'right' : tx < x ? 'left' : ty > y ? 'down' : 'up';
    const age = c.state === 'ask' ? c.t % PUFF_EVERY : 9; // 다시 뿜기 시작한 뒤 지난 시간
    const img = flame(age < 0.15 ? 'fire_s' : Math.floor(time * 9) % 2 ? 'fire_a' : 'fire_b', dir);
    const cx = PAD + c.x * TILE + 8 + nearOf(c), top = WALL_H + (c.y + 1) * TILE - 5 - sitH(nearOf(c) > 0 ? c.mate : c.look);
    const at = { right: [cx + 3, top + 8 - (img.height >> 1)], left: [cx - 3 - img.width, top + 8 - (img.height >> 1)], down: [cx - (img.width >> 1), top + 10], up: [cx - (img.width >> 1), top + 3 - img.height] }[dir];
    g.drawImage(img, Math.round(at[0]), Math.round(at[1]));
  }

  // 자는 친구가 덮는 담요는 입고 있던 옷이나 등에 멘 것의 색이다. 아무것도 안 입었으면 담요 없이 잔다.
  const blanketOf = ({ wear }) => { const own = wear.body || wear.back; return own && colorOf(atlas[`wear_${own}`]); };
  // 동물 그림은 pet_<종>_<다리><꼬리><얼굴>이다(sprites.js). 꼬리는 신나 있거나 손님을 반길 때 흔들고, 얼굴은 기쁠 때 웃는다.
  function drawPet(p, time) {
    if (p.state === 'bath' || (p.sat && p.on)) return; // 목욕탕에서 씻는 중이거나(render-bath.js) 카페 손님의 무릎 위에 있다(render-cafe.js)
    const pet = petById(p.id), spot = petSpot(p), use = spot.using && FURN[spot.using.type].use;
    if (use === 'in') {
      drawInHouse(pet, spot.using, time);
      if (p.gift) drawGift(PAD + spot.x * TILE + 9, WALL_H + (spot.y + 1) * TILE - 10, false, time);
      return;
    }
    const napping = p.state === 'nap', beside = p.state === 'lap' && p.sat; // beside: 카페 손님 곁에 앉아 있다
    const walking = p.state === 'serve' || p.state === 'errand' || p.state === 'fill' || (p.state === 'walk' && !p.eat) || ((p.state === 'play' || p.state === 'lap') && p.path.length > 0);
    const legs = walking && Math.floor(p.walk * 8) % 2 ? 'b' : 'a';
    // 개는 꼬리를 빠르게, 고양이는 느긋하게 흔든다.
    const tail = p.boost > 0 || p.wag > 0 ? 1 + Math.floor(time * (PETS[pet.species].cat ? 2.5 : 9)) % 2 : '';
    const awake = `${legs}${tail}${p.joy > 0 || beside ? 'h' : ''}`, frame = napping ? napFrame(atlas, pet.species, blanketOf(pet)) : p.joy <= 0 && !beside && blinking(time, p.id) ? blinkFrame(atlas, pet.species, awake) : awake;
    // 간식은 머리 위에서 입으로 내려오고(TREAT_DROP초), 그 뒤로는 고개를 까딱이며 씹는다.
    const chewing = (p.eat && p.eat.t <= TREAT_TIME - TREAT_DROP) || use === 'eat';
    const play = playing(p) && G.world.play, pounce = play?.toy?.state === 'pounce' ? Math.sin(pounceRatio(play.toy) * Math.PI) * 9 : 0;
    const trick = p.act?.kind === 'trick' && p.act.trick, beat = Math.floor(time * 5) % 2;
    let dy = -Math.round(pounce);
    if (pounce) dy = Math.min(dy, 0);
    else if (chewing || use === 'swim') dy = Math.floor(time * (use === 'swim' ? 3 : 8)) % 2;
    else if (trick === 'dance') dy = -3 * beat;
    else if (!walking && !napping && !beside) dy = p.joy > 0 ? -2 * (Math.floor(time * 7) % 2) : p.boost > 0 ? -(Math.floor(time * 6) % 2) : 0;
    // 좋아하는 간식을 먹으면 제자리에서 빙글 돈다.
    const flip = (p.dir < 0) !== (Math.floor(p.spin * 6) % 2 === 1 || (trick === 'dance' && Math.floor(time * 2.5) % 2 === 1));
    const h = atlas[`pet_${pet.species}_${frame}`].height;
    const x = Math.round(PAD + spot.x * TILE) + (beside ? (p.dir < 0 ? -3 : 3) : 0), y = Math.round(WALL_H + (spot.y + 1) * TILE - h - 1 + dy - spot.up); // 손이 닿게 바짝 다가앉는다
    if (!spot.up) shadow(x + 1, WALL_H + (spot.y + 1) * TILE, 12);
    if (trick === 'bang') {
      // 빵야: 배를 보이고 벌렁 눕는다(그림을 위아래로 뒤집는다)
      g.save();
      g.translate(x, WALL_H + (spot.y + 1) * TILE - 2);
      g.scale(1, -1);
      petAt(g, 0, 0, pet.species, 'flop', { ...pet.wear, hat: undefined }, flip);
      g.restore();
      return;
    }
    // 가만히 있을 때 하는 짓: 앉기, 기지개(천천히 숙였다가 일어난다), 긁기(앉아서 몸을 떤다)
    // 노는 동안: 공을 기다릴 때와 노릴 때 앞을 낮추고 엉덩이를 든다. 손: 앉아서 앞발을 내민다.
    const act = !napping && !walking && !beside && !p.eat && p.joy <= 0 && p.act;
    const ready = play && !p.act && p.joy <= 0 && !p.path.length && (play.kind === 'train' ? false : !play.toy || play.toy.state === 'stalk');
    const stalking = play?.toy?.state === 'stalk';
    const pose = trick ? (trick === 'sit' || trick === 'paw' ? 'sit' : null)
      : stalking ? (Math.floor(time * 8) % 2 ? 'bow' : 'bowLow')
      : ready ? (beat ? 'bow' : null)
      : beside || use === 'top' || (play?.kind === 'train' && !p.path.length && p.joy <= 0) ? 'sit'
      : !act ? null
      : act.kind === 'sit' ? 'sit'
      : act.kind === 'scratch' ? (Math.floor(time * 9) % 2 ? 'sit' : 'sitNod')
      : Math.min(act.len - act.t, act.t) < 0.3 ? 'bow' : 'bowLow';
    if (pose) g.drawImage(posedPet(pet.species, frame, pet.wear, flip, pose), x, y - HAT_ROOM);
    else petAt(g, x, y, pet.species, frame, pet.wear, flip);
    if (trick === 'paw') {
      const px = flip ? x : x + 12, up = beat;
      g.fillStyle = INK; g.fillRect(px, y + 6 - up, 4, 4);
      g.fillStyle = petPaw(pet.species); g.fillRect(px + 1, y + 7 - up, 2, 2);
    }
    if (use === 'swim') spr('petpool_front', PAD + spot.using.x * TILE, WALL_H + (spot.using.y + 1) * TILE - atlas.petpool_front.height);
    if (play?.toy?.state === 'mouth') spr('ball', flip ? x - 3 : x + 12, y + 6);
    if (napping) {
      const t = time % 1.6 / 1.6;
      g.globalAlpha = 1 - t;
      spr('zzz', x + 11, y - 2 + NAP_DROP - t * 6);
      g.globalAlpha = 1;
    }
    // 목욕탕에서 씻은 날에는 털이 반짝인다.
    if (washedToday(pet) && (time * 0.7 + p.id * 0.3) % 1 < 0.3) spr('bt_spark', x + (Math.floor(time * 0.7 + p.id * 0.3) % 2 ? 9 : -2), y);
    if (p.eat && !chewing) {
      const fall = (TREAT_TIME - p.eat.t) / TREAT_DROP;
      g.drawImage(atlas[p.eat.icon], flip ? x - 3 : x + 2, Math.round(y - 11 + fall * 12));
    }
    // 서빙하러 갈 때는 손님이 시킨 음식을 작게 줄여 입에 물고 간다.
    // 편의점에서 계산하러 갈 때는 빈손이고(시킨 것이 없다), 진열대를 채우러 갈 때는 상자를 물고 간다.
    const customer = p.state === 'serve' && G.world.customers.find(c => c.id === p.target);
    const carried = customer?.order ? recipeOf(customer.order).icon : p.state === 'fill' ? 'box' : p.carry;
    if (carried) g.drawImage(miniOf(atlas[carried]), flip ? x - 2 : x + 8, y + 5);
    if (!p.gift) return;
    if (carried || p.eat || play?.toy?.state === 'mouth') drawGift(flip ? x + 6 : x, y - 3, flip, time); // 입에 다른 것을 물고 있으면 등에 얹는다
    else drawGift(flip ? x - 5 : x + 11, y + (napping ? 6 : 4), flip, time);
  }
  // 친구가 물어 온 선물: 반짝인다. 친구를 누르면 받는다.
  function drawGift(x, y, flip, time) {
    const top = y - Math.floor(time * 3) % 2, sx = flip ? x - 1 : x + 10;
    spr('gift_s', x, top);
    if (Math.floor(time * 2.5) % 3) { g.fillStyle = '#fff3c4'; g.fillRect(sx - 1, top - 2, 3, 1); g.fillRect(sx, top - 3, 1, 3); }
  }

  // 개집 안에서 자는 친구: 문 안에 얼굴만 보인다.
  function drawInHouse(pet, it, time) {
    const house = atlas.doghouse, x = PAD + it.x * TILE, top = WALL_H + (it.y + 1) * TILE - house.height;
    g.save();
    g.beginPath(); g.rect(x + 4, top + 9, 8, 7); g.clip();
    petAt(g, x - 2, top + 8 - NAP_DROP, pet.species, napFrame(atlas, pet.species), { ...pet.wear, hat: undefined });
    g.restore();
    const t = time % 1.6 / 1.6;
    g.globalAlpha = 1 - t;
    spr('zzz', x + 12, top + 4 - t * 6);
    g.globalAlpha = 1;
  }

  // 던진 공과 드리운 낚싯대
  function drawToy(play, time) {
    const { toy, home } = play, px = x => PAD + x * TILE + 8, py = y => WALL_H + (y + 1) * TILE;
    if (play.kind === 'ball') {
      if (toy.state === 'mouth') return; // 물고 있는 공은 친구와 같이 그린다
      const k = toy.state === 'air' ? throwRatio(toy) : 1;
      const x = px(home.x + (toy.x - home.x) * k), y = py(toy.from.y + (toy.y - toy.from.y) * k);
      g.fillStyle = 'rgba(59,43,43,0.3)'; g.fillRect(Math.round(x) - 2, Math.round(y) - 3, 5, 1);
      spr('ball', x - 3, y - 9 - Math.sin(k * Math.PI) * 22);
      return;
    }
    const x = px(toy.x) + Math.sin(time * 5) * 2, y = py(toy.y) - 16 + (toy.state === 'pounce' ? 6 : Math.abs(Math.sin(time * 6)) * -4);
    g.fillStyle = INK;
    for (let i = 0; i < 26; i++) g.fillRect(Math.round(x + (i * i) / 60), Math.round(y - i), 1, 1); // 줄
    spr('lure', x - 3, y - 1);
  }

  // PC방 손님의 반응 표시. t는 남은 시간이라, 뜰 때는 위로 톡 튀어 오른다.
  function drawReact(c, x, y, time) {
    const { kind, t } = c.react, blink = Math.floor(time * 6) % 2;
    if (kind === 'lol') spr('rx_lol', x - 5, y - 6 - blink);
    else if (kind === 'idea') spr('rx_idea', x - 4, y - 8 - (t > 1.8 ? 2 : 0));
    else if (kind === 'win') {
      g.fillStyle = blink ? '#ffd34d' : '#fff7ea';
      for (const [dx, dy] of blink ? [[-10, 2], [9, -3]] : [[-8, -4], [10, 3]]) {
        g.fillRect(x + dx - 1, y + dy, 3, 1); g.fillRect(x + dx, y + dy - 1, 1, 3);
      }
    }
  }

  // PC방은 자리가 붙어 있어서 말풍선이 뒷줄 손님의 얼굴이나 먼저 뜬 말풍선을 덮는다. 덜 덮는 쪽으로 조금 비켜 띄운다.
  let faces = [], calls = []; // 지금 화면에 있는 손님의 얼굴 [x, y, w, h]과 말풍선 { r: [x, y, w, h], id: 누르면 해결할 자리 }
  const overlap = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  function call(cx, bottom, icon, up, id = null) {
    let aside = 0, least = Infinity;
    for (const dx of [0, -6, 6, -9, 9]) {
      const r = [cx - 9 + dx, bottom - 19, 18, 17];
      if (r[0] < 0 || r[0] + 18 > canvas.width) continue;
      const covered = Math.abs(dx) + faces.reduce((n, f) => n + overlap(r, f), 0) + calls.reduce((n, o) => n + overlap(r, o.r) * 1.5, 0);
      if (covered < least) { least = covered; aside = dx; }
    }
    calls.push({ r: [cx - 9 + aside, bottom - 19, 18, 19], id });
    return bubble(cx, bottom - up, icon, 1, aside);
  }
  // 화면 좌표에 떠 있는 부탁·치우기 말풍선의 자리(가구 id). 없으면 null
  const callAt = p => calls.filter(({ r, id }) => id != null && p.x >= r[0] - 2 && p.x < r[0] + r[2] + 2 && p.y >= r[1] - 2 && p.y < r[1] + r[3] + 2).at(-1)?.id ?? null;

  // PC방: 이용 시간과 하트, 부탁 말풍선, 자리를 기다리는 손님, 빈 선반, 치울 자리를 보여 준다.
  function drawPcOverlays(s, w, time) {
    const quiet = G.edit || G.visit, beat = Math.floor(time * 2) % 2;
    calls = [];
    faces = w.customers.filter(c => !c.path.length).map(c => [PAD + c.x * TILE + (c.mate == null ? 2 : -2), WALL_H + (c.y + 1) * TILE - 24, c.mate == null ? 12 : 20, 12]);
    for (const c of w.customers) {
      if (c.state !== 'pc_use' && c.state !== 'pc_request') continue;
      const left = PAD + c.seat.tx * TILE, top = deskTop(c.seat.ty);
      hearts(PAD + c.x * TILE + 8, WALL_H + (c.y + 1) * TILE - 6, c.hearts, PC_HEARTS);
      if (c.state === 'pc_use') {
        bar(left + 1, top - 3, 14, c.used / c.useT, '#66ad5c');
        if (c.react) drawReact(c, PAD + c.x * TILE + 8, WALL_H + (c.y + 1) * TILE - 24, time);
        continue;
      }
      const b = call(left + 8, top + 1, c.icon, beat, c.seat.id);
      patienceLine(b, 1 - c.t / PC_REQUEST_TIME);
      // 멈춘 컴퓨터: 몇 번 두드렸는지 점으로 보여 준다.
      for (let i = 0; i < (c.request === 'fix' ? PC_FIX_TAPS : 0); i++) {
        g.fillStyle = INK; g.fillRect(b.x + 12, b.y + 2 + i * 4, 4, 4);
        g.fillStyle = i < c.taps ? '#f58a1f' : '#fbe3bf'; g.fillRect(b.x + 13, b.y + 3 + i * 4, 2, 2);
      }
    }
    if (quiet) return;
    // 먹고 간 자리: 누르면 치운다.
    for (const m of w.mess) {
      const it = s.items.find(i => i.id === m.id);
      if (it) call(PAD + it.x * TILE + 8, deskTop(it.y) + 1, 'pi_clean', beat, it.id);
    }
    // 간식이나 음료가 떨어진 선반: 누르면 채운다. 먹을 것이 하나도 없으면 조리기에도 말풍선을 띄운다.
    for (const it of s.items) {
      if (it.y === WALL_ROW || !pcEmpty(it)) continue;
      call(PAD + it.x * TILE + 8, WALL_H + (it.y + 1) * TILE - atlas[FURN[it.type].sprite].height + 4, 'box', -beat);
    }
    const cooker = pcHungry() && s.items.find(i => i.type === 'stove');
    if (cooker) call(PAD + cooker.x * TILE + 8, WALL_H + (cooker.y + 1) * TILE - 21, 'pi_cook', -beat);
    const c = pcGuest();
    if (!c?.plan?.best) return;
    const { best, picky } = c.plan;
    // 앉힐 자리를 화살표로 짚어 준다: 손님이 좋아하는 자리가 있을 때와 처음 배울 때
    if (picky || s.tut === LESSON_SEAT) spr('here', PAD + best.tx * TILE + 2, deskTop(best.ty) - 11 - Math.abs(Math.round(Math.sin(time * 5) * 3)));
    if (w.pcHeld?.id === c.id || c.path.length) return;
    // 앉고 싶은 자리를 의자 색으로 보여 준다.
    patienceLine(call(PAD + c.x * TILE + 8, WALL_H + (c.y + 1) * TILE - 23, `pi_seat_${best.kind}`, 0), patienceLeft(c));
  }
  // 말풍선 아래의 남은 시간. 얼마 안 남으면 빨개진다.
  function patienceLine(b, left) {
    g.fillStyle = left < 0.25 ? '#e2432c' : '#f58a1f';
    g.fillRect(b.x + 2, b.y + 14, Math.max(1, Math.round(14 * left)), 1);
  }
  // 부탁한 것이 선반에서 손님에게 날아간다.
  function drawFly(f) {
    const k = f.t / FLY_TIME;
    if (k > 1) return;
    const x = f.from.x + (f.x - f.from.x) * k, y = f.from.y + (f.y - f.from.y) * k;
    spr(f.icon, PAD + x * TILE, WALL_H + y * TILE - 4 - Math.sin(k * Math.PI) * 14);
  }
  // 앉히면 하트를 받는 자리의 바닥이 반짝인다. 들고 있는 손님을 놓을 자리는 더 밝다.
  function drawPcGlow(w, time) {
    const c = pcGuest();
    if (!c?.plan) return;
    for (const seat of c.plan.good) {
      const x = PAD + seat.x * TILE, y = WALL_H + seat.y * TILE;
      g.globalAlpha = w.pcHeld?.seat === seat.id ? 1 : 0.7 + 0.3 * Math.sin(time * 4);
      g.fillStyle = '#ffd34d';
      g.fillRect(x + 1, y, TILE - 2, TILE); g.fillRect(x, y + 1, TILE, TILE - 2);
      g.fillStyle = '#fff3c4';
      g.fillRect(x + 2, y + 1, TILE - 4, TILE - 2); g.fillRect(x + 1, y + 2, TILE - 2, TILE - 4);
      g.globalAlpha = 1;
    }
  }
  // 끌고 있는 손님은 손가락 위에 매달려 다리를 버둥거린다.
  function drawHeld(w, time) {
    const { id, x, y } = w.pcHeld, c = w.customers.find(o => o.id === id);
    if (!c) return;
    const step = Math.floor(time * 8) % 2 ? 'a' : 'b';
    for (const [look, dx] of c.mate == null ? [[c.look, 0]] : [[c.mate, 5], [c.look, -4]]) spr(`cust${look}_${step}`, x - 8 + dx, y - atlas[`cust${look}_${step}`].height);
  }

  function drawOverlays(s, w, time) {
    // 재주를 가르치는 동안: 느낌표가 뜨면 누를 때다. 남은 시간을 줄로 보여 준다.
    if (w.play?.phase === 'cue') {
      const p = w.pets.find(q => q.id === w.play.pet);
      bubble(PAD + p.x * TILE + 8, WALL_H + (p.y + 1) * TILE - 15 - (Math.floor(time * 8) % 2), 'cue');
    }
    for (const it of s.items) {
      if (it.type !== 'stove' || !it.cook) continue;
      const px = PAD + it.x * TILE, top = WALL_H + (it.y + 1) * TILE - 24;
      if (cookState(it) === 'done') {
        bubble(px + 8, top + 3 + (Math.floor(time * 3) % 2), recipeOf(it.cook.r).icon);
      } else {
        bar(px + 1, top - 2, 14, (Date.now() - it.cook.start) / (it.cook.end - it.cook.start), '#f58a1f');
      }
    }
    // 진열하는 가게: 비어 있는 마네킹 위에 흐린 옷 말풍선을 띄워, 눌러서 옷을 입힐 수 있음을 알린다.
    if (!G.edit && !G.visit && SHOP_TYPES[s.type].display) {
      for (const it of s.items) {
        if (FURN[it.type].show && !it.show) bubble(PAD + it.x * TILE + 8, WALL_H + it.y * TILE - 4 + (Math.floor(time * 2) % 2), SHOP_TYPES[s.type].icon, 0.4);
      }
    }
    // 편의점: 텅 빈 진열대 위에, 창고에 채울 것이 있으면 상자 말풍선을 띄운다. 누르면 채운다. (덜 빈 것은 그림으로만 보인다)
    if (!G.edit && !G.visit && SHOP_TYPES[s.type].self) {
      for (const it of s.items) {
        if (!FURN[it.type].goods || heldOn(it) || !canRestock(it)) continue;
        const top = WALL_H + (it.y + 1) * TILE - atlas[FURN[it.type].sprite].height;
        bubble(PAD + it.x * TILE + 8, top + 4 + (Math.floor(time * 2) % 2), 'box');
      }
    }
    if (SHOP_TYPES[s.type].pc) drawPcOverlays(s, w, time);
    if (SHOP_TYPES[s.type].bath) bath.overlays(s, w, time);
    else for (const c of [...w.customers].sort((a, b) => a.y - b.y)) {
      const cx = PAD + c.x * TILE + 8, headTop = WALL_H + (c.y + 1) * TILE - 5 - 17 + shortOf(c) - bubbleLift(c);
      if (SHOP_TYPES[s.type].stay) cafe.marks(c, cx, headTop, time); // 머무는 가게: 채운 하트와, 하고 있는 일의 표시
      // 끝내 못 받고 나가는 손님: 머리 옆에 시무룩한 표시가 따라간다.
      if ((c.state === 'out' && c.sad) || c.sulk > 0) spr('sad', cx + 3, headTop + 1 + (Math.floor(time * 3) % 2));
      // 편의점: 빈 진열대 앞에서 채워지기를 기다리는 손님, 계산대 앞에서 계산을 기다리는 손님
      if (c.state === 'pick' && !heldOn(s.items.find(i => i.id === c.seat.id))) {
        const b = bubble(cx, headTop - 1, 'box', 0.4);
        g.fillStyle = '#f58a1f';
        g.fillRect(b.x + 2, b.y + 14, Math.max(1, Math.round(14 * (1 - c.t / EMPTY_WAIT))), 1);
      }
      if (c.state === 'pay') {
        const left = patienceLeft(c);
        const b = bubble(cx + (left < 0.25 && Math.floor(time * 10) % 2 ? 1 : 0), headTop + bubbleLift(c) - 1, 'pay');
        patienceLine(b, left);
      }
      if (c.state === 'wait') {
        const have = s.stock[c.order] > 0;
        const left = patienceLeft(c);
        const shake = left < 0.25 && Math.floor(time * 10) % 2 ? 1 : 0;
        const b = bubble(cx + shake, headTop - 1, recipeOf(c.order).icon, have ? 1 : 0.4);
        patienceLine(b, left);
        if (c.kind === 'togo') num('x2', b.x + 11, b.y + 11, '#ffd34d'); // 포장 손님은 두 그릇을 시킨다
      }
      // 부탁: 물, 단무지, 계산, 카페의 커피와 친구. 누르면 들어준다. 라테를 붓는 동안에는 커진 잔이 대신 보인다.
      if (c.state === 'ask' && w.pour?.id !== c.id) {
        const b = bubble(cx, headTop - 1 - Math.floor(time * 2) % 2, c.icon);
        patienceLine(b, 1 - c.t / ASK_TIME);
        if (teaching(c)) spr('i_press', b.x + (cx > canvas.width - 24 ? -13 : 17), b.y + 1 + Math.floor(time * 2.5) % 2);
      }
      // 어묵 손님이 먹은 꼬치가 발치에 모인다.
      if (c.sticks > 0 && (c.state === 'nibble' || c.state === 'ask')) spr(`stickcup_${c.sticks}`, cx + (c.dir > 0 ? -14 : 7), WALL_H + (c.y + 1) * TILE - 8);
      if (!G.visit && c.returning && c.state !== 'fit' && w.pcHeld?.id !== c.id && !teaching(c)) { // 별은 "꾹" 표시와 같은 자리다
        guestStar(cx, headTop, ['wait', 'pay', 'ask'].includes(c.state) || (c.state === 'pc_wait' && !c.path.length), c.specialRequest && !c.specialDone, time);
      }
    }
    // 첫 안내가 만드는 기구를 누르라고 하는 동안: 어느 것인지 화살표로 가리킨다.
    const maker = !G.edit && !G.visit && lessonMaker();
    if (maker) spr('here', PAD + maker.x * TILE + 2, WALL_H + (maker.y + 1) * TILE - 36 - Math.abs(Math.round(Math.sin(time * 5) * 3)));
    cafe.overlays(w, time);
    drawFloats(w);
    cafe.front(w, time);
  }
  // 떠오르는 하트와 코인, 날아가는 물건
  function drawFloats(w) {
    for (const f of w.floats) {
      if (f.t < 0) continue; // 조금 뒤에 뜬다
      if (f.kind === 'fly') { drawFly(f); continue; }
      if (bath.float(f) || cafe.float(f, w.time)) continue;
      if (f.kind === 'flash') { // 앨범에 넣을 사진을 찍은 순간
        if (f.t < 0.25) dot(0, 0, canvas.width, canvas.height, '#fff7ea', 0.8 - f.t * 3.2);
        continue;
      }
      const px = PAD + f.x * TILE + 8, py = WALL_H + f.y * TILE - 6 - f.t * 12;
      g.globalAlpha = f.t > 0.9 ? Math.max(0, (1.2 - f.t) / 0.3) : 1;
      if (f.kind === 'heart') spr('heart', px - 4, py);
      else if (f.kind === 'coin') {
        const text = '+' + f.n, tw = numWidth(text);
        spr('coin', px - (tw + 10) / 2, py);
        num(text, Math.round(px - (tw + 10) / 2 + 10), Math.round(py + 2), '#ffd34d');
      } else if (f.kind === 'spark') {
        // 반짝임: 새 옷을 입고 나올 때
        g.fillStyle = '#ffd34d';
        for (const [dx, dy] of [[-7, 0], [6, -3], [0, -8]]) {
          g.fillRect(Math.round(px) + dx - 1, Math.round(py) + dy, 3, 1);
          g.fillRect(Math.round(px) + dx, Math.round(py) + dy - 1, 1, 3);
        }
      } else if (f.kind === 'count') {
        // 먹은 꼬치를 하나씩 센다
        spr(f.icon, px - 3, py - 4);
        num(f.n, Math.round(px - 1), Math.round(py - 11), '#ffd34d');
      } else {
        const text = 'x' + f.n;
        g.drawImage(atlas[f.icon], Math.round(px - 12), Math.round(py - 6));
        num(text, Math.round(px + 5), Math.round(py + 2));
      }
      g.globalAlpha = 1;
    }
  }

  // 네모 둘레에 테두리를 그린다.
  function frameMark(x, y, w, h, color = '#f58a1f') {
    g.fillStyle = '#fff7ea';
    g.fillRect(x - 1, y - 1, w + 2, 2); g.fillRect(x - 1, y + h - 1, w + 2, 2);
    g.fillRect(x - 1, y - 1, 2, h + 2); g.fillRect(x + w - 1, y - 1, 2, h + 2);
    g.fillStyle = color;
    g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1);
    g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
  }
  // 벽 자리의 네모
  const slotRect = (s, slot) => (slot.kind === 'window' ? [WINDOW_X + wallShift(s), WINDOW_Y, 28, 20] : [Math.round(slotCenter(s, slot.x)) - 9, 5, 18, 22]);
  // 가구가 놓일(놓인) 자리를 테두리로 알려 준다(고른 가구, 사려는 가구, 끌고 있는 가구).
  function placeMark(s, type, x, y, color) {
    const slot = y === WALL_ROW && wallSlots(s).find(slot => slot.x === x);
    if (slot) frameMark(...slotRect(s, slot), color);
    else if (y !== WALL_ROW) frameMark(PAD + x * TILE, WALL_H + y * TILE, TILE * widthOf(type), TILE, color);
  }

  function drawEdit(s, e, time) {
    const roomW = s.cols * TILE, roomH = s.rows * TILE;
    g.fillStyle = 'rgba(59,43,43,0.28)';
    for (let x = 0; x <= s.cols; x++) g.fillRect(PAD + x * TILE - (x === s.cols ? 1 : 0), WALL_H, 1, roomH);
    for (let y = 0; y <= s.rows; y++) g.fillRect(PAD, WALL_H + y * TILE - (y === s.rows ? 1 : 0), roomW, 1);
    // 편의점: 손님이 계산하려고 줄 서는 칸을 파랗게 알려 준다(여기를 막으면 손님이 못 온다).
    g.fillStyle = 'rgba(91,155,216,0.38)';
    for (const c of queueLine()) g.fillRect(PAD + c.x * TILE + 2, WALL_H + c.y * TILE + 2, TILE - 4, TILE - 4);
    const blink = Math.floor(time * 3) % 2 === 0;
    // 벽 장식을 고르면 걸 수 있는 자리를 모두 알려 준다.
    const hanging = e.place && FURN[e.place].wall;
    if (hanging) for (const slot of wallSlots(s)) if (slot.kind === hanging) frameMark(...slotRect(s, slot), blink ? '#f58a1f' : '#ffb35c');
    // 고른 가구는 깜빡이고, 지금 손가락이 누른 가구는 바로 테두리가 켜진다.
    for (const it of s.items) if (!e.drag && (it.id === e.hot || (it.id === e.sel && blink))) placeMark(s, it.type, it.x, it.y);
    // 끌고 있는 가구: 놓을 수 있으면 주황, 없으면 빨강 테두리
    if (e.drag) {
      const it = s.items.find(i => i.id === e.drag.id);
      placeMark(s, it.type, e.drag.x, e.drag.y, e.drag.ok ? '#f58a1f' : '#e2432c');
      if (e.drag.y !== WALL_ROW) {
        g.globalAlpha = 0.8;
        sprOnTile(furnOf(it.type).sprite, e.drag.x, e.drag.y, -2, widthOf(it.type));
        g.globalAlpha = 1;
      }
    }
    // 구매 확정을 기다리는 것: 가구는 놓일 자리에 흐리게, 바닥은 칠할 칸을 깜빡여서 보여 준다.
    const p = e.pending;
    if (p?.kind === 'furn') {
      placeMark(s, p.type, p.x, p.y);
      if (p.y !== WALL_ROW) {
        g.globalAlpha = blink ? 0.9 : 0.6;
        sprOnTile(furnOf(p.type).sprite, p.x, p.y, 0, widthOf(p.type));
        g.globalAlpha = 1;
      }
    } else if (p?.kind === 'floor' && blink) {
      g.fillStyle = 'rgba(255,255,255,0.35)';
      for (const i of p.tiles) g.fillRect(PAD + (i % s.cols) * TILE, WALL_H + Math.floor(i / s.cols) * TILE, TILE, TILE);
    } else if (p?.kind === 'expand' && blink) {
      // 넓어질 쪽 가장자리를 주황 띠로 알려 준다.
      g.fillStyle = '#f58a1f';
      if (p.dir === 'up') g.fillRect(PAD, WALL_H, roomW, 3);
      else if (p.dir === 'down') g.fillRect(PAD, WALL_H + roomH - 3, roomW, 3);
      else if (p.dir === 'left') g.fillRect(PAD, WALL_H, 3, roomH);
      else g.fillRect(PAD + roomW - 3, WALL_H, 3, roomH);
    }
  }

  function draw() {
    const s = G.state, w = G.world, time = w.time;
    if (canvas.width !== viewW(s.cols) || canvas.height !== viewH(s.rows)) {
      canvas.width = viewW(s.cols); canvas.height = viewH(s.rows);
    }
    g.imageSmoothingEnabled = false;
    const nowMs = Date.now();
    if (nowMs - skyMs > 1000) { sky = skyAt(new Date(nowMs)); skyMs = nowMs; }
    drawRoom(s, time);

    const list = [], dragged = G.edit?.drag?.id;
    const flat = s.items.filter(it => it.y !== WALL_ROW && !FURN[it.type].block && it.id !== dragged);
    for (const it of flat) if (FURN[it.type].under) sprOnTile(FURN[it.type].sprite, it.x, it.y); // 러그가 가장 아래
    for (const it of flat) if (!FURN[it.type].under) sprOnTile(FURN[it.type].sprite, it.x, it.y);
    readThemes(s);
    drawThemeFloor(s, time);
    if (!G.edit && !G.visit && SHOP_TYPES[s.type].pc) drawPcGlow(w, time);
    bath.floor(w);
    cafe.floor(w, time);
    list.push(...cafe.parts(w, time));
    for (const it of s.items) if (FURN[it.type].block && it.id !== dragged) list.push({ key: it.y + 0.5, draw: () => drawItem(it, time) });
    // PC석 앞 칸에는 의자가 책상 밑으로 조금 들어가 놓인다. 모니터를 보고 앉은 손님은 등받이가 가린다.
    for (const seat of pcSeats()) {
      const facing = seat.ty < seat.y;
      if (seat.id !== dragged) list.push({ key: seat.y + (facing ? 0.65 : 0.45), draw: () => sprOnTile(`pcchair_${seat.kind}`, seat.x, seat.y, facing ? -CHAIR_TUCK : 0) });
    }
    if (SHOP_TYPES[s.type].bath) list.push(...bath.parts(w, time));
    else for (const c of w.customers) {
      if (w.pcHeld?.id === c.id || c.y < -1.02) continue; // 손에 들려 있는 손님은 맨 위에 그리고, 아직 문 밖인 손님(카페의 짝)은 그리지 않는다
      const seated = settled(c) && c.seat && !c.seat.stand;
      list.push({ key: c.y + (seated ? 0.6 : 0.55), draw: () => drawCustomer(c, time) });
      if (seated && c.state !== 'wait' && c.state !== 'with') list.push({ key: c.seat.ty + 0.58, draw: () => drawDish(c, time) });
      if (seated && moodOf(c) === 'fire') list.push({ key: Math.max(c.y, c.seat.ty) + (c.up ? 0.59 : 0.75), draw: () => drawFire(c, time) });
    }
    for (const p of w.pets) list.push({ key: petSpot(p).y + 0.56, draw: () => drawPet(p, time) });
    if (w.play?.toy) list.push({ key: w.play.toy.y + 0.58, draw: () => drawToy(w.play, time) });
    list.sort((a, b) => a.key - b.key);
    for (const d of list) d.draw();

    if (SHOP_TYPES[s.type].bath) bath.air(s, time);
    if (G.edit) {
      drawThemeAir(s, time);
      drawFloats(w); // 꾸미는 동안에는 말풍선과 막대가 가구를 가리지 않게 번 코인만 보여 준다
      drawEdit(s, G.edit, time);
    } else {
      // 밝기 설정은 구경 중에도 내 가게의 것을 따른다.
      if ((G.home || s).dim !== false) drawLight(s);
      drawThemeAir(s, time);
      drawOverlays(s, w, time);
      if (w.pcHeld) drawHeld(w, time);
    }
  }

  // 화면 좌표의 가구를 찾는다. 키 큰 가구는 윗부분 8px까지 눌리고, 러그는 위에 놓인 것이 없을 때만 잡힌다.
  // slack: 딱 맞는 가구가 없을 때 둘레 이만큼(px)까지 가장 가까운 것을 찾는다(꾸미기에서 손가락이 조금 빗나가도 잡히게).
  function pickItem(px, py, slack = 0) {
    if (py < WALL_H - 5) {
      const slot = slotAt(px);
      const hung = slot && G.state.items.find(it => it.y === WALL_ROW && it.x === slot.x);
      if (hung) return hung;
    }
    let best = null;
    for (const it of G.state.items) {
      if (it.y === WALL_ROW) continue;
      const x = PAD + it.x * TILE, y = WALL_H + it.y * TILE, under = !!FURN[it.type].under;
      const top = y - (atlas[furnOf(it.type).sprite].height > TILE ? 8 : 0);
      const off = Math.hypot(Math.max(x - px, 0, px - (x + TILE * widthOf(it.type)) + 0.01), Math.max(top - py, 0, py - (y + TILE) + 0.01));
      if (off > slack) continue;
      if (!best || (off - best.off || under - best.under || best.it.y - it.y) < 0) best = { it, under, off };
    }
    return best?.it || null;
  }
  // 화면 가로 좌표에 있는 벽 자리. 없으면 null.
  function slotAt(px) {
    const s = G.state;
    return wallSlots(s).find(slot => { const [x, , w] = slotRect(s, slot); return px >= x - 1 && px < x + w + 1; }) || null;
  }
  // 벽에 거는 것(kind)을 걸 수 있는 자리 가운데 화면 가로 좌표에서 가장 가까운 것
  const slotNear = (px, kind) => wallSlots().filter(k => k.kind === kind)
    .reduce((a, b) => (!a || Math.abs(slotMid(b) - px) < Math.abs(slotMid(a) - px) ? b : a), null);
  const slotMid = slot => { const [x, , w] = slotRect(G.state, slot); return x + w / 2; };

  const floorURL = id => floors[id].toDataURL();
  const wallURL = id => makeCanvas(16, 16, c => c.drawImage(walls[id], 0, 0)).toDataURL();

  // 화면 밖(버튼, 옷장)에 쓸 동물 그림. worn을 주면 그 옷차림으로, headOnly면 얼굴 쪽만 잘라서. frame: 몸짓(sprites.js의 pet_<종>_<몸짓>)
  // 종마다 다리 길이가 달라도 같은 크기로 보이게, 가장 큰 종에 맞춘 그림 판의 바닥에 세운다.
  const PET_H = 16 + HAT_ROOM, cards = new Map();
  const cardOf = (key, w, h, paint) => { if (!cards.has(key)) cards.set(key, makeCanvas(w, h, paint).toDataURL()); return cards.get(key); };
  function petURL(species, worn = {}, headOnly = false, frame = 'a') {
    const key = [species, worn.hat, worn.face, worn.neck, worn.body, worn.back, headOnly, frame].join('|');
    return headOnly ? cardOf(key, 11, 14, c => petAt(c, -5, HAT_ROOM, species, frame, worn))
      : cardOf(key, 16, PET_H, c => petAt(c, 0, PET_H - atlas[`pet_${species}_${frame}`].height, species, frame, worn));
  }
  // 손님 도감에 쓸 얼굴: 머리와 윗몸까지. 키가 작은 꼬마는 판의 아래에 맞춘다
  const faceURL = look => { const n = bustOf(look); return cardOf(`face|${look}`, 16, 15, c => c.drawImage(atlas[`cust${look}_b`], 0, 0, 16, n, 0, 15 - n, 16, n)); };

  // 장면 앨범에 넣을 사진: 지금 화면에서 그 칸을 가운데 두고 작게 잘라 낸다. wide면 가로와 세로를 두 배로 넓게 담는다.
  function snap({ x, y, wide }) {
    const w = SHOT_W * (wide ? 2 : 1), h = SHOT_H * (wide ? 2 : 1), at = (mid, size, max) => Math.round(Math.max(0, Math.min(max - size, mid - size / 2)));
    const left = at(PAD + x * TILE + 8, w, canvas.width), top = at(WALL_H + y * TILE, h, canvas.height);
    return makeCanvas(w, h, c => c.drawImage(canvas, -left, -top)).toDataURL();
  }

  return { draw, snap, pickItem, slotNear, slotMid, callAt, cupSpot: cafe.cupSpot, floorURL, wallURL, petURL, faceURL, sky: () => sky };
}
