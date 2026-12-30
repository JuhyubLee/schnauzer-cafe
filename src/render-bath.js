// 목욕탕(bath.js)의 그림: 욕조와 드라이룸 안에 들어간 동물, 걸어 다니는 동물, 앉아서 기다리는 주인, 말풍선, 거품과 물.
// 그리는 도구는 render.js가 넘겨준다. 동물 그림은 sprites.js의 bathSprite가 만든다(흙투성이, 젖음, 뽀송).
import { G } from './game.js';
import { FURN, BATH_ASK_TIME, BATH_DRY_TIME, BATH_WASH_TIME } from './data.js';
import { RIM, PANE, BRUSH_TOP } from './sprites-bath.js';
import { bathSprite, facedSprite } from './sprites.js';
import { stationOf } from './care.js';
import { bathSpot, foamy, LESSON_RUB, NO_SOAP_AFTER, PRINT_TIME } from './bath.js';
import { TILE, PAD, WALL_H, goingSide, blinking } from './render.js';

const left = x => PAD + x * TILE, bottom = y => WALL_H + (y + 1) * TILE;
const RIBBON_TOP = 9; // 리본대의 판이 시작하는 줄. 동물이 여기에 올라선다
const RINSE = 1.6; // 다 씻기 이만큼 전부터 거품을 헹군다(초)
// 말풍선 꼬리의 높이(가구가 놓인 칸의 아래에서부터, px)
const TAIL = { tub: 25, basin: 23, spa: 27, dryer: 22, brush: 31, ribbon: 31, photo: 26 };
const PET_TAIL = 17; // 걸어 다니는 동물의 말풍선 꼬리 높이
const NEED_ICON = { tub: 'i_tub', basin: 'i_tub', spa: 'i_tub', dryer: 'i_dryer', brush: 'i_comb', ribbon: 'i_bow', photo: 'i_oneshot' };

// 그 손님의 말풍선 꼬리가 닿는 곳(가게의 px)
export function askPoint(c) {
  const { x, y, station } = bathSpot(c);
  return { x: left(x) + 8, y: bottom(y) - (station ? TAIL[station] : PET_TAIL) };
}

export function createBathPainter({ g, atlas, spr, sprOnTile, bubble, patienceLine, steam, guestStar, shadow }) {
  const petIn = it => G.world.customers.find(c => c.pet?.at === it.id)?.pet;
  const beat = (time, hz) => Math.floor(time * hz) % 2;
  const jolt = (p, time) => (p?.act === 'door' ? (beat(time, 9) ? 1 : -1) * (time % 1.2 < 0.5) : 0); // 다 부푼 동물이 문을 밀어서 드라이룸이 들썩인다
  const clip = (x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw(); g.restore(); };
  const topOf = it => bottom(it.y) - atlas[FURN[it.type].sprite].height;
  const drops = (x, y, n, time) => { for (let i = 0; i < n; i++) spr('bt_drop', x + i * 5, y + ((time * 2.2 + i * 0.37) % 1) * 11); }; // 헹구는 물줄기

  // 가구의 모습: 드라이룸은 켜지고 열리고, 진열장은 만들어 둔 샴푸만큼 찬다. 여기서 그렸으면 true.
  function item(it, time) {
    const { station, role, sprite } = FURN[it.type];
    if (station === 'dryer') {
      const p = petIn(it), on = p?.act === 'dry' || p?.act === 'door';
      sprOnTile(on ? 'dryroom_on' : p?.act === 'pop' ? 'dryroom_open' : 'dryroom', it.x + jolt(p, time) / TILE, it.y);
      return true;
    }
    if (role === 'shampoo') {
      const n = Object.values(G.state.stock).reduce((a, b) => a + b, 0);
      sprOnTile(n >= 6 ? sprite : `${sprite}_${n ? 1 : 0}`, it.x, it.y);
      return true;
    }
    return false;
  }

  // 욕조, 대야, 온천탕에 들어간 동물: 머리가 앞쪽 테두리(RIM) 위로 나오고, 거품이 테두리로 넘친다.
  function inTub(c, it, time) {
    const p = c.pet, { sprite, station } = FURN[it.type], tub = atlas[sprite], rim = RIM[sprite], spa = station === 'spa', L = left(it.x), top = bottom(it.y) - tub.height;
    const washing = p.act === 'wash', rinsing = washing && p.t > BATH_WASH_TIME - RINSE, foam = washing && !rinsing && foamy(c);
    const scared = c.kind === 'scared' && !p.duck, calm = p.duck && time >= p.duck;
    const head = atlas[bathSprite(atlas, p.species, p.look + (p.glad > time || spa && p.act === 'soak' ? 'h' : ''), 'head')];
    const mid = L + (spa ? 12 : 8) + (scared ? beat(time, 12) : 0), hy = top + rim - (spa ? 12 : 11) + (foam ? beat(time, 3) : spa ? beat(time, 0.6) : 0), hx = mid - (head.width >> 1);
    clip(L, hy - 10, spa ? 32 : 16, top + rim - hy + 10, () => g.drawImage(head, hx, hy));
    g.drawImage(tub, 0, rim, tub.width, tub.height - rim, L, top + rim, tub.width, tub.height - rim); // 앞쪽 테두리부터 다시 그린다
    if (calm) spr('bt_duck', L + (spa ? 23 : 9), top + rim - 5 + beat(time, 1.5));
    if (foam) {
      spr(`bt_foam_${c.foam}`, L, top + rim - 2);
      const crown = c.crown && atlas[`bt_foam${c.crown}_${c.foam}`];
      if (crown) g.drawImage(crown, mid - (crown.width >> 1), hy - 3);
    }
    if (rinsing) drops(mid - 7, hy - 9, 3, time);
    if (p.towel && time >= p.towel) spr('bt_sheep', mid - 6, hy - 1);
    if (spa) { steam(L + 2, top + 3, 2, time); steam(L + 22, top, 3, time + 0.5); }
  }

  // 드라이룸 안의 동물: 마르면서 점점 부풀어 유리를 가득 채운다.
  function inDryer(c, it, time) {
    const p = c.pet, k = p.act === 'dry' ? p.t / BATH_DRY_TIME : 1, wx = left(it.x) + PANE.x + jolt(p, time), wy = topOf(it) + PANE.y, wob = k < 1 ? beat(time, 5) : 0;
    clip(wx, wy, PANE.w, PANE.h, () => {
      if (k > 0.72) g.drawImage(atlas[bathSprite(atlas, p.species, 'fluffh', 'a')], wx - 9 + wob, wy - 2);
      else g.drawImage(atlas[bathSprite(atlas, p.species, k < 0.36 ? 'wet' : '', 'head')], wx - 1 + wob, wy + 1);
      if (k < 1) for (let i = 0; i < 4; i++) { // 따뜻한 바람
        g.globalAlpha = 0.85; g.fillStyle = '#ffffff';
        g.fillRect(Math.round(wx + ((time * 14 + i * 5) % 14) - 3), wy + 1 + i * 3, 3, 1);
        g.globalAlpha = 1;
      }
    });
  }

  // 동물의 몸 전체. (cx, feet)는 가운데와 발이 닿는 곳. 수건과 리본도 함께 그린다.
  function body(c, cx, feet, time, { legs = 'a', flip = c.pet.dir < 0, happy = c.pet.glad > time } = {}) {
    const p = c.pet, img = atlas[bathSprite(atlas, p.species, p.look + (happy ? 'h' : ''), legs) + (flip ? '~' : '')], puff = p.look === 'fluff' ? 2 : 0;
    const x = Math.round(cx - img.width / 2), y = Math.round(feet - img.height + puff), headX = x + (flip ? img.width - 11 - puff : 11 + puff); // 머리의 가운데
    g.drawImage(img, x, y);
    if (p.towel && time >= p.towel) spr('bt_sheep', headX - 6, y + puff);
    if (p.bow) spr('bt_bow', headX - 4, y + puff - 2);
    return { x, y, w: img.width, headX };
  }
  // 주인의 위쪽 칸에서 만나면 주인에게 가려 안 보인다. 그때는 주인 곁으로 내려와 안기게 그린다.
  const hugging = ({ pet: p, y }) => p.act === 'meet' && p.y < y - 0.3;
  // 가구 밖의 동물: 걸어 다니거나, 털거나, 펑 하고 나와 뛴다.
  function drawPet(c, time) {
    const p = c.pet, side = c.x > G.state.cols - 1.6 ? -1 : 1, hug = hugging(c);
    if (p.y < -1.02) return; // 아직 문 밖이다
    const moving = p.path.length > 0 && !(p.act === 'run' && p.rest > 0), legs = moving && beat(p.walk, 8) ? 'b' : 'a', shake = p.act === 'shake' ? (beat(time, 16) ? 1 : -1) : 0;
    const hop = p.act === 'pop' ? Math.sin(Math.min(1, p.t / 0.6) * Math.PI) * 6 : p.act === 'meet' ? 2 * beat(time, 7) : 0;
    const at = hug ? { x: c.x + side * 0.6, y: c.y, flip: side > 0 } : p;
    if (!hug) shadow(left(at.x) + 1, bottom(at.y), 13);
    const b = body(c, left(at.x) + 8 + shake, bottom(at.y) - 1 - Math.round(hop), time, { legs, ...(hug && { flip: at.flip }) });
    if (p.act === 'run' || p.act === 'back') { if (c.foam) spr(`bt_foam_${c.foam}`, b.x, b.y + 4); } // 거품을 묻힌 채 뛰어다닌다
    else if (p.look === 'wet' && !p.towel) for (let i = 0; i < 2; i++) { // 물이 뚝뚝 떨어진다
      const k = (time * 1.6 + i * 0.5) % 1;
      g.fillStyle = '#8cc4ee'; g.fillRect(Math.round(b.x + 4 + i * 7), Math.round(b.y + 9 + k * 4), 1, 2);
    } else if (p.look === 'fluff') for (let i = 0; i < 2; i++) { // 갓 말린 털이 반짝인다
      const k = (time * 0.9 + i * 0.5) % 1;
      if (k < 0.4) spr('bt_spark', b.x + (i ? b.w - 4 : -3), b.y + 1 + i * 6);
    }
  }
  // 빗질 테이블과 리본대에는 올라서고, 포토존에서는 배경 앞에 앉는다.
  function onTop(c, it, time) {
    const p = c.pet, { station } = FURN[it.type], feet = station === 'photo' ? bottom(it.y) - 1 : topOf(it) + (station === 'brush' ? BRUSH_TOP : RIBBON_TOP) + 2;
    const turning = station === 'ribbon' && p.bow && p.act === 'groom' && p.t > 0.5 && p.t < 1.5; // 리본을 달고 한 바퀴 돈다
    body(c, left(it.x) + (station === 'photo' ? 16 : 8), feet, time, { flip: turning ? !!beat(time, 6) : false });
  }

  // 주인: 의자에 앉아 기다리고, 뽀송해진 동물을 보면 웃는다.
  function drawOwner(c, time) {
    const seated = c.state === 'bath' && c.seat, step = c.path.length && beat(c.walk, 6) ? 'a' : 'b', side = seated ? 0 : goingSide(c), view = side ? 'side_' : c.up && !seated ? 'back_' : '';
    const base = `cust${c.look}_${view}${seated ? 'sit' : step}`, face = view ? null : c.face || (blinking(time, c.id + c.look) ? 'blink' : null);
    if (!seated) shadow(left(c.x) + 3, bottom(c.y), 10);
    sprOnTile((face ? facedSprite(atlas, base, face) : base) + (side < 0 ? '~' : ''), c.x, c.y, seated ? -5 : 0);
  }

  const draws = { tub: inTub, basin: inTub, spa: inTub, dryer: inDryer, brush: onTop, ribbon: onTop, photo: onTop };
  // 앞뒤 순서대로 그릴 것들 [{ key, draw }]
  function parts(w, time) {
    const list = [];
    for (const c of w.customers) {
      const p = c.pet, it = p.in && G.state.items.find(i => i.id === p.at);
      if (c.friend == null) list.push({ key: c.y + (c.state === 'bath' && c.seat ? 0.6 : 0.55), draw: () => drawOwner(c, time) });
      if (!it) { list.push({ key: hugging(c) ? c.y + 0.62 : p.y + 0.56, draw: () => drawPet(c, time) }); continue; }
      const { station } = FURN[it.type];
      list.push({ key: it.y + 0.55, draw: () => draws[station](c, it, time) });
      if (station === 'photo') list.push({ key: it.y + 1.52, draw: () => spr('bt_cam', left(it.x) + 10, bottom(it.y + 1) - 12) });
    }
    return list;
  }

  // 바닥의 흙 발자국. 조금씩 옅어진다.
  function floor(w) {
    for (const [i, f] of w.prints.entries()) {
      if (f.y < 0) continue;
      g.globalAlpha = 0.75 * Math.min(1, (PRINT_TIME - f.t) / 2);
      spr('bt_print', left(f.x) + 5 + (i % 2) * 4, bottom(f.y) - 6 + (i % 2) * 2);
    }
    g.globalAlpha = 1;
  }

  // 가게 안을 떠다니는 것: 비눗방울 기계의 방울, 온천탕의 김
  function air(s, time) {
    const machine = stationOf('bubble');
    if (machine) for (let i = 0; i < 10; i++) {
      const k = (time * 0.07 + i * 0.618) % 1, from = left(machine.x) + 8, to = PAD + 6 + ((i * 0.618034 * 3) % 1) * (s.cols * TILE - 12);
      const x = from + (to - from) * Math.min(1, k * 1.8) + Math.sin(time * 1.4 + i) * 3, y = bottom(machine.y) - 16 - k * Math.max(40, bottom(machine.y) - 24);
      g.globalAlpha = Math.min(1, (1 - k) * 4);
      spr(i % 3 ? 'bt_soap_s' : 'bt_soap', x, y);
    }
    g.globalAlpha = 1;
    for (const it of s.items) if (FURN[it.type].station === 'spa' && !petIn(it)?.in) steam(left(it.x) + 10, topOf(it) + 4, 3, time + it.id);
  }

  // 말풍선과 머리 위 표시
  function overlays(s, w, time) {
    const lift = beat(time, 2);
    for (const c of w.customers) {
      const p = c.pet, at = askPoint(c);
      if (c.friend == null) {
        const cx = left(c.x) + 8, headTop = bottom(c.y) - 22;
        if (c.state === 'out' && c.sad) spr('sad', cx + 3, headTop + 1 + beat(time, 3));
        if (!G.visit && c.returning) guestStar(cx, headTop, false, c.specialRequest && !c.specialDone, time);
      }
      if (G.visit) continue;
      if (c.request) {
        // 만들어 둔 샴푸가 없으면 말풍선이 흐리다.
        const none = c.request === 'soap' && !(s.stock[c.order] > 0);
        patienceLine(bubble(at.x, at.y - lift, c.icon, none ? 0.4 : 1), 1 - c.rt / (none ? NO_SOAP_AFTER : BATH_ASK_TIME));
      } else if (p.act === 'hold' && p.need && p.t > 1.5) bubble(at.x, at.y - lift, NEED_ICON[p.need], 0.45); // 자리가 나기를 기다린다
      else if (s.tut === LESSON_RUB && foamy(c)) spr('here', at.x - 6, at.y - 8 - Math.abs(Math.round(Math.sin(time * 5) * 3)));
    }
  }

  // 떠오르는 것들(G.world.floats). 여기서 그렸으면 true.
  function float(f) {
    const x = left(f.x) + 8, y = bottom(f.y), { t } = f;
    if (f.kind === 'soap') {
      g.globalAlpha = Math.min(1, (1.2 - t) * 3);
      spr(f.big ? 'bt_soap' : 'bt_soap_s', x - 3 + Math.sin(t * 6 + f.x * 9) * 2, y - 12 - t * 15);
    } else if (f.kind === 'drop') {
      if (t < 0.7) spr('bt_drop', x + f.dx * t * 14 - 1, y - 6 - 38 * t + 62 * t * t);
    } else if (f.kind === 'burst') {
      g.globalAlpha = Math.max(0, 1 - t / 0.5);
      spr('bt_burst', x - 10, y - 25);
    } else if (f.kind === 'fur') {
      g.globalAlpha = Math.min(1, (1.2 - t) * 2);
      spr('bt_fur', x - 3 + Math.sin(t * 7) * 2, y - 14 + t * 14);
    } else if (f.kind === 'shine') { // 포토존 사진기의 번쩍임
      g.globalAlpha = Math.max(0, 0.9 - t * 3);
      g.fillStyle = '#fffef5'; g.fillRect(Math.round(x) - 15, y - 20, 30, 17);
    } else if (f.kind === 'bang') {
      if (t < 0.9) spr('i_surprise', x - 8, y - 32 - Math.min(1, t * 6) * 4);
    } else return false;
    g.globalAlpha = 1;
    return true;
  }

  // 밤에 켜져 있는 드라이룸이 둘레를 밝히는 자리 [가운데 x, y]
  const lit = () => G.world.customers.filter(c => c.pet?.in && (c.pet.act === 'dry' || c.pet.act === 'door')).map(c => { const { x, y } = bathSpot(c); return [left(x) + 8, bottom(y) - 14]; });

  return { item, parts, floor, air, overlays, float, lit };
}
