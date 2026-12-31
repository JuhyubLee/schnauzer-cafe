// 시작점: 불러오기, 화면 크기 맞추기, 터치 처리, 매 프레임 갱신.
import {
  G, load, save, saveText, tick, on, serve, petPet, collect, cookState, stoves, recipeOf, switchShop,
  askPlace, moveItem, canMove, askPaint, itemById, rugAt, nearSpot, WALL_ROW, checkout, restock, payer, canRestock, heldOn, pcSeats, petById, josa, guestBook, guestStageOf,
} from './game.js';
import { playAt, petSpot, playmate } from './play.js';
import { pcGuest, pcFree, pcPlan, pcSit, pcHelp, pcUseStation, pcClean, messAt } from './pc.js';
import { bathHelp, bathStation, bathSpot, soapy, foamy, rubBath } from './bath.js';
import { askPoint } from './render-bath.js';
import { help, useStation, keepScene } from './care.js';
import { pourable, startPour, endPour, teaching } from './cafe.js';
import { passer } from './clothes.js';
import { savePhoto } from './album.js';
import { FURN, SHOP_TYPES, PC_PURPOSES, GUESTS, BATH_WASHERS, fmtTime, widthOf, worksIn, noteOf } from './data.js';
import { buildAtlas, setSprite } from './sprites.js';
import { createRenderer, viewW, viewH, tileAt, TILE, PAD, WALL_H, photoRect, doorRect } from './render.js';
import { bubbleShift } from './render-clothes.js';
import { createOutside } from './outside.js';
import { initUI } from './ui.js';
import { sfx, loadSounds, leaveAudio, enterAudio, renewAudio, audioStuck } from './sfx.js';
import { syncMusic } from './music.js';
import { restoreMirrored, onBack, onActive } from './device.js';

// 앱에서는 웹 저장소가 지워졌을 때 기기 저장소의 사본으로 되살린 다음 불러온다.
await restoreMirrored('schnauzer-cafe-');
load();
const canvas = document.getElementById('cv');
const outCanvas = document.getElementById('out');
const stage = document.getElementById('stage');
const atlas = buildAtlas();

// 나만의 메뉴 아이콘은 저장에 들어 있는 그림으로 만든다. 고칠 때마다 다시 만든다.
const customSprite = c => setSprite(atlas, `custom_${c.id}`, c.px);
G.state.custom.forEach(customSprite);
on('custom', id => {
  const c = G.state.custom.find(c => c.id === id);
  if (c) customSprite(c);
});

const renderer = createRenderer(canvas, atlas);
const outside = createOutside(outCanvas, atlas);
const ui = initUI({ atlas, renderer });

// ── 화면 크기: 픽셀이 뭉개지지 않게 기기 픽셀 기준 정수배로 맞춘다 ──
// 꾸미기에서는 도구 줄이 아래 단추보다 조금 높아서, 정수배로 내리면 한 단계 작아지는 가게가 있다. 그때는 평소 크기(playScale)를 넘지 않는 데까지 채운다.
let playScale = 0;
function fit() {
  const w = viewW(G.state.cols), h = viewH(G.state.rows), dpr = window.devicePixelRatio || 1;
  const room = Math.min((stage.clientWidth - 6) * dpr / w, (stage.clientHeight - 6) * dpr / h); // 6: 테두리 두께
  if (room < 0.5) return; // 글자판이 올라와서 자리가 거의 없다. 내려가면 다시 맞춘다
  let scale = room >= 2 ? Math.floor(room) : room;
  if (G.edit) scale = Math.max(scale, Math.min(room, playScale)); else playScale = scale;
  const one = scale / dpr; // 게임의 1px
  canvas.style.width = `${w * one}px`;
  canvas.style.height = `${h * one}px`;
  // 바깥 풍경은 가게와 픽셀 칸을 맞춘다: 가게의 왼쪽 위가 바깥 캔버스의 칸 (x, y)에 딱 놓이게 바깥 캔버스를 조금 당긴다.
  const around = stage.getBoundingClientRect(), shop = canvas.getBoundingClientRect(), left = shop.left - around.left, top = shop.top - around.top;
  const x = Math.ceil(left / one), y = Math.ceil(top / one), outW = Math.ceil(around.width / one) + 2, outH = Math.ceil(around.height / one) + 2;
  outside.fit({ w: outW, h: outH, shop: { x, y, w, h } });
  Object.assign(outCanvas.style, { left: `${left - x * one}px`, top: `${top - y * one}px`, width: `${outW * one}px`, height: `${outH * one}px` });
  drawOutside(performance.now()); // 크기를 바꾸면 그림이 지워진다. 다음 프레임까지 비어 보이지 않게 바로 그린다
}
const nextPasser = () => { const who = passer(); G.world.passer = who.look; return who; }; // 가게 앞을 지나가는 얼굴은 그동안 손님으로 오지 않는다
const drawOutside = now => outside.draw({ sky: renderer.sky(), time: now / 1000, type: G.state.type, name: G.state.shopName, dim: (G.home || G.state).dim, pick: nextPasser });
new ResizeObserver(fit).observe(stage);
on('resize', fit);

// ── 터치 ──
const toView = e => {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
};
const inRect = (p, x, y, w, h) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;

// 누른 곳의 동물 친구: 겹쳐 있으면 가까운 쪽. 선물을 물고 있으면 선물까지 눌린다.
function petAt(p) {
  let pet = null, petD = Infinity;
  for (const q of G.world.pets) {
    if (q.state === 'bath') continue; // 씻는 중이라 몸이 안 보인다
    const at = petSpot(q), x = PAD + at.x * TILE, y = WALL_H + at.y * TILE - at.up, side = q.gift ? 8 : 3;
    if (!inRect(p, x - side, y - 6, TILE + side * 2, TILE + 8)) continue;
    const d = Math.hypot(p.x - (x + 8), p.y - (y + 8));
    if (d < petD) { pet = q; petD = d; }
  }
  return pet;
}

// 손님을 눌렀을 때 보여 줄 글: 도감에 있는 사람이면 이름을 부른다. label: 온 까닭(없는 가게도 있다)
function guestLine({ look }, label) {
  const known = guestBook().find(g => g.look === look), what = label || (known ? guestStageOf(known) : '처음 보는 손님');
  return known ? `${josa(known.name, '이에요', '예요')} · ${what}` : josa(what, '이에요', '예요');
}

// ── PC방 ──
// 누른 곳에 서서 자리를 기다리는 손님. 말풍선까지 눌린다.
function pcGuestAt(p) {
  const c = SHOP_TYPES[G.state.type].pc && !G.edit && !G.world.play && pcGuest();
  return c && inRect(p, PAD + c.x * TILE - 4, WALL_H + c.y * TILE - 26, TILE + 8, TILE + 28) ? c : null;
}
// 누른 곳의 자리: 책상과 의자를 합친 네모. 겹치면 가까운 쪽.
function pcSeatAt(p, seats) {
  let best = null, bestD = Infinity;
  for (const seat of seats) {
    const x = PAD + Math.min(seat.x, seat.tx) * TILE, y = WALL_H + Math.min(seat.y, seat.ty) * TILE;
    const w = (Math.abs(seat.x - seat.tx) + 1) * TILE, h = (Math.abs(seat.y - seat.ty) + 1) * TILE;
    if (!inRect(p, x - 2, y - 4, w + 4, h + 6)) continue;
    const d = Math.hypot(p.x - (x + w / 2), p.y - (y + h / 2));
    if (d < bestD) { best = seat; bestD = d; }
  }
  return best;
}
// 부탁하는 손님을 누르면 들어주고, 어질러진 자리를 누르면 치운다. 말풍선은 뒷줄 손님 위에 겹쳐 떠서, 몸보다 말풍선을 먼저 본다. 할 일이 있었으면 true.
function pcAnswer(p) {
  const asking = G.world.customers.filter(c => c.state === 'pc_request');
  const calls = [...asking.map(c => c.seat), ...pcSeats().filter(s => messAt(s.id))];
  const above = renderer.callAt(p), call = calls.find(s => s.id === above) || pcSeatAt(p, calls);
  if (!call) return false;
  if (messAt(call.id)) pcClean(call.id, true); else pcHelp(asking.find(c => c.seat.id === call.id), true);
  return true;
}
// 기다리는 손님이나 빈자리를 누르면 앉히고, 가구나 이용하는 손님을 누르면 하는 일을 알려 준다. 할 일이 있었으면 true.
function pcTap(p, pet) {
  const guest = pcGuest();
  if (pcGuestAt(p)) {
    const { best } = pcPlan(guest);
    if (best) pcSit(guest, best.id);
    else ui.toast(G.world.mess.length ? '그릇이 남은 자리를 치우면 앉을 수 있어요' : '지금은 앉을 자리가 없어요. 조금만 기다려 주세요');
    return true;
  }
  if (pcAnswer(p)) return true;
  const free = guest && pcSeatAt(p, pcFree());
  if (free) { pcSit(guest, free.id); return true; }
  if (pet || G.visit) return false;
  const it = renderer.pickItem(p.x, p.y), f = FURN[it?.type];
  if (f?.pcDesk || f?.pcService) {
    if (!pcUseStation(it)) { sfx('tap'); ui.openCook(null, 'stock'); }
    return true;
  }
  const seat = pcSeatAt(p, pcSeats()), user = seat && G.world.customers.find(c => c.state === 'pc_use' && c.seat.id === seat.id);
  if (seat) ui.toast(user ? `${guestLine(user, PC_PURPOSES[user.purpose].label)}. 다 쓰면 이용료를 내고 가요` : '빈자리예요. 손님이 오면 여기에 앉혀 주세요');
  return !!seat;
}
// 기다리는 손님을 끌고 다닌다. 그사이 친구가 데려갔으면 놓친 것이다.
function pcHold(p) {
  const c = pcGuest();
  G.world.pcHeld = c?.id === press.guest ? { id: c.id, x: p.x, y: p.y, seat: pcSeatAt(p, pcFree())?.id ?? null } : null;
}
function pcDrop() {
  const { seat } = G.world.pcHeld;
  G.world.pcHeld = null;
  if (seat != null) pcSit(pcGuest(), seat, true); else ui.toast('반짝이는 자리에 놓으면 앉아요');
}

// ── 목욕탕 ──
const TAP_RUB = 14; // 거품이 난 손님을 문지르지 않고 톡 누르면 이만큼(px) 문지른 것으로 친다
const RUB_SLACK = 12; // 문지르던 손가락이 손님에게서 이만큼(px) 벗어나도 이어서 문지른다
const MAX_RUB = 30; // 손가락이 한 번에 움직인 거리는 이만큼(px)까지만 친다
// 누른 곳의 손님(test를 지나는 것 가운데). 말풍선과 그 아래의 동물까지 눌리고, 겹치면 말풍선이 가까운 쪽이다.
function bathGuestAt(p, test, slack = 0) {
  let best = null, bestD = Infinity;
  for (const c of G.world.customers) {
    if (!test(c)) continue;
    const at = askPoint(c), near = slack + (c.request === 'catch' ? 6 : 0); // 뛰어다니는 고양이는 조금 빗나가도 잡힌다
    const top = at.y - (c.request ? 20 : 4) - near, foot = WALL_H + (bathSpot(c).y + 1) * TILE + near;
    if (!inRect(p, at.x - 11 - near, top, 22 + near * 2, foot - top)) continue;
    const d = Math.hypot(p.x - at.x, p.y - (at.y - (c.request ? 10 : -8)));
    if (d < bestD) { best = c; bestD = d; }
  }
  return best;
}
// 문지르는 손가락 아래의 손님에게 거품을 낸다.
function rubTo(p) {
  const d = Math.hypot(p.x - press.last.x, p.y - press.last.y), c = bathGuestAt(p, foamy, RUB_SLACK);
  press.last = p;
  if (c) rubBath(c, Math.min(d, MAX_RUB));
}
// 손님이나 씻고 있는 친구를 눌렀을 때 보여 줄 글
function bathLine(c) {
  const { kind, friend, clean, pet: { act, need } } = c;
  if (friend != null) return `${josa(petById(friend).name, '이', '가')} 씻는 중이에요`;
  if (act === 'hold' && need === 'dryer') return '드라이룸이 비기를 기다려요. 드라이룸은 욕조 두 개에 하나가 알맞아요';
  if (act === 'hold' && BATH_WASHERS.includes(need) && !clean) return '씻을 자리가 비기를 기다려요. 욕조를 더 놓으면 덜 기다려요';
  return guestLine(c, GUESTS.bath[kind].label);
}
// 부탁하는 손님을 누르면 들어준다. 줄 샴푸가 없는 손님의 말풍선이 솥을 덮고 있으면 솥을 누른 것으로 친다. 할 일이 있었으면 true.
function bathAnswer(p) {
  const asking = bathGuestAt(p, c => c.request);
  if (!asking || (asking.request === 'soap' && !(G.state.stock[asking.order] > 0) && renderer.pickItem(p.x, p.y)?.type === 'stove')) return false;
  bathHelp(asking, true);
  return true;
}
// 거품이 난 손님을 톡 누르면 조금 문지르고, 가구를 누르면 하는 일을 알려 준다. 할 일이 있었으면 true.
function bathTap(p, pet) {
  if (bathAnswer(p)) return true;
  const { customers } = G.world, it = renderer.pickItem(p.x, p.y);
  const foam = bathGuestAt(p, soapy);
  if (foam) { rubBath(foam, TAP_RUB); return true; }
  if (pet || it?.type === 'stove') return false;
  const on = (o, up) => inRect(p, PAD + o.x * TILE - 1, WALL_H + o.y * TILE - up, TILE + 2, TILE + up);
  const c = customers.find(o => (o.pet.in ? o.pet.at === it?.id : on(o.pet, 4)) || (o.friend == null && on(o, 8)));
  if (c) { sfx('tap'); ui.toast(bathLine(c), 2600); return true; }
  if (!it || !(FURN[it.type].station || (FURN[it.type].role && worksIn('bath', it.type)))) return false;
  if (!G.visit && !bathStation(it)) { sfx('tap'); ui.toast(noteOf('bath', it.type), 3000); }
  return true;
}

// 누른 곳의 다 된 기구. 말풍선까지 눌린다.
const doneAt = p => stoves().find(st => cookState(st) === 'done' && inRect(p, PAD + st.x * TILE, WALL_H + st.y * TILE - 28, TILE, 28 + TILE));
// 다 된 것을 누르면 꺼낸다. 꺼냈으면 true.
function takeTap(p) {
  const done = doneAt(p);
  if (done) collect(done.id);
  return !!done;
}
// 누른 곳에서 챙길 손님: 말풍선이 뜬 손님(기다리는 손님, 부탁하는 손님, 편의점에서는 계산을 기다리는 손님) 가운데 가장 가까운 손님. 없으면 null
// 말풍선은 사람보다 앞에 그려지므로, 말풍선(18×19) 안을 눌렀으면 그 손님이 먼저다(겹쳤으면 나중에 그린, 아래쪽 손님). 아니면 말풍선과 몸 가운데 가까운 쪽으로 잰다.
function callerAt(p) {
  let best = null, bestD = Infinity;
  for (const c of G.world.customers) {
    if (c.state !== 'wait' && c.state !== 'pay' && c.state !== 'ask') continue;
    const { dx, dy } = c.state === 'pay' ? { dx: 0, dy: 0 } : bubbleShift(c); // 말풍선이 비켜 떠 있으면 그 자리까지 눌린다
    const x = PAD + c.x * TILE, y = WALL_H + c.y * TILE, slack = teaching(c) ? 14 : 3; // 커피 말풍선 옆의 "꾹" 표시까지 눌린다
    const near = (left, top, bottom) => inRect(p, left - slack, top, TILE + slack * 2, bottom - top);
    // 옆으로 비켜 뜬 말풍선은 말풍선과 몸을 따로 본다(그 사이의 빈 곳은 안 눌린다)
    if (!(dx ? near(x + dx, y - 30 + dy, y - 4 + dy) || near(x, y - 8, y + TILE) : near(x, y - 30 + dy, y + TILE))) continue;
    const bx = p.x - (x + 8 + dx), by = p.y - (y - 17 + dy), inside = Math.abs(bx) <= 9 && Math.abs(by) <= 10;
    const d = inside ? -1000 - y : Math.min(Math.hypot(bx, by), Math.hypot(p.x - (x + 8), p.y - (y + 4)));
    if (d < bestD || (inside && d === bestD)) { best = c; bestD = d; }
  }
  // 시킨 것이 아직 없는 손님의 말풍선이 만드는 기구를 덮고 있으면 기구를 누른 것으로 친다.
  return best?.state === 'wait' && !(G.state.stock[best.order] > 0) && renderer.pickItem(p.x, p.y)?.type === 'stove' ? null : best;
}
// 말풍선이 뜬 손님을 누르면 챙긴다. 옷가게에서 색을 못 고르는 손님은 고르는 창을 띄운다. 할 일이 있었으면 true.
function serveTap(p) {
  const c = callerAt(p);
  if (!c) return false;
  if (c.request === 'pick' && c.state === 'ask') ui.chooser.open(c); else ({ pay: checkout, ask: help, wait: serve })[c.state](c, true);
  return true;
}
// 카페의 커피 말풍선은 누르는 순간부터 우유를 붓기 시작해서, 떼거나 다 부으면 끝난다(cafe.js). 붓기 시작했으면 true.
function pourTap(p) {
  const c = G.world.play?.kind !== 'train' && !doneAt(p) && callerAt(p);
  return !!c && pourable(c) && startPour(c, renderer.cupSpot(p));
}

function playTap(p) {
  const w = G.world, { pc, bath } = SHOP_TYPES[G.state.type];
  // 색을 고르는 창이 떠 있으면 닫기만 한다. 말풍선이 뜬 다른 손님을 눌렀으면 그 손님을 챙긴다.
  const choosing = ui.chooser.close();
  if (choosing != null) { if (callerAt(p)?.id !== choosing) serveTap(p); return; }
  // 친구와 노는 동안에는 바닥을 누른 곳으로 공을 던지거나 낚싯대를 드리운다. 그동안에도 말풍선이 뜬 것은 누르면 챙긴다.
  // 재주를 가르칠 때는 아무 데나 눌러도 된다.
  if (w.play) {
    if (w.play.kind !== 'train' && (takeTap(p) || (pc && pcAnswer(p)) || (bath && bathAnswer(p)) || serveTap(p))) return;
    const t = tileAt(p.x, p.y);
    playAt(t.x, Math.max(0, t.y));
    return;
  }
  if (takeTap(p)) return;

  const pet = petAt(p);
  if (pc && pcTap(p, pet)) return;
  if (bath && bathTap(p, pet)) return;
  if (serveTap(p)) return;
  if (pet) { petPet(pet.id); return; }

  if (G.visit) return; // 구경 중에는 남의 화구와 액자를 건드리지 않는다
  // 벽의 큰 액자: 누르기 쉽게 둘레 3px까지 받는다
  const frame = photoRect(G.state);
  if (inRect(p, frame.x - 3, frame.y - 3, frame.w + 6, frame.h + 6)) { sfx('tap'); ui.openPhoto(); return; }
  // 문: 누르면 골목으로 나가 다른 가게로 가거나 새 가게를 연다
  const door = doorRect(G.state);
  if (inRect(p, door.x - 2, door.y - 2, door.w + 4, door.h + 2)) { sfx('tap'); ui.openAlley(); return; }
  // 진열하는 가게의 마네킹: 누르면 입힐 것을 고른다. 비어 있을 때 떠 있는 말풍선까지 받는다.
  if (SHOP_TYPES[G.state.type].display) {
    const stand = G.state.items.find(i => FURN[i.type].show
      && inRect(p, PAD + i.x * TILE, WALL_H + i.y * TILE - (i.show ? 7 : 25), TILE, TILE + (i.show ? 7 : 25)));
    if (stand) { sfx('tap'); ui.openDisplay(stand.id); return; }
  }
  // 편의점: 진열대나 냉장고를 누르면 창고의 물건을 채우고(위에 뜬 상자 말풍선까지 받는다), 계산대를 누르면 맨 앞 손님을 계산한다.
  if (SHOP_TYPES[G.state.type].self) {
    const picked = renderer.pickItem(p.x, p.y);
    const fixture = FURN[picked?.type]?.goods ? picked : G.state.items.find(i => FURN[i.type].goods && !heldOn(i) && canRestock(i)
      && inRect(p, PAD + i.x * TILE - 1, WALL_H + i.y * TILE - 22, TILE + 2, TILE + 22));
    if (fixture) { if (restock(fixture.id, true)) sfx('place'); return; }
    if (FURN[picked?.type]?.till) {
      const c = payer();
      if (c) checkout(c, true); else ui.toast('손님이 계산대 앞에 오면 눌러 주세요');
      return;
    }
  }
  // 말풍선이 없는 손님을 누르면 누구인지 알려 준다. 걸어가는 손님은 그 아래에 가구가 없을 때만 눌린다.
  const it = renderer.pickItem(p.x, p.y);
  const guest = w.customers.find(c => (['eat', 'rest', 'with', 'peek', 'nibble', 'act'].includes(c.state) || !it) && c.state !== 'fit' && inRect(p, PAD + c.x * TILE - 1, WALL_H + c.y * TILE - 8, TILE + 2, TILE + 8));
  if (guest) { sfx('tap'); ui.toast(guestLine(guest, GUESTS[G.state.type]?.[guest.kind]?.label)); return; }
  if (FURN[it?.type]?.use === 'toy') { ui.play(playmate()); return; }
  // 분식의 정수기, 단무지 통, 어묵 통 같은 것: 기다리는 손님이 있으면 챙기고, 없으면 하는 일을 알려 준다
  if (FURN[it?.type]?.role && worksIn(G.state.type, it.type)) { useStation(it); return; }
  if (it?.type !== 'stove') return;
  if (cookState(it) === 'idle') { sfx('tap'); ui.openCook(it.id); }
  else ui.toast(`${recipeOf(it.cook.r).name} · ${fmtTime((it.cook.end - Date.now()) / 1000)} 남았어요`);
}

// ── 꾸미기 ──
// 손가락은 한 칸보다 두꺼워서, 조금 빗나가도 되게 한다: 가구 둘레까지 눌린 것으로 치고, 놓을 때는 가까운 빈칸에 붙인다.
// 끌면 손가락이 움직인 만큼만 움직인다. 그래서 가구를 고른 뒤에는 가게 밖의 빈 곳을 문질러도 옮길 수 있다(손가락에 안 가린다).
const SLACK = 7; // 가구 둘레의 누를 수 있는 폭(px, 확대하기 전)
const onStage = p => p.x >= 0 && p.y >= 0 && p.x < canvas.width && p.y < canvas.height;
const ghost = () => (G.edit.pending?.kind === 'furn' ? G.edit.pending : null); // 놓기 전에 자리를 보고 있는 가구

// 벽 장식은 화면 가로 좌표에서 가장 가까운 자리에 건다.
const hangAt = (px, kind) => { const slot = renderer.slotNear(px, kind); return slot && { x: slot.x, y: WALL_ROW }; };
// 누른 곳(p)이 가운데가 되게 놓을 때 가장 가까운 놓을 수 있는 자리. 없으면 null. self: 옮기는 가구
const spotAt = (type, p, self = null) => (FURN[type].wall ? hangAt(p.x, FURN[type].wall)
  : nearSpot(type, (p.x - PAD) / TILE - widthOf(type) / 2, (p.y - WALL_H) / TILE - 0.5, self));

// 눌렀을 때 잡히는 것: 놓기 전의 가구, 이미 고른 가구(그 칸을 눌렀을 때), 누른 가구, 아무것도 안 눌렀으면 이미 고른 가구
function grabAt(p) {
  const e = G.edit, sel = itemById(e.sel), t = tileAt(p.x, p.y);
  if (e.floor) return null;
  if (ghost()) return ghost();
  if (sel && sel.y === t.y && t.x >= sel.x && t.x < sel.x + widthOf(sel.type)) return sel;
  return (onStage(p) && renderer.pickItem(p.x, p.y, SLACK)) || sel || null;
}

function editTap(p) {
  const e = G.edit;
  if (e.open) { // 목록이 펴져 있으면 접는다. 가구를 눌렀으면 그것을 고른다(벽지처럼 미리 보던 것은 그대로 둔다).
    const it = onStage(p) && renderer.pickItem(p.x, p.y, SLACK);
    Object.assign(e, { open: false, ...(it && { sel: it.id, pending: null }) });
  } else if (e.place) {
    // 하나 놓고 난 뒤에 놓여 있는 가구를 누르면 그것을 고른다. 아니면 누른 칸에 놓아 본다.
    const it = !ghost() && onStage(p) && renderer.pickItem(p.x, p.y), t = onStage(p) && spotAt(e.place, p);
    if (it && !FURN[it.type].under) Object.assign(e, { place: null, sel: it.id });
    else if (t) askPlace(e.place, t.x, t.y);
  } else {
    e.pending = null;
    const sel = itemById(e.sel), it = onStage(p) ? renderer.pickItem(p.x, p.y, sel ? SLACK / 2 : SLACK) : null, t = tileAt(p.x, p.y);
    const under = o => FURN[o.type].under;
    // 고른 것을 누른 빈칸으로 옮긴다(러그와 다른 가구는 한 칸에 같이 놓인다). 다른 가구를 누르면 그것을 고른다.
    if (sel && it !== sel && onStage(p) && (!it || under(it) || under(sel)) && canMove(sel.id, t.x, t.y)) moveItem(sel.id, t.x, t.y);
    else if (it && it !== sel) e.sel = it.id;
    // 고른 것을 다시 누르면 그 아래 깔린 러그를 고르고, 러그가 없거나 가게 밖을 누르면 그만 고른다.
    else if (it) { const rug = it.y !== WALL_ROW && rugAt(t.x, t.y); e.sel = rug && rug !== it ? rug.id : null; }
    else if (!onStage(p)) e.sel = null;
    else if (sel) { const near = spotAt(sel.type, p, sel); if (near) moveItem(sel.id, near.x, near.y); }
  }
  ui.renderEdit();
}

// 끄는 동안 놓일 자리를 보여 준다. 놓기 전의 가구는 그대로 자리를 옮기고, 놓여 있던 가구는 손을 뗄 때 옮긴다.
function dragTo(p) {
  const e = G.edit, { grab, from, at } = press, dx = p.x - at.x, dy = p.y - at.y, { wall } = FURN[grab.type];
  const spot = wall ? hangAt(renderer.slotMid({ x: from.x, kind: wall }) + dx, wall)
    : nearSpot(grab.type, from.x + dx / TILE, from.y + dy / TILE, grab.id == null ? null : grab);
  if (grab === ghost()) { if (spot) Object.assign(grab, spot); return; }
  e.pending = null;
  e.drag = spot ? { id: grab.id, ...spot, ok: true }
    : { id: grab.id, x: from.x + Math.round(dx / TILE), y: from.y + Math.round(dy / TILE), ok: false };
}

function paintAt(e) {
  const p = toView(e), t = tileAt(p.x, p.y);
  if (askPaint(t.x, t.y, G.edit.floor)) { sfx('tap'); ui.renderEdit(); }
}

// 꾸미는 동안에는 가게 밖의 빈 곳(stage)에서 시작한 누르기도 받는다.
// 손가락은 하나만 따라간다. 끄거나 우유를 붓는 중에 닿은 다른 손가락(폰을 쥔 엄지)은 모른 척한다. isPrimary면 앞의 손가락은 이미 다 떨어진 것이다.
// away: 가게 밖의 골목에서 시작한 누르기. 옆으로 밀어 가게를 넘기는 것만 받고, 다른 손가락이 가게를 누르면 언제나 그쪽이 먼저다.
let press = null;
stage.addEventListener('pointerdown', e => {
  const edit = G.edit, away = !edit && e.target !== canvas;
  if (press && !e.isPrimary && (away || press.pour || (press.moved && !press.away))) return;
  stage.setPointerCapture(e.pointerId);
  const p = toView(e);
  // 가구나 PC방 손님을 누른 채 끌거나, 목욕탕에서 거품을 문지르거나, 카페에서 우유를 붓거나, 꾸미기 중 바닥을 칠 때는 가게 넘김을 시작하지 않는다.
  const it = !away && renderer.pickItem(p.x, p.y), guest = away ? null : pcGuestAt(p)?.id ?? null, grab = edit ? grabAt(p) : null;
  const rub = !edit && !away && !G.world.play && SHOP_TYPES[G.state.type].bath && !!bathGuestAt(p, soapy, RUB_SLACK);
  const pour = !edit && !away && G.state.type === 'cafe' && pourTap(p);
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, away, swipe: !edit && !it && !rub && !pour && guest == null, guest, rub, pour, at: p, last: p, grab, from: grab && { x: grab.x, y: grab.y } };
  if (edit) edit.hot = grab?.id ?? null;
  if (edit?.floor) paintAt(e);
});
stage.addEventListener('pointermove', e => {
  if (press?.id !== e.pointerId) return;
  const dx = e.clientX - press.x, dy = e.clientY - press.y;
  if (Math.hypot(dx, dy) > 10) press.moved = true;
  if (G.edit?.floor) paintAt(e);
  else if (press.moved && press.grab && G.edit) dragTo(toView(e));
  else if (press.moved && press.guest != null) pcHold(toView(e));
  else if (press.rub) rubTo(toView(e));
});
stage.addEventListener('pointerup', e => {
  if (press?.id !== e.pointerId) return;
  const { x, y, moved, swipe, grab, away, pour } = press, edit = G.edit;
  press = null;
  if (pour) { endPour(); return; }
  if (G.world.pcHeld) { pcDrop(); return; }
  if (edit) edit.hot = null;
  const drag = edit?.drag;
  if (drag) {
    // 끌어다 놓은 가구는 고른 채로 둔다. 한 칸 어긋났으면 화살표로 바로 고칠 수 있다.
    Object.assign(edit, { drag: null, sel: grab.id, place: null, open: false });
    if (drag.ok) moveItem(drag.id, drag.x, drag.y); else ui.toast('거기에는 놓을 수 없어요');
    ui.renderEdit();
    return;
  }
  if (edit && moved && grab === edit.pending) { ui.renderEdit(); return; }
  const dx = e.clientX - x, dy = e.clientY - y;
  // 세로 움직임보다 충분히 큰 가로 움직임만 한 칸 넘김으로 본다.
  if (swipe && G.state.started && !G.edit && !G.visit && !G.world.play
    && Math.abs(dx) >= 52 && Math.abs(dx) > Math.abs(dy) * 1.35) {
    const types = Object.keys(SHOP_TYPES).filter(type => type === G.state.type || G.state.others.some(o => o.type === type));
    const here = types.indexOf(G.state.type);
    const next = types[here + (dx < 0 ? 1 : -1)];
    if (next) {
      if (switchShop(next)) sfx('tap');
    } else ui.toast(dx < 0 ? '다음 가게가 없어요' : '이전 가게가 없어요');
    return;
  }
  if (away && !moved) ui.chooser.close(); // 가게 밖을 눌러도 색을 고르는 창이 닫힌다
  if (moved || away || G.edit?.floor) return;
  if (G.edit) editTap(toView(e)); else playTap(toView(e));
});
stage.addEventListener('pointercancel', e => {
  if (press?.id !== e.pointerId) return;
  if (press.pour) endPour(); // 전화가 와도 부은 데까지는 그려진다
  press = null;
  G.world.pcHeld = null;
  if (G.edit) G.edit.drag = G.edit.hot = null;
});
// 안드로이드는 손을 뗀 뒤 그 자리에 click을 한 번 더 보낸다. 방금 열린 창이 그 click을 받아 바로 닫히거나 엉뚱한 것이 골라지지 않게 막는다.
stage.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); });
// 커피를 꾹 누르거나 가구를 오래 잡고 있을 때, 길게 누르면 뜨는 메뉴가 누르기를 끊지 않게 막는다.
stage.addEventListener('contextmenu', e => e.preventDefault());

// ── 소리 장치: 화면을 떠나면 닫고, 돌아오면 새로 만든다 ──
// 아이폰에서는 화면이 다시 보이고 0.3~0.7초 뒤에야 앱이 켜지는데, 그 전에 만든 장치는 소리가 안 난다(다시 해 주지도 않는다).
// 그래서 돌아온 뒤 조금 기다렸다가 만든다. 화면이 눌렸다면 앱이 켜진 것이니 기다리지 않는다.
const BACK_MS = 1000; // 화면이 다시 보인 뒤 기다리는 시간
const ACTIVE_MS = 300; // 앱이 켜졌다고 알려 온 뒤 기다리는 시간
const AUTO_RENEWS = 2; // 먹통인 장치를 누르지 않아도 새로 만들어 보는 횟수. 그 뒤로는 화면을 누를 때 다시 해 본다
let backTimer = 0, renews = AUTO_RENEWS;

// 장치를 쓸 수 있게 되는 대로 음악을 맞춘다. 닫히는 중인 장치가 없으면 바로 맞춘다(누른 순간에 켜야 하는 브라우저가 있다).
const reopen = ready => { syncMusic(); ready.then(syncMusic); };
function audioAway() {
  clearTimeout(backTimer);
  backTimer = 0;
  leaveAudio();
  syncMusic();
}
function audioOpen() {
  clearTimeout(backTimer);
  backTimer = 0;
  renews = AUTO_RENEWS;
  reopen(enterAudio());
}
function audioBack(ms) {
  clearTimeout(backTimer);
  backTimer = setTimeout(audioOpen, ms);
}
// 먹통이 된 장치는 버리고 새로 만든다(매 프레임 부르지 않고 화면 글자를 고칠 때 같이 본다).
function checkAudio() {
  if (document.hidden || backTimer || renews <= 0 || !audioStuck()) return;
  renews--;
  reopen(renewAudio());
}
document.addEventListener('pointerdown', audioOpen);
onActive(active => (active ? audioBack(ACTIVE_MS) : audioAway()));
if (G.state.sound) loadSounds(); // 꺼 두었으면 켠 뒤 첫 소리가 날 때 받는다

// ── 화면을 떠날 때 저장하고, 공유 중이면 바뀐 가게 모습을 서버에 올린다 ──
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (G.state.started) { save(); ui.syncShop(true); }
    audioAway();
  } else audioBack(BACK_MS);
});
window.addEventListener('pagehide', () => { if (G.state.started) save(); });

// ── 초대장 링크(주소 뒤 #visit=...)로 들어왔을 때 ──
ui.handleInvite(location.hash);
window.addEventListener('hashchange', () => ui.handleInvite(location.hash));

// ── 안드로이드 뒤로 가기 ──
onBack(ui.back);

// 장면 앨범: 찍을 때가 된 장면을 방금 그린 화면에서 잘라 둔다. 한 번에 한 장씩.
function takeShot() {
  const w = G.world, { floats } = w;
  if (!w.shots.length || floats.some(f => f.kind === 'flash' && f.t < 0.3)) return; // 앞 장의 번쩍임이 다음 사진에 찍히지 않게 기다린다
  w.shots = w.shots.filter(s => s.t < 1); // 때를 놓친 장면은 다음에 다시 찍는다
  const i = w.shots.findIndex(s => s.t >= 0);
  if (i < 0) return;
  const [{ id, at }] = w.shots.splice(i, 1);
  savePhoto(id, renderer.snap(at));
  keepScene(id);
  floats.push({ kind: 'flash', t: 0 });
}

// ── 매 프레임 ──
// 바뀐 게 있으면 그 프레임에 바로 저장한다. 브라우저를 그냥 꺼도 마지막 조작이 남게.
// 공유 중인 가게는 15초마다 바뀐 모습이 있는지 보고 서버에 올린다.
const SYNC_EVERY = 15;
let last = performance.now(), uiT = 0, syncT = SYNC_EVERY - 3, saved = '';
function frame(now) {
  requestAnimationFrame(frame); // 먼저 예약한다. 이번 프레임에서 오류가 나도 게임이 멈추지 않게
  // 첫 프레임은 브라우저가 주는 시각(now)이 last보다 이를 수 있어서, 시간이 거꾸로 가지 않게 0 아래로는 내리지 않는다.
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  tick(dt);
  renderer.draw();
  drawOutside(now);
  takeShot();
  if ((uiT += dt) > 0.25) { uiT = 0; ui.refresh(); checkAudio(); }
  if (G.state.started && !G.visit && saveText() !== saved) saved = save();
  if ((syncT += dt) > SYNC_EVERY) { syncT = 0; ui.syncShop(); }
}
fit();
requestAnimationFrame(frame);
