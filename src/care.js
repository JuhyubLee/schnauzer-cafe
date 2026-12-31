// 손님의 사정: 온 까닭(data.js의 GUESTS)에 따라 하는 모습이 다르고, 부탁(REQUESTS)을 한다. 분식, 카페, 옷가게가 쓴다. 부탁이 끝난 뒤의 일은 카페는 cafe.js가, 옷가게는 clothes.js가 한다.
// 손님을 움직이는 것은 game.js의 updateCustomers이고, 여기서는 그 사이에 끼어드는 일을 한다. PC방 손님은 pc.js가 움직이지만 심부름과 건네기는 같이 쓴다.
// 손님의 흐름: wait(시키고 기다림) → eat ⇄ ask(부탁하고 기다림) → out. 어묵 손님은 nibble(서서 먹음) → ask(계산) → pose(꼬치를 셈) → out
//   kind: 온 까닭, mate: 같이 온 손님의 생김새, n: 산 그릇 수(포장), bag: 봉지를 들고 나가는지
//   ate: 이번 그릇을 먹은 시간(초), plan: 먹다가 할 일('fire' 불 뿜기, 'radish' 단무지 찾기), left: 부탁하느라 멈춘 먹는 시간
//   react: 보이고 있는 모습 { kind: 'fire' 불을 뿜음 | 'hot' 매워함 | 'smile' 웃음, t: 남은 시간, next: 다음 모습 }. 그림은 render.js
//   request·icon: 지금 하는 부탁과 말풍선 그림, back: 부탁하기 전의 state, puffs: 물을 기다리며 불을 뿜은 횟수, sticks·wants: 먹은 꼬치와 먹을 꼬치 수
// 가만히 두어도 친구가 대신 가져다준다. 못 들어줘도 손님은 하던 것을 마저 한다. 잃는 것은 팁뿐이다.
import { G, emit, findPath, blockGrid, stepAlong, leave, addXp, completeGuest, recipeOf, allRecipes, priceOf, stoves, cookState, itemAt } from './game.js';
import { FURN, GUESTS, REQUESTS, ASK_TIME, ASK_TIP, EOMUK_PRICE, SCENE_STAMPS, BOARD_PULL } from './data.js';
import { cafeReady, cuttable, firstArt, helpCafe, learning, petHint } from './cafe.js';
import { helpClothes, learningWear } from './clothes.js';
import { hasPhoto } from './album.js';
import { bump } from './daily.js';

export const FLY_TIME = 0.45; // 부탁한 것이 가구에서 손님에게 날아가는 시간(초)
export const HELP_AFTER = 2; // 부탁한 지 이만큼 지나면 친구가 들어주러 간다(초). 그 전은 직접 누를 틈이다
export const LESSON_CARE = 4; // 첫 안내(state.tut)를 마친 번호. 부탁을 처음 들어주면 하나 오른다
const LESSON_WAIT = 10; // 처음 배우는 동안에는 친구가 이만큼 기다렸다가 나선다(초)
const FIRE_AT = 3.5, FIRE_TIME = 2.2, RADISH_AT = 6, SMILE_TIME = 2.5; // 먹기 시작하고 몇 초 뒤에, 몇 초 동안
export const PUFF_EVERY = 3.4; // 물을 기다리는 손님이 다시 불을 뿜는 간격(초)
const STICK_TIME = 4.2; // 꼬치 하나를 먹는 시간(초)
export const COUNT_STEP = 0.28; // 꼬치를 하나 세는 시간(초)

const rand = n => Math.floor(Math.random() * n);
const guestsHere = () => GUESTS[G.state.type];
const inCafe = () => G.state.type === 'cafe';
export const stationOf = role => G.state.items.find(it => FURN[it.type].role === role);
// 부탁한 것을 가져오는 가구. 커피는 라테 아트 바에서, 없으면 커피 머신에서, 큰 치수는 옷걸이(rack)에서 가져온다. 가져올 데가 없으면 undefined
export function sourceOf(request) {
  const { from } = REQUESTS[request];
  return from === 'maker' ? stationOf('artbar') || stoves()[0] : from === 'rack' ? G.state.items.find(it => FURN[it.type].rack) : from ? stationOf(from) : undefined;
}
// 철판에서 끓을 것이 있는지: 만들어 둔 떡볶이(pan인 메뉴)
export const panFull = () => allRecipes().some(r => r.pan && G.state.stock[r.id] > 0);

// ───── 온 까닭 ─────

// 테이블을 사이에 두고 마주 보는 자리. 없으면 undefined
export const acrossOf = (s, seats) => {
  const table = itemAt(s.tx, s.ty);
  return table && seats.find(o => o !== s && itemAt(o.tx, o.ty) === table && o.x - o.tx === s.tx - s.x && o.y - o.ty === s.ty - s.y);
};
// 그 까닭의 손님이 앉을 수 있는 자리들. 마주 앉는 둘(both)은 테이블 건너편도 비어 있어야 한다. 카페에서는 스툴이 다 찼으면 안락의자에도 앉는다.
export function seatsFor(k, free) {
  const fits = free.filter(s => s.kind === k.seat && (!k.both || acrossOf(s, free)));
  return fits.length || !inCafe() || k.seat !== 'stool' || k.both ? fits : free;
}
// 새로 올 손님의 까닭. 앉거나 설 자리(free)가 비어 있는 것 가운데 weight만큼 자주 온다. 올 수 있는 손님이 없으면 null.
export function pickKind(free) {
  const can = Object.entries(guestsHere()).filter(([id, k]) => seatsFor(k, free).length && (!k.needs || stationOf(k.needs))
    && (inCafe() ? cafeReady(id) : id !== 'spicy' || allRecipes().some(r => r.hot && G.state.stock[r.id] > 0)));
  // 떡볶이가 끓는 철판이 있으면 매운맛 손님이 두 배로, 직원 소개판이 있으면 친구 보러 온 손님이 더 자주 온다.
  const pull = ([id, k]) => k.weight * (id === 'spicy' && stationOf('pan') && panFull() ? 2 : id === 'fan' && stationOf('board') ? BOARD_PULL : 1);
  let k = Math.random() * can.reduce((sum, e) => sum + pull(e), 0);
  for (const e of can) if ((k -= pull(e)) < 0) return e[0];
  return null;
}
// 그 까닭으로 온 손님이 먼저 고르는 것들: 매운맛 손님은 매운 것, 포장 손님은 두 그릇 있는 것, 카페의 둘은 나눠 먹을 것
export const wishes = (kind, have) => have.filter(r => (kind === 'spicy' ? r.hot : kind === 'togo' ? G.state.stock[r.id] > 1 : kind === 'pair' && inCafe() && cuttable(r)));

// ───── 먹는 동안 ─────

// 음식을 받았을 때: 먹다가 할 일을 정한다. 매운 음식이면 불을 뿜고, 아니면 가끔 단무지를 찾는다.
export function startMeal(c) {
  const { hot } = recipeOf(c.order), { two } = guestsHere()?.[c.kind] || {};
  const fire = hot && Math.random() < (c.kind === 'spicy' ? 1 : hot > 1 ? 0.5 : 0.25);
  Object.assign(c, { ate: 0, plan: fire ? 'fire' : Math.random() < (two ? 0.7 : 0.4) ? 'radish' : null, react: null });
  if (two) scene('share', middle(c), 2.5);
  const tv = c.kind === 'solo' && stationOf('tv');
  if (tv) {
    // TV까지 들어오게 넓게 찍는다. TV가 멀면 손님이 들어오는 데까지만 TV 쪽을 담는다.
    const x = Math.max(c.x - 3, Math.min(c.x + 3, (c.x + tv.x) / 2)), y = Math.max(c.y - 2, (c.y - 1.6) / 2);
    scene('tv', { x, y, wide: true }, 2.5);
  }
}

const middle = ({ seat: { x, y, tx, ty } }) => ({ x: (x + tx) / 2, y: (y + ty) / 2 }); // 손님과 테이블 사이
const show = (c, kind, t, next) => { c.react = { kind, t, next }; };
// 먹는 손님을 dt만큼 움직인다. 부탁하기 시작했으면 true.
export function updateMeal(c, dt) {
  c.ate += dt;
  if (c.react && (c.react.t -= dt) <= 0) {
    const { kind, next } = c.react;
    c.react = null;
    if (next) show(c, next, SMILE_TIME);
    // 불을 뿜고 나면 물을 찾는다. 정수기가 없으면 잠깐 매워하고 만다.
    else if (kind === 'fire' && !ask(c, 'water')) show(c, 'hot', 3);
  }
  if (c.plan === 'fire' && c.ate >= FIRE_AT) {
    c.plan = null;
    show(c, 'fire', FIRE_TIME);
    emit('fire', { again: false });
    scene('fire', middle(c), 1);
  } else if (c.plan === 'radish' && c.ate >= RADISH_AT) {
    c.plan = null;
    ask(c, 'radish');
  }
  return c.state === 'ask';
}

// 부탁한다. 가져올 가구가 없으면 부탁하지 않는다(false). 커피는 기구를 다 치웠어도 부탁한다.
export function ask(c, request) {
  const { from, icon } = REQUESTS[request];
  if (from && from !== 'maker' && !sourceOf(request)) return false;
  Object.assign(c, { state: 'ask', back: c.state, left: c.t, t: 0, request, icon, claim: null, puffs: 0 });
  emit('ask', c);
  return true;
}
// 부탁을 끝내고 먹던 것을 마저 먹는다.
const settle = c => Object.assign(c, { state: 'eat', t: c.left, claim: null });

// 부탁하고 기다리는 손님과 서서 어묵을 먹는 손님을 dt만큼 움직인다.
export function updateCare(c, dt) {
  c.t += dt;
  if (c.state === 'nibble') {
    c.sticks = Math.min(c.wants, Math.floor(c.t / STICK_TIME));
    if (c.sticks >= c.wants) ask(c, 'bill');
  } else if (c.t > ASK_TIME) {
    // 끝내 못 들어준 부탁: 물 없이 참고 마저 먹는다. 어묵 손님은 알아서 돈을 두고 간다.
    if (c.request === 'bill') { payBill(c); leave(c); } else settle(c);
  } else if (c.request === 'water' && Math.floor(c.t / PUFF_EVERY) > c.puffs) {
    c.puffs++;
    emit('fire', { again: true });
  }
}

// 부탁을 들어준다. byHand: 플레이어가 누른 것(친구가 한 것과 구분한다). choice: 직접 고른 것(카페의 커피에 그린 그림의 단계, 옷가게의 색). pressed: 손님 대신 누른 가구. 들어줬으면 true.
export function help(c, byHand = false, choice, pressed) {
  if (c?.state !== 'ask') return false;
  const { request } = c;
  if (inCafe()) helpCafe(c, byHand, choice ?? firstArt(), pressed);
  else if (G.state.type === 'clothes') helpClothes(c, byHand, choice, pressed);
  else if (request === 'bill') {
    // 꼬치를 하나씩 세고 값을 받는다. 세는 동안 손님은 그 자리에 서 있다.
    for (let i = 1; i <= c.sticks; i++) G.world.floats.push({ kind: 'count', icon: 'skewer', n: i, x: c.x + (i - (c.sticks + 1) / 2) * 0.45, y: c.y - 0.5, t: -(i - 1) * COUNT_STEP });
    payBill(c, 1, c.sticks * COUNT_STEP);
    Object.assign(c, { state: 'pose', t: c.sticks * COUNT_STEP + 0.7, claim: null });
    if (byHand) bump('serve');
    scene('sticks', middle(c), (c.sticks - 0.4) * COUNT_STEP); // 마지막 꼬치를 세는 순간. 더 늦으면 받은 코인이 손님을 가린다
  } else {
    const wait = handOver(c, pressed || stationOf(REQUESTS[request].from), Math.max(2, Math.round(priceOf(recipeOf(c.order)) * ASK_TIP)), byHand);
    settle(c);
    // 물이 닿을 때까지는 아직 맵다.
    if (request === 'water' && wait) show(c, 'hot', wait, 'smile'); else show(c, 'smile', SMILE_TIME);
  }
  if (G.state.tut === LESSON_CARE && !G.visit) G.state.tut++;
  emit('help', { request, sticks: c.sticks });
  return true;
}

// 어묵값을 받는다. 받은 뒤에는 꼬치가 없다(두 번 받지 않게).
export function payBill(c, tip = 0, delay = 0) {
  const s = G.state, pay = c.sticks * EOMUK_PRICE + tip;
  s.coins += pay;
  s.stats.sold++;
  s.stats.earned += pay;
  bump('sell');
  bump('earn', pay);
  G.world.floats.push({ kind: 'coin', n: pay, x: c.x, y: c.y, t: -delay });
  c.wants = 0;
  addXp(1);
  completeGuest(c);
}
// 꾸미다가 어묵 통이 없어졌거나 가게를 옮길 때: 먹은 꼬치가 있으면 값을 낸다.
export const owesBill = c => c.wants > 0 && c.sticks > 0;

// ───── 건네기와 심부름(PC방도 같이 쓴다) ─────

// 부탁한 것을 건네고 pay코인을 받는다(0이면 하트만 뜬다). 직접 누르면(byHand) 가구(station)에서 손님에게 날아가고, 닿을 때 하트와 코인이 뜬다. 날아가는 시간(초)을 돌려준다.
export function handOver(c, station, pay, byHand) {
  const wait = station && byHand ? FLY_TIME : 0;
  if (wait) G.world.floats.push({ kind: 'fly', icon: c.icon, x: c.x, y: c.y, from: { x: station.x, y: station.y }, t: 0 });
  thank(c, pay, byHand, wait);
  return wait;
}
// 들어준 부탁의 값을 받는다. 하트와 코인은 wait초 뒤에 뜬다.
export function thank(c, pay, byHand, wait) {
  const s = G.state, { floats } = G.world;
  floats.push({ kind: 'heart', x: c.x - 0.5, y: c.y - 0.5, t: -wait });
  if (pay) floats.push({ kind: 'coin', n: pay, x: c.x + 0.4, y: c.y - 0.2, t: -wait });
  s.stats.requests++;
  s.stats.earned += pay;
  s.coins += pay;
  bump('earn', pay);
  if (byHand) bump('serve');
}

// 친구에게 심부름을 맡긴다. p.errand: 하는 일, p.target: 챙기는 손님의 id, p.carry: 물고 있는 것. 길이 없으면 false.
export function startErrand(p, target, errand, path) {
  if (!path) return false;
  Object.assign(p, { state: 'errand', errand, target: target.id, path, carry: null, act: null, meet: null, goUse: null });
  return true;
}
export const endErrand = (p, extra) => Object.assign(p, { state: 'idle', t: 0.6, path: [], errand: null, target: null, carry: null }, extra);
// (x, y) 옆의 빈 칸까지 가는 길. lanes: 피할 수 있으면 피해서 설 칸들
export function pathBeside(p, x, y, lanes = null) {
  const C = G.state.cols, open = blockGrid();
  x = Math.round(x); // 두 칸짜리 거울의 가운데에 선 손님은 칸 사이에 있다
  const to = grid => findPath(Math.round(p.x), Math.round(p.y), (tx, ty) => !grid[ty * C + tx] && Math.abs(tx - x) + Math.abs(ty - y) === 1, open);
  return (lanes && to(lanes)) || to(open);
}
// fetch(가지러 감) → bring(가져다주러 감). wanted: 아직 기다리는 손님인지, give: 다 가서 하는 일(이어서 할 일이 있으면 그 값을 돌려준다)
export function runFetch(p, speed, dt, { wanted, give, beside = pathBeside }) {
  const c = G.world.customers.find(o => o.id === p.target);
  if (!c || !wanted(c)) {
    if (c?.claim === p.id) c.claim = null;
    endErrand(p);
    return;
  }
  if (!stepAlong(p, speed, dt)) return;
  const path = p.errand === 'fetch' && beside(p, c.x, c.y);
  if (path) { Object.assign(p, { errand: 'bring', carry: c.icon, path }); return; }
  const next = give(c);
  if (wanted(c) && c.claim === p.id) c.claim = null; // 그사이 물건이 떨어져서 못 건넸으면, 채워진 뒤에 다시 누가 맡는다
  endErrand(p, { wag: 1.6, ...next });
}

const asking = c => c.state === 'ask' && G.world.pour?.id !== c.id && G.world.choosing !== c.id; // 플레이어가 라테를 붓거나 색을 고르고 있는 손님은 빼 둔다
// 부탁 하나를 맡는다. 다른 친구가 맡은 것은 건너뛴다. 맡았으면 true.
export function takeCare(p) {
  for (const c of G.world.customers) {
    if (!asking(c) || c.claim != null || c.t < (G.state.tut === LESSON_CARE || learning(c.request) || learningWear(c.request) ? LESSON_WAIT : REQUESTS[c.request].wait || HELP_AFTER)) continue;
    if (c.request === 'pet') { // 카페에서 찾는 친구가 스스로 손님 곁으로 간다
      if (c.want !== p.id) continue;
      help(c);
      return true;
    }
    const station = sourceOf(c.request), at = station || c;
    if (!station && REQUESTS[c.request].from && c.request !== 'coffee') continue; // 그사이 가구를 치웠다
    // 노래는 가져다주는 것이 아니라 악기 앞에 가서 연주한다.
    if (!startErrand(p, c, station && c.request !== 'song' ? 'fetch' : 'bring', pathBeside(p, at.x, at.y))) continue;
    c.claim = p.id;
    return true;
  }
  return false;
}
export const runCare = (p, speed, dt) => runFetch(p, speed, dt, { wanted: asking, give: c => help(c) });

// 부탁과 상관있는 가구를 눌렀을 때: 그것을 기다리는 손님이 있으면 챙기고, 없으면 하는 일을 알려 준다.
export function useStation(it) {
  const { role, note } = FURN[it.type];
  const c = G.world.customers.find(o => { const { from, by } = asking(o) ? REQUESTS[o.request] : {}; return asking(o) && ([from, by].includes(role) || (!from && o.seat.id === it.id)); }); // 곁에 서서 부탁하는 것(꼬치 세기, 포장, 수선, 거울)은 그 가구를 눌러도 된다
  if (!help(c, true, undefined, it)) emit('note', note);
}
// 처음 배우는 동안 부탁하는 손님이 있으면 보여 줄 글
export function careHint() {
  const c = G.world.customers.find(o => o.state === 'ask'); // 라테를 붓는 동안에도 글이 남아 있어야 가게가 움직이지 않는다
  return !c ? '' : c.request === 'pet' ? petHint(c) : REQUESTS[c.request].hint;
}

// ───── 가게 전체 ─────

export function tickCare(dt) {
  const w = G.world;
  if ((w.careT -= dt) > 0) return;
  w.careT = 2 + Math.random() * 3;
  // 가게에 깔리는 소리: 화구가 지글거리거나, 누가 면을 후루룩 먹는다.
  if (Math.random() < 0.5 && w.customers.some(c => c.state === 'eat' && !c.react && recipeOf(c.order).noodle)) emit('slurp');
  else if (stoves().some(st => cookState(st) === 'cooking')) emit('sizzle');
  const pan = stationOf('pan');
  if (pan && panFull()) scene('pan', { x: pan.x + 0.5, y: pan.y }, 0.5);
}

// ───── 장면 앨범 ─────

// 처음 보는 장면이면 delay초 뒤에 그 자리(at: { x, y, wide 넓게 찍는지 })를 찍게 한다(찍는 것은 main.js). 사진만 없는 장면도 다시 찍는다. 구경하거나 꾸미는 동안에는 찍지 않는다.
export function scene(id, at, delay = 0) {
  const { shots } = G.world;
  if (G.visit || G.edit || shots.some(s => s.id === id) || (G.state.album.includes(id) && hasPhoto(id))) return;
  shots.push({ id, at, t: -delay });
}
// 사진을 찍은 장면을 앨범에 적는다. 처음이면 도장을 준다.
export function keepScene(id) {
  const s = G.state;
  if (s.album.includes(id)) return;
  s.album.push(id);
  s.stamps += SCENE_STAMPS;
  emit('scene', id);
}
