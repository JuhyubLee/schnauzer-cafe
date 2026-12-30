// 카페(cafe.js)의 그림: 손님이 머물면서 하는 일, 테이블에 놓이는 것, 쓰다듬는 손과 무릎 위의 친구, 꾹 눌러 그리는 라테, 생일 축하, 카페 가구의 움직임.
// 손님의 몸은 render.js의 drawCustomer가 그린다. 여기서는 몸짓(pose)을 정해 주고, 그 위에 겹치는 것(over)과 테이블 위의 것(table)을 그린다.
import { G, recipeOf, petById, itemById, allRecipes, priceOf } from './game.js';
import { FURN, LATTE } from './data.js';
import { ARM_ROWS, ARM_W, BOARD_FACE, CHALK, CASE_SLOTS } from './sprites-cafe.js';
import { latteSprite, napFrame, PET_IDS } from './sprites.js';
import { skinOf } from './sprites-people.js';
import { stationOf } from './care.js';
import { BLOW_AT } from './cafe.js';
import { TILE, PAD, WALL_H } from './render.js';

const left = x => PAD + x * TILE, bottom = y => WALL_H + (y + 1) * TILE;
const INK = '#3b2b2b', FOAM = '#fff1d6';
const CUP_W = 26, CUP_H = 22, FINGER = 14; // 커진 라테 잔의 크기, 손가락에 안 가리게 띄우는 거리(px)
const FACE_TIME = 3; // 직원 소개판이 얼굴을 바꾸는 간격(초)
const CONFETTI = ['#e2432c', '#ffd34d', '#66ad5c', '#8cc4ee', '#f7a8a0', '#f58a1f'];
const LOLS = 3.4; // 마주 앉은 둘이 웃는 간격(초)

export function createCafePainter({ g, canvas, atlas, spr, steam, miniOf, petAt, dishAt }) {
  const beat = (time, hz) => Math.floor(time * hz) % 2;
  const inCafe = () => G.state.type === 'cafe';
  const chairOf = c => FURN[itemById(c.seat.id)?.type]?.sits;
  const SITTING = ['wait', 'eat', 'rest', 'ask', 'with']; // 진열장 앞(c.stop)에서 부탁하는 손님은 서 있다
  const doing = c => (c.state === 'rest' ? c.act.kind : null);
  const asleep = c => doing(c) === 'sleep' || (c.state === 'ask' && c.request === 'blanket');
  // 둘 가운데 지금 웃는 쪽: 0 데려온 손님, 1 짝, -1 아무도 안 웃음
  const laughing = (c, time) => { const k = (time + (c.host || c).id) % (LOLS * 2); return k < 1.4 ? 0 : k > LOLS && k < LOLS + 1.4 ? 1 : -1; };
  const chatting = c => (doing(c.host || c) === 'chat' || c.state === 'with') && (c.host || c).split == null;
  // 모두가 박수 치는 동안(생일). 친구를 쓰다듬거나 자는 손님과 생일인 손님은 빼고
  const clapping = (c, time) => { const { party } = G.world; return !!party && time >= party.from && SITTING.includes(c.state) && !c.stop && !['pat', 'party'].includes(doing(c)) && !asleep(c); };
  // 커피를 마시는 정도: 0 테이블에 있음, 1 입에 댐
  const sipping = (c, time) => { const k = clapping(c, time) ? 0 : (time * 0.42 + c.id * 0.31) % 1; return k < 0.5 ? 0 : k < 0.6 ? (k - 0.5) * 10 : k < 0.86 ? 1 : (1 - k) / 0.14; };

  // 손님의 몸짓. front: 테이블을 보지 않고 앞을 본다, face·arms: sprites.js의 FACES와 ARMS, dx·dy: 몸이 움직인 만큼(px)
  function pose(c, time) {
    if (!inCafe()) return {};
    const arm = SITTING.includes(c.state) && !c.stop && chairOf(c) === 'arm', kind = doing(c), base = { front: arm };
    if (clapping(c, time)) return { front: !c.up || arm, face: 'smile', arms: beat(time + c.id * 0.13, 7) ? 'clap' : 'clap2', dy: -beat(time + c.id * 0.2, 3.5) };
    if (asleep(c)) return { front: true, face: 'nap', dy: beat(time, 0.7) };
    if (c.stop && c.state !== 'in') return c.tasted ? { front: true, face: beat(time, 5) ? 'eat' : 'smile', dy: -beat(time, 5) } : { dy: -(beat(time, 2.5) && time % 1.6 < 0.8) };
    if (c.state === 'with') {
      const lead = c.host;
      if (lead.split != null) return { face: beat(time + 0.4, 1.6) ? 'eat' : beat(time, 0.8) ? 'smile' : null };
      if (lead.state === 'eat') return { front: !c.up, face: 'smile', arms: 'hold' }; // 먹기 전에 사진부터 찍는다
      return { face: laughing(c, time) === 1 ? 'smile' : null, dy: laughing(c, time) === 1 ? -beat(time, 7) : 0 };
    }
    switch (kind) {
      case 'pat': {
        const { on, side } = c.act;
        return { front: true, face: on ? 'smile' : null, arms: !on ? null : !side ? 'lap' : `${beat(time, 3) ? 'pat' : 'pat2'}${side < 0 ? '~' : ''}` };
      }
      case 'book': return { front: true, face: 'down', arms: 'hold' };
      case 'type': return { ...base, face: 'down', dy: c.power == null && c.act.t < 0.6 ? 0 : beat(time + c.id, 6) && time % 2 < 1.4 ? 1 : 0 };
      case 'sip': return { ...base, face: sipping(c, time) > 0.8 ? 'blink' : null };
      case 'listen': return { ...base, face: 'smile', dx: Math.round(Math.sin(time * 3.2 + c.id)) };
      case 'chat': return { ...base, face: laughing(c, time) === 0 ? 'smile' : null, dy: laughing(c, time) === 0 ? -beat(time, 7) : 0 };
      case 'look': return { front: arm || time % 3 < 1.5 };
      case 'party': return { front: true, face: Math.abs(c.act.t - BLOW_AT) < 0.35 ? 'blow' : 'smile', dy: c.act.t > BLOW_AT + 0.4 ? -beat(time, 6) : 0 };
      default: return base;
    }
  }

  // 몸 위에 겹치는 것: 고깔, 책, 담요, 전화기, 들어 올린 잔. (x, top)은 몸 그림의 왼쪽 위, view는 보는 쪽('' 앞, side_, back_)
  function over(c, time, x, top, view, h) {
    if (!inCafe()) return;
    const hand = top + h - 6, kind = doing(c), side = c.dir > 0 ? 1 : -1;
    if (c.kind === 'bday' && !c.host) spr('cf_hat', x + 5 + (view === 'side_' ? -side : 0), top - 6);
    if (view === 'back_') return;
    if (kind === 'book') spr(time % 4 < 0.35 ? 'cf_book_b' : 'cf_book', x + 2, hand - 3 - (time % 4 < 0.35 ? 1 : 0));
    if (c.state === 'ask' && c.request === 'blanket') spr('cf_book', x + 2, hand); // 졸아서 책이 내려갔다
    if (kind === 'sleep') spr('cf_lap', x + 1, hand - 2);
    if (c.state === 'with' && c.host.state === 'eat' && c.host.split == null && !clapping(c, time)) spr('cf_phone', x + 5, hand - 4);
    if (kind === 'sip') {
      const up = sipping(c, time), beside = view === 'side_';
      if (up > 0.05) { const at = mugAt(c), to = { x: x + (beside ? (side > 0 ? 9 : -3) : 3), y: top + (beside ? 6 : 8) }; spr(side > 0 ? 'cf_mug~' : 'cf_mug', at.x + (to.x - at.x) * up, at.y + (to.y - at.y) * up); }
    }
  }
  const mugAt = c => { const at = dishAt(c.seat); return { x: at.x, y: at.y + 2 }; };

  // 안락의자의 팔걸이는 손님 앞에 다시 그린다.
  function drawArms(it) {
    const s = atlas.armchair, x = left(it.x), top = bottom(it.y) - s.height, [from, to] = ARM_ROWS;
    for (const dx of [0, TILE - ARM_W]) g.drawImage(s, dx, from, ARM_W, to - from, x + dx, top + from, ARM_W, to - from);
  }
  // 무릎에 올라온 친구: 몸을 말고 앉아 있고, 손님이 등을 쓰다듬는다.
  function drawLap(c, p, time) {
    const { species, wear } = petById(p.id), frame = napFrame(atlas, species), x = left(c.x), y = bottom(c.y) - atlas[`pet_${species}_${frame}`].height;
    petAt(g, x, y, species, frame, { ...wear, hat: undefined }, c.dir < 0);
    const hx = x + (c.dir < 0 ? 8 : 4) + beat(time, 2.4) * 2, hy = y + 2;
    g.fillStyle = INK; g.fillRect(hx - 1, hy - 1, 5, 4);
    g.fillStyle = skinOf(c.look); g.fillRect(hx, hy, 3, 2);
  }

  // 배터리: 노트북 위에 떠 있다. ratio: 남은 양, 충전하는 동안에는 초록으로 차오른다.
  function battery(x, y, ratio, charging, time) {
    if (ratio < 0.3 && !charging && beat(time, 3)) return;
    g.fillStyle = INK; g.fillRect(x, y, 10, 6); g.fillRect(x + 10, y + 2, 1, 2);
    g.fillStyle = '#fff7ea'; g.fillRect(x + 1, y + 1, 8, 4);
    g.fillStyle = charging ? '#66ad5c' : ratio < 0.3 ? '#e2432c' : '#ffd34d'; g.fillRect(x + 1, y + 1, Math.max(2, Math.round(8 * ratio)), 4);
  }
  // 노트북은 앉은 쪽에서 보이는 대로: 옆에 앉으면 옆모습, 마주 보면 뚜껑, 등 뒤에서는 화면이 보인다.
  function laptop(c, time) {
    const { x, y, tx, ty } = c.seat, dx = tx - x, top = WALL_H + ty * TILE, charging = c.power != null && time >= c.power;
    if (dx) spr(dx > 0 ? 'cf_laptop_side' : 'cf_laptop_side~', left(tx) + (dx > 0 ? 0 : 3), top - 1); else spr(ty > y ? 'cf_laptop' : 'cf_laptop_back', left(tx) + 2, top - (ty > y ? 1 : 3));
    const ratio = charging ? Math.min(1, 0.2 + (time - c.power) / 5) : c.state === 'ask' || c.power != null ? 0.15 : Math.max(0.2, 0.9 - c.act.t * 0.09);
    if (dx) battery(left(tx) + (dx > 0 ? -1 : 6), top - 11, ratio, charging, time); else battery(left(tx) + 14, top - 1, ratio, charging, time);
  }
  // 반으로 자른 것: 테이블의 양쪽에 반쪽씩. 막 잘랐을 때는 붙어 있다가 벌어진다.
  function halves(c, time) {
    const mini = miniOf(atlas[recipeOf(c.order).icon]), x = left(c.seat.tx) + 8, y = WALL_H + c.seat.ty * TILE - 2, gap = Math.min(2, Math.round((time - c.split) * 8));
    for (const [from, at] of [[0, x - 6 - gap], [5, x + 1 + gap]]) {
      g.drawImage(mini, from, 0, 5, 10, at, y, 5, 10);
      g.fillStyle = INK; g.fillRect(from ? at - 1 : at + 5, y + 1, 1, 8);
    }
  }
  // 테이블 위: 시킨 것 말고 손님이 쓰는 것. 여기서 그렸으면 true(접시는 render.js가 그린다)
  function table(c, time) {
    if (!inCafe()) return false;
    const { seat } = c, kind = doing(c), top = WALL_H + seat.ty * TILE;
    if (c.split != null) { halves(c, time); return true; }
    if (kind === 'type' || (c.state === 'ask' && c.request === 'plug')) { laptop(c, time); return true; }
    if (kind === 'party') {
      const { t } = c.act, lit = t < BLOW_AT, x = left(seat.tx), y = top - 6;
      spr(!lit ? 'cf_cake_out' : beat(time, 6) ? 'cf_cake' : 'cf_cake_b', x, y);
      if (!lit && t < BLOW_AT + 1.4) for (let i = 0; i < 4; i++) { g.globalAlpha = Math.max(0, 0.8 - (t - BLOW_AT) * 0.6); g.fillStyle = '#cfd2d9'; g.fillRect(x + 3 + i * 3, Math.round(y - (t - BLOW_AT) * 6 + (i % 2)), 1, 2); g.globalAlpha = 1; }
      return true;
    }
    if (c.mug) {
      const at = mugAt(c), up = kind === 'sip' ? sipping(c, time) : 0;
      if (up <= 0.05 || c.up) { spr(c.dir > 0 ? 'cf_mug~' : 'cf_mug', at.x, at.y); if (kind === 'sip') steam(at.x + 3, at.y, 2, time + c.id); }
      return true;
    }
    return false;
  }
  // 손님과 테이블 말고 앞뒤 순서에 맞춰 그릴 것들 [{ key, draw }]
  function parts(w, time) {
    if (!inCafe()) return [];
    const list = [];
    for (const c of w.customers) {
      if (!SITTING.includes(c.state)) continue;
      const it = itemById(c.seat.id), pal = doing(c) === 'pat' && c.act.on && w.pets.find(p => p.host === c.id && p.sat && p.on);
      if (FURN[it?.type]?.sits === 'arm') list.push({ key: c.y + 0.68, draw: () => drawArms(it) });
      if (pal) list.push({ key: c.y + 0.71, draw: () => drawLap(c, pal, time) });
    }
    return list;
  }

  // ───── 가구 ─────

  // 만들어 둔 디저트(값이 비싼 것부터 여섯 가지)
  const sweets = () => allRecipes().filter(r => !r.drink && G.state.stock[r.id] > 0).sort((a, b) => priceOf(b) - priceOf(a)).slice(0, CASE_SLOTS.length);
  const topOf = it => bottom(it.y) - atlas[FURN[it.type].sprite].height;
  // 여기서 그렸으면 true. 카페가 아닌 가게에서는 진열장과 칠판이 보통 그림이다.
  function item(it, time) {
    const { sprite } = FURN[it.type], x = left(it.x), y = topOf(it);
    if (sprite === 'petboard') {
      spr('petboard_empty', x, y);
      const pets = G.world.pets.length ? G.world.pets.map(p => petById(p.id).species) : [PET_IDS[0]], n = Math.floor(time / FACE_TIME), k = Math.min(1, (time % FACE_TIME) / 0.25), f = BOARD_FACE;
      g.save();
      g.beginPath(); g.rect(x + f.x, y + f.y, f.w, f.h); g.clip();
      spr(`face_${pets[n % pets.length]}`, x + f.x - 2, y + f.y + Math.round((pets.length > 1 ? 1 - k : 0) * f.h) - 1);
      g.restore();
      return true;
    }
    if (!inCafe()) return false;
    if (sprite === 'longcase') {
      spr('longcase_empty', x, y);
      sweets().forEach((r, i) => g.drawImage(miniOf(atlas[r.icon]), 1, 1, 8, 8, x + CASE_SLOTS[i][0], y + CASE_SLOTS[i][1], 8, 8));
      return true;
    }
    if (sprite === 'menuboard') {
      const own = G.state.custom.at(-1);
      if (!own) return false;
      const top = bottom(it.y) - atlas.menuboard_own.height;
      spr('menuboard_own', x, top);
      g.drawImage(miniOf(atlas[recipeOf(own.id).icon]), 1, 1, CHALK.w, CHALK.h, x + CHALK.x, top + CHALK.y, CHALK.w, CHALK.h);
      return true;
    }
    return false;
  }

  // 바닥에 깔리는 것: 콘센트 조명에서 노트북까지 이어진 줄
  function floor(w, time) {
    const outlet = inCafe() && stationOf('outlet');
    if (!outlet) return;
    g.fillStyle = INK;
    for (const c of w.customers) {
      if (doing(c) !== 'type' || c.power == null || time < c.power) continue;
      const x0 = left(outlet.x) + 11, x1 = left(c.seat.tx) + 8, y0 = bottom(outlet.y) - 2, y1 = bottom(c.seat.ty) - 2;
      g.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0) + 1, 1);
      g.fillRect(x1, Math.min(y0, y1), 1, Math.abs(y1 - y0) + 1);
    }
  }

  // ───── 위에 뜨는 것 ─────

  // 떠오르는 음표. k: 0에서 1까지 떠오른 정도
  const note = (i, x, y, k) => { g.globalAlpha = Math.min(1, (1 - k) * 2.5); spr(i % 2 ? 'cf_notes' : 'cf_note', x, y); g.globalAlpha = 1; };
  const spark = (x, y, time, id = 0) => { if ((time * 1.4 + id) % 1 < 0.5) { g.fillStyle = '#ffd34d'; g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); } };
  // 채운 하트 수: 발밑의 아주 작은 하트 줄(하트 하나가 3×3칸이다). render.js의 하트 줄보다 좁아서 네 개여도 옆자리를 덮지 않는다.
  function pips(cx, y, n, total) {
    const w = total * 4 + 1, x = Math.round(cx - w / 2);
    g.fillStyle = INK; g.fillRect(x + 1, y, w - 2, 5); g.fillRect(x, y + 1, w, 3);
    for (let i = 0; i < total; i++) {
      const at = x + 1 + i * 4;
      g.fillStyle = i < n ? '#ff6b57' : '#8d6f63';
      g.fillRect(at, y + 1, 1, 1); g.fillRect(at + 2, y + 1, 1, 1); g.fillRect(at, y + 2, 3, 1); g.fillRect(at + 1, y + 3, 1, 1);
    }
  }
  // 손님마다의 표시. (cx, headTop)은 머리의 가운데 위
  function marks(c, cx, headTop, time) {
    const kind = doing(c);
    if (!c.host && !c.stop && SITTING.includes(c.state)) pips(cx, bottom(c.y) - (c.seat.ty > c.seat.y ? 6 : 2), c.hearts, c.rounds); // 테이블이 아래에 있으면 그 위의 것을 가리지 않게 올린다
    if (asleep(c)) { const k = (time * 0.6 + c.id * 0.3) % 1; g.globalAlpha = 1 - k; spr('zzz', cx + 3 + k * 3, headTop + 1 - k * 8); g.globalAlpha = 1; }
    if (kind === 'listen') { const n = time * 0.6 + c.id * 0.37, k = n % 1; note(Math.floor(n), cx + 4, headTop - 1 - k * 8, k); }
    if (c.pal && chatting(c) && laughing(c, time) >= 0 && c.state !== 'out') spr('rx_lol', left((c.seat.x + c.pal.seat.x) / 2) + 2, WALL_H + c.seat.ty * TILE - 13 - beat(time, 6));
    if (c.state === 'peek') for (const [i, dx] of [-9, 9].entries()) spark(cx + dx, headTop + 7 + i * 3, time, i * 0.4);
  }
  // 라테 아트를 몇 번 그려 볼 때까지 커피 말풍선 옆에 "꾹"을 붙인다.
  const teaching = c => inCafe() && c.request === 'coffee' && !G.visit && (G.state.stats.arts || 0) < 3;
  // 신청곡을 연주하는 악기에서 음표가 피어오른다.
  function playing(w, time) {
    const it = w.song && itemById(w.song.id);
    if (it) for (let i = 0; i < 3; i++) { const k = (time * 0.4 + i / 3) % 1; note(i, left(it.x) + 8 * (FURN[it.type].w || 1) - 4 + (i - 1) * 6 + Math.sin(time * 2 + i * 2) * 2, topOf(it) - 5 - k * 18, k); }
  }
  // 커피 로스터에서 구수한 김이 흘러 퍼진다.
  function aroma(time) {
    const it = stationOf('aroma');
    if (it) for (let i = 0; i < 4; i++) {
      const k = (time * 0.16 + i / 4) % 1;
      g.globalAlpha = 0.55 * Math.min(1, (1 - k) * 2); g.fillStyle = '#e9c48e';
      for (let j = 0; j < 7; j++) g.fillRect(Math.round(left(it.x) + 9 + k * 16 + j * 2), Math.round(topOf(it) - 2 - k * 20 + Math.sin(time * 2 + j * 0.9 + i * 2) * 2), 2, 1);
      g.globalAlpha = 1;
    }
  }
  function confetti(w, time) {
    const c = w.party && w.customers.find(o => doing(o) === 'party');
    if (!c || time < w.party.from) return;
    const t = time - w.party.from, x = left(c.seat.tx) + 8, y = WALL_H + c.seat.ty * TILE - 14;
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996, r = 8 + (i * 7) % 26, k = Math.min(1, t * 2.2), age = t - (i % 5) * 0.12;
      if (age < 0 || age > 2.8) continue;
      g.globalAlpha = Math.min(1, (2.8 - age) * 1.5); g.fillStyle = CONFETTI[i % CONFETTI.length];
      g.fillRect(Math.round(x + Math.cos(a) * r * k + Math.sin(age * 4 + i) * 2), Math.round(y + Math.sin(a) * r * 0.5 * k - 8 * k + age * age * 7), i % 3 ? 2 : 1, i % 2 ? 1 : 2);
    }
    g.globalAlpha = 1;
  }

  // ───── 라테 아트 ─────

  // 누른 곳(px)에서 커진 잔을 띄울 자리. 손가락 위에 띄우고, 위에 자리가 없으면 옆으로 비킨다. tile: 잔의 가운데가 있는 칸(앨범 사진이 쓴다)
  function cupSpot(p) {
    const roof = 12, y = Math.max(roof, p.y - FINGER - CUP_H), beside = p.y - (y + CUP_H) < FINGER - 5;
    const x = Math.max(1, Math.min(canvas.width - CUP_W - 1, beside ? (p.x > canvas.width / 2 ? p.x - FINGER - CUP_W : p.x + FINGER) : p.x - CUP_H / 2));
    return { x: Math.round(x), y: Math.round(y), tile: { x: (x + CUP_H / 2 - PAD - 8) / TILE, y: (y + CUP_H / 2 - WALL_H) / TILE } };
  }
  const stageDots = ({ x, y }, n) => { for (let i = 0; i < LATTE.length; i++) { g.fillStyle = INK; g.fillRect(x + 3 + i * 6, y + CUP_H + 1, 5, 5); g.fillStyle = i < n ? '#f58a1f' : '#fff7ea'; g.fillRect(x + 4 + i * 6, y + CUP_H + 2, 3, 3); } };
  // 누르고 있는 동안: 주전자에서 우유가 흐르고 그림이 위에서부터 그려진다.
  function pouring(w, time) {
    const { t, at } = w.pour, n = LATTE.filter(l => t >= l.at).length, from = LATTE[n - 1], to = LATTE[n]?.at ?? from.at, k = to > from.at ? (t - from.at) / (to - from.at) : 1;
    const step = Math.max(1, Math.min(4, Math.ceil(k * 5))), tilt = beat(time, 5);
    spr(latteSprite(atlas, from.art, w.pour.species, step), at.x, at.y);
    g.fillStyle = FOAM; g.fillRect(at.x + 10 + (n > 1 ? Math.round(Math.sin(time * 14)) : 0), at.y - 3, 2, 9 + step);
    spr('cf_pitcher', at.x + 9, at.y - 10 + tilt);
    stageDots(at, n);
  }
  // 떠오르는 것들(G.world.floats). 여기서 그렸으면 true.
  function float(f, time) {
    const { t } = f;
    if (f.kind === 'latte') { // 다 그린 잔을 잠깐 보여 준다
      const { x, y } = f.at, pop = t < 0.12 ? 2 : 0;
      g.globalAlpha = Math.min(1, (1.2 - t) * 4);
      spr(latteSprite(atlas, f.art, f.species), x, y - pop);
      stageDots(f.at, LATTE.findIndex(l => l.art === f.art) + 1);
      if (f.art === 'face') for (const [i, [dx, dy]] of [[-4, 2], [27, 3], [-3, 18], [25, 20]].entries()) spark(x + dx, y + dy, time, i * 0.3);
    } else if (f.kind === 'snap') { // 손님이 전화기로 사진을 찍는다
      if (t < 0.6) { spr('cf_phone', left(f.x) + 5, WALL_H + f.y * TILE - 12); if (t < 0.2) { g.globalAlpha = 0.9 - t * 4; g.fillStyle = '#fffef5'; g.fillRect(left(f.x) - 2, WALL_H + f.y * TILE - 16, 20, 14); } }
    } else return false;
    g.globalAlpha = 1;
    return true;
  }
  function overlays(w, time) {
    if (!inCafe()) return;
    playing(w, time);
    aroma(time);
    confetti(w, time);
  }
  // 붓는 잔은 말풍선과 코인보다 위에 그린다.
  const front = (w, time) => { if (w.pour) pouring(w, time); };

  // 밤에 촛불이 밝히는 자리 [가운데 x, y]
  const lit = () => (inCafe() ? G.world.customers.filter(c => doing(c) === 'party' && c.act.t < BLOW_AT).map(c => [left(c.seat.tx) + 8, WALL_H + c.seat.ty * TILE - 4]) : []);

  return { pose, over, table, parts, item, floor, marks, teaching, overlays, front, float, lit, cupSpot };
}
