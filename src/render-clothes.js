// 옷가게(clothes.js)의 그림: 산 옷을 모양 그대로 입은 손님, 거울에 비친 모습, 커튼이 열리는 탈의실, 옷이 걸린 옷걸이와 마네킹, 손님이 데려온 강아지, 패션쇼의 조명.
// 다른 가게의 손님은 render.js의 drawCustomer가 그린다. 옷가게 손님은 하는 일이 많이 달라서 여기서 따로 그린다.
import { G, recipeOf, allRecipes } from './game.js';
import { FURN } from './data.js';
import { atMirror, clapping, flashing, garmentOf } from './clothes.js';
import { MIRROR, MIRROR3 } from './sprites-clothes.js';
import { folds } from './sprites-wear.js';
import { dressedSprite, facedSprite, tintedIcon, rackSprite, mannequinSprite } from './sprites.js';
import { TILE, PAD, WALL_H, goingSide, blinking } from './render.js';

const left = x => PAD + x * TILE, bottom = y => WALL_H + (y + 1) * TILE;
const beat = (time, hz) => Math.floor(time * hz) % 2;
const TURN = ['back_b', 'side_b', 'b', 'side_b~'], TURN_TIME = 0.26; // 빙글 도는 차례와 한 자세의 시간(초). 두 바퀴 돌고 앞을 보며 두 팔을 든다
const OPPOSITE = { back_b: 'b', b: 'back_b', cheer: 'back_cheer' }; // 거울에는 반대쪽이 비친다(옆모습은 그대로)
const RACK_EVERY = 0.4; // 옷걸이에 걸린 옷을 다시 세는 간격(초)

// 말풍선을 머리 위에서 비켜 띄우는 거리(px): 거울을 보는 손님은 비친 모습이 보이게 옆에, 탈의실에서 얼굴만 내민 손님은 커튼 위에, 옷걸이 앞에 선 손님은 옷걸이 위에.
// 옷걸이 너머에 다른 손님이 서 있으면 그 얼굴을 덮지 않게 올리지 않는다.
export function bubbleShift(c) {
  if (c.state === 'ask' && c.outfit && c.room != null) return { dx: 0, dy: -13 };
  if (c.state === 'ask' && c.outfit && c.up) return { dx: (c.x < 1.6 ? 1 : -1) * (c.seat.dx ? 26 : 17), dy: 6 };
  if (!c.seat?.stand || c.seat.ty >= c.seat.y) return { dx: 0, dy: 0 };
  const behind = c.outfit && G.world.customers.some(o => o !== c && !o.path.length && Math.abs(o.x - c.x) < 1 && o.y < c.y && c.y - o.y < 2.5);
  return { dx: 0, dy: behind ? 0 : -8 };
}

export function createClothesPainter({ g, atlas, spr, sprOnTile, petAt, miniOf, shadow }) {
  const here = () => G.state.type === 'clothes';

  // ───── 손님 ─────

  // 지금 하고 있는 모습. pose: 자세(sprites-wear.js의 dressed), 끝에 ~가 붙으면 왼쪽을 본다. face·arms: 표정과 팔, dx·dy: 몸이 움직인 만큼(px), hold: 손에 든 것
  function stance(c, time) {
    const step = Math.floor(c.walk * 6) % 2 ? 'a' : 'b', blink = blinking(time, c.id + c.look) ? 'blink' : null, busy = c.state === 'act' ? c.act : null, k = busy ? c.t / c.len : 0;
    if (c.state === 'in' || c.state === 'go' || c.state === 'out') {
      const side = goingSide(c), pose = side ? `side_${step}${side < 0 ? '~' : ''}` : c.up ? `back_${step}` : step;
      return { pose, face: blink, hold: c.box ? 'box' : c.held || (c.unpaid && !c.outfit.it) ? 'cloth' : null };
    }
    const still = c.up ? 'back_b' : 'b';
    if (c.seat && !c.seat.stand) { // 소파에 앉은 짝
      if (clapping(c)) return { pose: 'sit', sit: true, face: 'smile', arms: beat(time + 0.1, 7) ? 'clap' : 'clap2', dy: -beat(time, 3.5) };
      if (busy === 'twirl') return { pose: 'sit', sit: true, face: 'smile', arms: beat(time, 6) ? 'clap' : 'clap2' };
      return { pose: 'sit', sit: true, face: blink, arms: c.state === 'wait' ? 'lap' : 'hold', phone: c.state === 'with' };
    }
    if (clapping(c)) return { pose: 'b', face: 'smile', arms: beat(time + c.id * 0.13, 7) ? 'clap' : 'clap2', dy: -beat(time + c.id * 0.2, 3.5) };
    switch (busy) {
      case 'browse': // 뒤적이다가(등을 보인다) 한 벌을 몸에 대 보고, 다시 뒤적인다
        if (k > 0.42 && k < 0.78) return { pose: 'b', face: k > 0.62 ? 'smile' : 'down', arms: 'hold', hold: 'chest' };
        return c.up ? { pose: 'back_b', dx: beat(time + c.id * 0.3, 2.2) ? 1 : 0 } : { pose: `side_b${c.dir < 0 ? '~' : ''}`, dy: beat(time, 2.2) ? 0 : -1 };
      case 'gaze': return { pose: c.up ? 'back_b' : `side_b${c.dir < 0 ? '~' : ''}`, face: blink, dy: k > 0.75 ? -beat(time, 6) : 0 };
      case 'hold': return { pose: 'b', face: blink, arms: 'hold', hold: 'chest', dy: beat(time, 1.6) ? 0 : -1 };
      case 'dress': return c.outfit.it ? { pose: 'b', face: 'smile', dy: -beat(time, 7) } : { pose: 'b', face: 'down', arms: 'hold', hold: 'chest' };
      case 'reveal': return { pose: 'b', face: 'smile' };
      case 'look': return { pose: still, face: c.up ? null : 'down', dx: Math.round(Math.sin(c.t * 3)) };
      case 'take': return { pose: still, face: blink };
      case 'twirl': {
        const turn = Math.floor(c.t / TURN_TIME);
        return turn < TURN.length * 2 ? { pose: TURN[turn % TURN.length], face: 'smile' } : { pose: 'cheer', face: 'smile', dy: -2 * beat(c.t, 7) };
      }
      case 'wrap': return k > 0.55 ? { pose: 'b', face: 'smile', hold: 'box' } : { pose: 'b', face: blink, arms: 'lap' };
      case 'sew': return { pose: 'b', face: 'down', sew: true };
      case 'admire': return { pose: 'b', face: k < 0.5 ? 'down' : 'smile', dy: k > 0.5 ? -beat(time, 6) : 0 };
      case 'rest': return { pose: 'b', face: 'smile' };
    }
    if (c.state === 'ask' && c.request === 'pick') return { pose: 'b', face: blink, hold: 'both' };
    if (c.state === 'ask' && c.request === 'wrap') return { pose: 'b', face: blink, arms: 'hold', hold: 'chest' };
    if (c.state === 'ask' && c.request === 'mend') return { pose: 'b', face: time % 2.4 < 1.4 ? 'down' : blink, hole: true };
    return { pose: still, face: blink };
  }
  // 그 자세의 손님 그림 이름
  function look(c, pose, face, arms) {
    const flip = pose.endsWith('~') ? '~' : '', name = flip ? pose.slice(0, -1) : pose, { it, hat, shoes, hole, patch } = c.outfit;
    if (name === 'cheer' || it || hat || shoes || hole || patch) return dressedSprite(atlas, c.look, name, c.outfit, face, arms) + flip;
    return facedSprite(atlas, `cust${c.look}_${name}`, face, arms) + flip;
  }
  // 산 옷 한 벌의 작은 그림
  const mini = (c, tint = c.tint) => miniOf(atlas[tintedIcon(atlas, recipeOf(c.order), tint)]);

  function drawGuest(c, time) {
    const s = stance(c, time), inside = c.act === 'reveal' && c.state === 'act' && c.room != null, out = inside ? Math.max(0, c.t / c.len - 0.55) / 0.45 : 1; // 커튼이 열리고 탈의실에서 한 걸음 나온다
    const x = left(c.x) + (s.dx || 0), foot = bottom(c.y) - (inside ? Math.round(13 * (1 - out)) : 0), img = atlas[look(c, s.pose, s.face, s.arms)], top = foot - img.height + (s.sit ? -5 : 0) + (s.dy || 0);
    if (!s.sit) shadow(left(c.x) + 3, foot, 10);
    g.drawImage(img, x, top);
    const chest = top + 12 - (c.look === 8 ? 2 : 0); // 꼬마는 두 줄 낮다
    if (s.phone) spr('cf_phone', x + 5, chest);
    if (s.hold === 'box') spr('giftbox', x + 1, chest);
    if (!c.order) { if (s.sew) drawNeedle(x, chest, c.t); return; }
    if (s.hold === 'chest') g.drawImage(mini(c), x + 3, chest);
    else if (s.hold === 'cloth') g.drawImage(mini(c), x + (c.dir > 0 ? 8 : -1), chest);
    else if (s.hold === 'both') for (const [i, tint] of c.choices.slice(0, 2).entries()) g.drawImage(mini(c, tint), x + (i ? 12 : -6), chest - (beat(time * 1.2, 1) === i ? 4 : 0)); // 두 벌을 번갈아 들어 본다
  }
  // 바늘이 오가며 구멍을 꿰맨다
  function drawNeedle(x, y, t) {
    const at = Math.abs(((t * 1.6) % 2) - 1), nx = Math.round(x + 5 + at * 6), ny = y + (beat(t, 6.4) ? 0 : 1);
    g.fillStyle = '#e2432c'; g.fillRect(x + 6, y + 1, Math.max(1, nx - x - 6), 1);
    g.fillStyle = '#3b2b2b'; g.fillRect(nx - 1, ny - 2, 3, 4);
    g.fillStyle = '#fff7ea'; g.fillRect(nx, ny - 1, 1, 2);
  }

  // 손님의 강아지: 주인과 목줄로 이어져 있다. 똑같은 옷을 입으면 주인과 같이 폴짝 뛴다.
  function drawDog(c, time) {
    const { dog } = c, walking = dog.path.length > 0, glad = c.state === 'act' && c.act === 'twirl' && Object.keys(dog.wear).length > 0;
    const frame = `${walking && beat(dog.walk, 8) ? 'b' : 'a'}${1 + beat(time, glad || c.state === 'ask' ? 9 : 4)}${glad ? 'h' : ''}`, flip = (dog.dir < 0) !== (glad && c.t < 1 && beat(c.t, 6) === 1);
    const h = atlas[`pet_${dog.species}_${frame}`].height, x = Math.round(left(dog.x)), y = Math.round(bottom(dog.y) - h - 1 - (glad ? 2 * beat(time, 7) : 0));
    shadow(x + 1, bottom(dog.y), 12);
    // 목줄: 주인의 손에서 강아지의 목까지 살짝 늘어진다
    const ax = left(c.x) + (dog.x > c.x ? 13 : 2), ay = bottom(c.y) - 9, bx = x + (flip ? 9 : 6), by = y + 8, n = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    if (n < TILE * 2.6 && c.y > -0.6) {
      g.fillStyle = '#e2432c';
      for (let i = 0; i <= n; i++) g.fillRect(Math.round(ax + (bx - ax) * i / n), Math.round(ay + (by - ay) * i / n + Math.sin(i / n * Math.PI) * 2), 1, 1);
    }
    petAt(g, x, y, dog.species, frame, dog.wear, flip);
  }

  // ───── 가구 ─────

  // 거울에 비친 모습. panes: 유리의 자리들, 앞에 선 손님만 비친다
  function reflect(c, x, top, panes, time) {
    const s = stance(c, time), flip = s.pose.endsWith('~') ? '~' : '', name = flip ? s.pose.slice(0, -1) : s.pose, seen = (OPPOSITE[name] || name) + flip;
    const face = c.act === 'look' || c.state === 'ask' ? (blinking(time, c.id) ? 'blink' : c.state === 'ask' ? 'smile' : null) : s.face;
    const draw = (rect, img, cx) => {
      const [rx, ry, rw, rh] = rect;
      g.save();
      g.beginPath(); g.rect(x + rx, top + ry, rw, rh); g.clip();
      g.globalAlpha = 0.82;
      g.drawImage(img, Math.round(cx - 8), top + ry + 3 + (22 - img.height) + (s.dy || 0));
      g.restore();
    };
    const at = left(c.x) + 8 + (s.dx || 0), front = atlas[look(c, seen, face)];
    for (const rect of panes.front) draw(rect, front, at);
    if (!panes.sides || !c.seat.dx) return;
    draw(panes.sides[0], atlas[look(c, 'side_b', face)], x + panes.sides[0][0] + 4);
    draw(panes.sides[1], atlas[look(c, 'side_b~', face)], x + panes.sides[1][0] + 4);
  }
  const PANES = { mirror: { front: [MIRROR] }, mirror3: { front: [MIRROR3.front], sides: [MIRROR3.left, MIRROR3.right] } };
  const PANES_ALL = { front: [MIRROR3.front, MIRROR3.left, MIRROR3.right] }; // 가운데에 서지 않은 손님은 세 유리에 걸쳐 비친다

  // 만들어 둔 옷을 옷걸이에 나눠 건다: 종류를 돌아가며 한 벌씩, 색을 바꿔 가며. 다 팔린 옷은 안 걸린다.
  let hung = new Map(), hungAt = -1, hungFor = null;
  function hangers(time) {
    const s = G.state;
    if (hungFor === s && time >= hungAt && time - hungAt < RACK_EVERY) return hung;
    hungFor = s; hungAt = time; hung = new Map();
    const racks = s.items.filter(it => FURN[it.type].rack), have = allRecipes().filter(r => s.stock[r.id] > 0);
    const spread = (recipes, slots) => {
      const out = [];
      for (let round = 0; out.length < slots * racks.length; round++) {
        const more = recipes.filter(r => s.stock[r.id] > round);
        if (!more.length) break;
        for (const r of more) { const { shape, tints, pattern, print, color } = r.wear; out.push({ shape, tint: tints ? tints[round % tints.length] : null, pattern, print, color }); }
      }
      return i => Array.from({ length: slots }, (_, k) => out[i + k * racks.length]).filter(Boolean);
    };
    const up = spread(have.filter(r => !folds(r.wear.shape)), 4), down = spread(have.filter(r => folds(r.wear.shape)), 3);
    racks.forEach((it, i) => hung.set(it.id, [up(i), down(i)]));
    return hung;
  }

  // 옷가게의 가구를 그렸으면 true. 다른 가게에 놓인 것은 render.js가 그림 그대로 그린다.
  function item(it, time) {
    if (!here()) return false;
    const f = FURN[it.type], x = left(it.x), at = name => bottom(it.y) - atlas[name].height;
    if (f.rack) { const [up, down] = hangers(time).get(it.id) || [[], []]; sprOnTile(rackSprite(atlas, it.type, up, down), it.x, it.y); return true; }
    if (f.show) {
      const wear = it.show && recipeOf(it.show)?.wear;
      sprOnTile(wear ? mannequinSprite(atlas, { ...wear, tint: it.tint || wear.tints?.[0] }) : f.sprite, it.x, it.y);
      return true;
    }
    if (f.role === 'mirror') {
      sprOnTile(f.sprite, it.x, it.y, 0, f.w || 1);
      const c = G.world.customers.find(o => o.seat?.id === it.id && o.seat.ty < o.seat.y && (o.state === 'act' || o.state === 'ask') && atMirror(o));
      if (c) reflect(c, x, at(f.sprite), f.w > 1 && !c.seat.dx ? PANES_ALL : PANES[it.type], time);
      return true;
    }
    if (f.fit) {
      const c = G.world.customers.find(o => o.room === it.id && (o.state === 'fit' || (o.state === 'ask' && o.request === 'size') || (o.state === 'act' && o.act === 'reveal')));
      const peek = c?.state === 'ask', open = c?.act === 'reveal' && c.state === 'act', name = peek ? 'fitting_peek' : open ? 'fitting_open' : f.sprite, top = at(f.sprite);
      sprOnTile(name, it.x, it.y);
      if (peek) { // 커튼 사이로 얼굴만 내민다
        const img = atlas[look(c, 'b', blinking(time, c.id) ? 'blink' : null)], n = c.look === 8 ? 11 : 13;
        g.drawImage(img, 0, 0, 16, n, x, top + 5 - (c.look === 8 ? 0 : 1) + beat(time, 1.4), 16, n);
      }
      if (c?.state === 'fit') { // 커튼 아래로 신발이 보이고, 갈아입느라 커튼이 들썩인다
        const hop = beat(time, 5);
        g.fillStyle = '#1e1616';
        g.fillRect(x + 4, at(f.sprite) + atlas[f.sprite].height - 3 - hop, 3, 2); g.fillRect(x + 9, at(f.sprite) + atlas[f.sprite].height - 3 - (1 - hop), 3, 2);
      }
      return true;
    }
    if (f.role === 'flash' && flashing()) { sprOnTile('spotlight_f', it.x, it.y); return true; }
    if (f.role === 'wrap') {
      sprOnTile(f.sprite, it.x, it.y);
      const c = G.world.customers.find(o => o.seat?.id === it.id && o.state === 'act' && o.act === 'wrap');
      if (c && c.t / c.len < 0.55) spr('giftbox', x + 1, at(f.sprite) + 4 - beat(time, 6)); // 상자에 리본을 묶는 동안
      return true;
    }
    return false;
  }

  // 손님과 강아지를 앞뒤 차례(key)대로 그릴 목록
  function parts(w, time) {
    const out = [];
    for (const c of w.customers) {
      if (c.dog && c.dog.y > -1.02) out.push({ key: c.dog.y + 0.54, draw: () => drawDog(c, time) });
      if (c.y < -1.02 || c.state === 'fit' || (c.state === 'ask' && c.request === 'size')) continue; // 문 밖이거나 탈의실 안에 있다
      out.push({ key: c.y + (c.seat && !c.seat.stand && c.state !== 'in' && c.state !== 'out' ? 0.6 : 0.55), draw: () => drawGuest(c, time) });
    }
    return out;
  }

  // 말풍선에 뜨는 그림의 이름: 시킨 옷은 고른 색으로
  const icon = c => (c.state === 'wait' ? tintedIcon(atlas, recipeOf(c.order), c.tint) : c.icon);
  // 골라 주기 창에 넣을 그림: 그 손님이 tint 색으로 입은 모습(data URL)
  const choiceURL = (c, tint) => atlas[dressedSprite(atlas, c.look, 'b', { it: garmentOf(c, tint) }, 'smile')].toDataURL();

  return { item, parts, icon, choiceURL };
}
