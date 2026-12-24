// PC방: 손님을 자리에 앉히고, 이용하다가 하는 부탁을 들어주고, 먹고 간 자리를 치운다. 다른 가게의 손님은 game.js가 움직인다.
// 음식 만들기는 다른 가게와 같다(라면 조리기 = stove, game.js의 '요리'). 만들어 둔 음식(stock)을 손님이 자리에서 시킨다.
// 손님의 흐름: pc_wait(문 안쪽에서 자리를 기다림) → in(자리로 걸어감) → pc_use(이용 중) ⇄ pc_request(부탁하고 기다림) → out
//   purpose: 온 까닭(PC_PURPOSES), hearts: 채운 하트, goodSeat: 앉고 싶던 자리에 앉았는지, plan: 기다리는 동안 앉고 싶은 자리(pcPlan)
//   used·useT: 이용한 시간과 다 쓰는 시간(초), asks: used가 이만큼 되면 부탁하는 때의 목록
//   request·icon·taps: 지금 하는 부탁(PC_REQUESTS)과 말풍선 그림, 멈춘 컴퓨터를 두드린 횟수. food: 시키는 음식의 id, order: 받은 음식의 id
//   mate: 같이 온 손님의 생김새(둘이 온 손님), headset: 헤드셋을 쓴 때, sulk: 시무룩한 표시가 남은 시간, react: 보이고 있는 반응 { kind, t }
//   got: 책상에 놓인 것 { icon, at(닿는 때), mess(나간 뒤에 남는 것의 그림), hot(따뜻한 음식인지) }
// world.mess: 치울 자리 [{ id: PC석의 id, icon, t: 남은 뒤 지난 시간 }]. 치울 때까지 다음 손님이 못 앉는다. 저장하지 않는다.
// 사람이 손대지 않아도 친구가 손님을 빈자리로 데려다주고, 부탁을 들어주고, 자리를 치운다. 직접 하면 더 빠르고, 앉고 싶은 자리에 앉힐 수 있다.
import {
  G, WALK_SPEED, emit, fail, findPath, blockGrid, stepAlong, pcSeats, patience, leave, addXp, completeGuest, becomeRegular,
  allRecipes, recipeOf, priceOf, itemById, stoves, josa,
} from './game.js';
import {
  FURN, PC_USE_TIME, PC_FIRST_TIME, PC_REQUEST_TIME, PC_REQUEST_BONUS, PC_BASE_PRICE, PC_HEARTS, PC_FIX_TAPS, PC_STOCK_MAX, PC_ORDER_N, PC_ORDER_COST,
  PC_SEATS, PC_REQUEST_XP, PC_CLEAN_TIP, PC_FOOD_PULL, PC_PURPOSES, PC_REQUESTS, pcSuits,
} from './data.js';
import { CUSTOMER_LOOKS } from './sprites.js';
import { bump } from './daily.js';

export const PC_FLY = 0.45; // 부탁한 것이 선반에서 손님에게 날아가는 시간(초)
export const PC_EAT = 7; // 받은 음식을 먹는 모습이 보이는 시간(초)
const GUIDE_AFTER = 5; // 이만큼 기다린 손님은 친구가 빈자리로 데려다준다(초)
const HELP_AFTER = 2; // 부탁한 지 이만큼 지나면 친구가 들어주러 간다(초). 그 전은 직접 누를 틈이다
const CLEAN_AFTER = 4; // 이만큼 어질러져 있는 자리는 친구가 치우러 간다(초)
const PLAN_EVERY = 0.3; // 기다리는 손님이 앉고 싶은 자리를 다시 고르는 간격(초)
// 첫 안내(state.tut): 30 앉히기, 31 부탁 들어주기, 32 멈춘 컴퓨터 고치기, 33 이용료 받기, 34 자리 늘리기,
// 35 라면 끓이기, 36 꺼내기, 37 가져다주기, 38 자리 치우기, 39 끝. (35가 끝이던 2.1.0의 가게는 라면부터 이어서 배운다)
// 고치기까지 해 보는 동안(learning)과, 라면을 가져다주고 치우는 것을 배우는 동안에는 친구가 조금 더 기다렸다가 나선다.
export const LESSON_SEAT = 30, LESSON_END = 39;
const LESSON_HELP = 31, LESSON_FIX = 32, LESSON_PAY = 33, LESSON_GROW = 34, LESSON_COOK = 35, LESSON_TAKE = 36, LESSON_FOOD = 37, LESSON_CLEAN = 38;
const learning = () => G.state.tut >= LESSON_SEAT && G.state.tut < LESSON_PAY;

const rand = n => Math.floor(Math.random() * n);
const pick = list => list[rand(list.length)];
const isPair = purpose => PC_PURPOSES[purpose].likes === 'pair';
// 둘이 온 손님은 커플 PC석에만 앉고, 혼자 온 손님은 커플 PC석에 앉지 않는다.
const fits = (purpose, seat) => isPair(purpose) === (seat.kind === 'pair');

// ───── 자리 ─────

export const pcGuest = () => G.world.customers.find(c => c.state === 'pc_wait') || null; // 자리를 기다리는 손님(한 번에 한 명)
export const messAt = id => G.world.mess.find(m => m.id === id) || null;
// 앉을 수 있는 자리: 쓰는 사람이 없고 치워져 있는 자리
export function pcFree() {
  const taken = new Set(G.world.customers.filter(c => c.seat && c.state !== 'out' && c.state !== 'gone').map(c => c.seat.id));
  return pcSeats().filter(s => !taken.has(s.id) && !messAt(s.id));
}

// 걸어 다니는 길. 의자가 있는 칸은 앉은 손님과 겹치므로 되도록 피해서 다닌다.
export function pcLanes() {
  const grid = blockGrid();
  for (const s of pcSeats()) grid[s.y * G.state.cols + s.x] = 1;
  return grid;
}
// 문 밖(y가 -1)에서 들어오는 중이면 문 앞 칸부터 걷고, 칸 사이를 걷던 중이면 마지막 칸까지 마저 걷는다. 길이 없으면 null.
function walkTo(c, x, y) {
  const from = { x: Math.round(c.x), y: Math.max(0, Math.round(c.y)) }, goal = (gx, gy) => gx === x && gy === y;
  const path = findPath(from.x, from.y, goal, pcLanes()) || findPath(from.x, from.y, goal);
  return path && (c.y < 0 ? [from, ...path] : path.length ? path : [{ x, y }]);
}
// 자리를 기다리며 서는 칸: 말풍선이 문을 가리지 않게 안쪽에 선다. 바로 아래에 PC석이 있으면 그 말풍선에 가려서 피한다. 다 막혔으면 문 앞에 선다.
function waitSpot() {
  const { door, cols, rows } = G.state, lanes = pcLanes(), seats = pcSeats();
  return [[door, 2], [door - 1, 1], [door + 1, 1], [door, 1], [door - 1, 2], [door + 1, 2]]
    .find(([x, y]) => x >= 0 && x < cols && y < rows && !lanes[y * cols + x] && !seats.some(s => s.tx === x && s.ty === y + 1)
      && walkTo({ x: door, y: 0 }, x, y)?.length <= 3) || [door, 0];
}

// 손님이 앉고 싶은 자리. 좋아하는 자리가 비어 있으면 그 자리들이고(picky), 없으면 빈자리 아무 데나 좋다.
// good: 앉히면 하트를 받는 빈자리들, best: 그 가운데 이용료가 가장 비싼 자리(같으면 가까운 자리). 갈 수 있는 자리가 없으면 null.
export function pcPlan(c) {
  const free = pcFree().filter(s => fits(c.purpose, s) && walkTo(c, s.x, s.y)), liked = free.filter(s => pcSuits(c.purpose, s.kind));
  const good = liked.length ? liked : free, far = s => Math.abs(s.x - c.x) + Math.abs(s.y - c.y);
  const [best = null] = [...good].sort((a, b) => PC_SEATS[b.kind].price - PC_SEATS[a.kind].price || far(a) - far(b));
  return { good, best, picky: liked.length > 0 };
}

// 기다리는 손님을 그 자리에 앉힌다. dropped: 끌어다 놓아서 걷지 않고 바로 앉는다. 앉혔으면 true.
export function pcSit(c, seatId, dropped = false) {
  if (c?.state !== 'pc_wait') return false;
  const seat = pcFree().find(s => s.id === seatId);
  if (!seat) return false;
  if (!fits(c.purpose, seat)) return fail(isPair(c.purpose) ? '둘이 온 손님은 커플 PC석에 앉아요' : '커플 PC석은 둘이 온 손님 자리예요');
  const path = walkTo(c, seat.x, seat.y);
  if (!path) return fail('그 자리로 가는 길이 막혀 있어요');
  const goodSeat = pcPlan(c).good.some(s => s.id === seat.id), { time, asks } = PC_PURPOSES[c.purpose];
  const useT = learning() ? PC_FIRST_TIME : PC_USE_TIME + time + rand(7);
  Object.assign(c, {
    seat, path, state: 'in', t: 0, claim: null, plan: null, goodSeat, hearts: goodSeat ? 1 : 0, used: 0, useT, asks: asks.map(k => k * useT),
  });
  if (dropped) Object.assign(c, { x: seat.x, y: seat.y, path: [] });
  if (goodSeat) G.world.floats.push({ kind: 'heart', x: c.x, y: c.y - 0.6, t: 0 });
  if (G.state.tut === LESSON_SEAT) G.state.tut = LESSON_HELP;
  emit('pcSit', c);
  return true;
}

// 꾸미는 중이거나 구경 중에는 앉혀 줄 사람이 없으니 알아서 앉는다.
export function pcSeatSelf() {
  const c = pcGuest(), best = c && pcPlan(c).best;
  if (best) pcSit(c, best.id);
}

// ───── 손님 ─────

// 문으로 들어오는 새 손님. 기다리는 손님이 있거나 앉을 자리가 없으면 null.
export function newPcGuest() {
  const w = G.world, { door } = G.state;
  if (pcGuest()) return null;
  const free = pcFree().filter(s => walkTo({ x: door, y: 0 }, s.x, s.y));
  const purposes = Object.keys(PC_PURPOSES).filter(p => free.some(s => fits(p, s)));
  if (!purposes.length) return null;
  const purpose = pick(purposes), look = rand(CUSTOMER_LOOKS), c = { x: door, y: -1 };
  return Object.assign(c, {
    id: w.nextCid++, look, mate: isPair(purpose) ? (look + 1 + rand(CUSTOMER_LOOKS - 1)) % CUSTOMER_LOOKS : null,
    path: walkTo(c, ...waitSpot()), state: 'pc_wait', pc: true, purpose, seat: null, plan: null, planT: 0, hearts: 0,
    t: 0, dir: -1, up: false, walk: 0, claim: null, sulk: 0, food: null, order: null, react: null,
  });
}
// 가구를 옮긴 뒤 기다리던 손님을 다시 세운다.
export const pcRestand = c => { c.path = walkTo(c, ...waitSpot()) || []; };

const stationOf = from => G.state.items.find(it => (from === 'cook' ? it.type === 'stove' : from === 'desk' ? FURN[it.type].pcDesk : FURN[it.type].pcService === from));
const stocked = from => Object.hasOwn(PC_ORDER_COST, from); // 채워 두는 것(간식, 음료)
export const pcEmpty = it => stocked(FURN[it.type].pcService) && !(G.state.pcStock[FURN[it.type].pcService] > 0);
// 손님이 시킬 수 있는 음식: 만들어 둔 것 가운데 다른 손님이 이미 시킨 몫을 뺀 것
const menu = () => allRecipes().filter(r => G.state.stock[r.id] > G.world.customers.filter(c => c.food === r.id).length);
// 먹을 것이 하나도 없고 끓이는 것도 없으면 조리기 위에 말풍선을 띄워 알려 준다(render.js). 앉히기부터 배우는 동안에는 띄우지 않는다.
export function pcHungry() {
  if (G.state.tut < LESSON_COOK) return false;
  for (const it of G.state.items) if (it.type === 'stove' && it.cook) return false;
  for (const id in G.state.stock) if (G.state.stock[id] > 0) return false;
  return true;
}

// 부탁한다. 들어줄 수 없는 것(가구나 재고가 없는 것, 이미 쓴 헤드셋)은 부탁하지 않는다. 음식은 한 번만 시킨다.
function ask(c) {
  const { tut, pcStock } = G.state, dishes = c.order || !stationOf('cook') ? [] : menu(); // 예전 앱에서 온 초대장의 PC방에는 조리기가 없다
  const can = PC_PURPOSES[c.purpose].wants.filter(kind => {
    const { from } = PC_REQUESTS[kind];
    return kind !== c.last && (!from || (stationOf(from) && (!stocked(from) || pcStock[from] > 0) && !(kind === 'headset' && c.headset)));
  });
  // 다시 찾아온 손님은 지난번에 먹은 것을 또 찾는다.
  const again = c.specialRequest?.kind === 'favorite' && dishes.find(r => r.id === c.specialRequest.target);
  const lesson = tut === LESSON_HELP ? can.find(kind => kind !== 'fix') : tut === LESSON_FIX ? 'fix' : null;
  const hungry = dishes.length && (again || tut === LESSON_FOOD || !can.length || Math.random() < PC_FOOD_PULL);
  const kind = lesson || (hungry ? 'food' : pick(can));
  if (!kind) return;
  const dish = kind === 'food' ? again || pick(dishes) : null;
  Object.assign(c, { state: 'pc_request', t: 0, request: kind, last: kind, icon: dish ? dish.icon : pick(PC_REQUESTS[kind].icons), food: dish?.id ?? null, taps: 0, react: null });
  emit('pcAsk', c);
}

// 하던 부탁을 끝낸다(들어줬거나, 못 들어줘서 접거나).
export const pcSettle = c => { Object.assign(c, { state: 'pc_use', claim: null, food: null }); };

// 부탁을 들어준다. byHand: 플레이어가 누른 것. 멈춘 컴퓨터는 PC_FIX_TAPS번 눌러야 고쳐진다(친구는 한 번에 고친다). 들어줬으면 true.
export function pcHelp(c, byHand = false) {
  if (c?.state !== 'pc_request') return false;
  const s = G.state, w = G.world, { from } = PC_REQUESTS[c.request], dish = c.food && recipeOf(c.food);
  if (!from && byHand && ++c.taps < PC_FIX_TAPS) { emit('pcTap', c); return false; }
  if (stocked(from)) {
    if (!(s.pcStock[from] > 0)) return fail(from === 'snack' ? '간식이 떨어졌어요. 간식 선반을 눌러 채워 주세요' : '음료가 떨어졌어요. 음료 냉장고를 눌러 채워 주세요');
    s.pcStock[from]--;
  }
  if (dish) {
    if (!(s.stock[dish.id] > 0)) return fail(`${josa(dish.name, '이', '가')} 떨어졌어요. 라면 조리기를 눌러 만들어 주세요`);
    s.stock[dish.id]--;
  }
  // 직접 누르면 부탁한 것이 선반에서 손님에게 날아가고, 닿을 때 하트와 코인이 뜬다. 친구는 물어다 준다.
  const station = from && byHand && stationOf(from), wait = station ? PC_FLY : 0, pay = dish ? priceOf(dish) : PC_REQUEST_BONUS;
  if (station) w.floats.push({ kind: 'fly', icon: c.icon, x: c.x, y: c.y, from: { x: station.x, y: station.y }, t: 0 });
  w.floats.push({ kind: 'heart', x: c.x - 0.5, y: c.y - 0.5, t: -wait }, { kind: 'coin', n: pay, x: c.x + 0.4, y: c.y - 0.2, t: -wait });
  if (dish) c.order = dish.id;
  if (dish || stocked(from)) c.got = { icon: c.icon, at: w.time + wait, mess: c.order ? 'mess_food' : `mess_${c.request}`, hot: !!dish };
  if (dish && c.specialRequest?.target === dish.id) c.specialMatched = true;
  if (c.request === 'headset') c.headset = w.time + wait;
  c.hearts = Math.min(PC_HEARTS, c.hearts + 1);
  pcSettle(c);
  s.stats.requests++;
  s.stats.earned += pay;
  s.coins += pay;
  bump('pcRequest');
  bump('earn', pay);
  if (byHand) bump('serve');
  addXp(PC_REQUEST_XP);
  if (s.tut === LESSON_HELP || s.tut === LESSON_FIX) s.tut++;
  else if (dish && s.tut >= LESSON_COOK && s.tut <= LESSON_FOOD) s.tut = LESSON_CLEAN;
  emit('pcHelp', c);
  return true;
}

// 이용료를 받는다. 하트를 다 채운 손님은 팁을 주고 단골이 된다.
export function pcPay(c) {
  const s = G.state, seat = PC_SEATS[c.seat.kind], base = PC_BASE_PRICE + seat.price, happy = c.hearts >= PC_HEARTS;
  const price = base + (happy ? Math.round(base * 0.25) : 0);
  s.coins += price;
  s.stats.sold++;
  s.stats.earned += price;
  bump('pcSell');
  bump('sell');
  bump('earn', price);
  if (happy) { s.stats.happy++; bump('pcHappy'); }
  G.world.floats.push({ kind: 'coin', n: price, x: c.x, y: c.y, t: 0 });
  emit('sale');
  addXp(seat.xp);
  completeGuest(c);
  if (happy) becomeRegular(c);
  if (s.tut === LESSON_PAY || s.tut === LESSON_GROW) s.tut++;
}

export function updatePc(c, dt) {
  const w = G.world;
  c.sulk = Math.max(0, c.sulk - dt);
  if (c.react && (c.react.t -= dt) <= 0) c.react = null;
  if (c.state === 'pc_wait') {
    if ((c.planT -= dt) <= 0) { c.planT = PLAN_EVERY; c.plan = pcPlan(c); }
    if (!stepAlong(c, WALK_SPEED, dt) || w.pcHeld?.id === c.id) return; // 들고 있는 동안에는 기다린 것으로 치지 않는다
    c.up = false;
    c.t += dt;
    if (c.t > patience()) { c.sad = true; emit('miss'); leave(c); }
  } else if (c.state === 'in') {
    if (!stepAlong(c, WALK_SPEED, dt)) return;
    c.state = 'pc_use';
    if (c.seat.tx !== c.seat.x) c.dir = c.seat.tx > c.seat.x ? 1 : -1;
    c.up = c.seat.ty < c.seat.y;
  } else if (c.state === 'pc_use') {
    c.used += dt;
    if (c.used >= c.asks[0]) { c.asks.shift(); ask(c); } else if (c.used >= c.useT) {
      pcPay(c);
      if (c.got) w.mess.push({ id: c.seat.id, icon: c.got.mess, t: 0 });
      leave(c);
    }
  } else if (c.state === 'pc_request') {
    c.t += dt;
    // 못 들어준 부탁은 접고 하던 것을 마저 한다.
    if (c.t > PC_REQUEST_TIME) { pcSettle(c); c.sulk = 2; emit('miss'); }
  } else if (stepAlong(c, WALK_SPEED, dt)) c.state = 'gone';
}

// ───── 자리 치우기 ─────

// 먹고 간 자리를 치운다. 직접 치우면(byHand) 코인을 조금 받는다. 치웠으면 true.
export function pcClean(id, byHand = false) {
  const s = G.state, w = G.world, it = messAt(id) && itemById(id);
  if (!it) return false;
  w.mess = w.mess.filter(m => m.id !== id);
  w.floats.push({ kind: 'spark', x: it.x, y: it.y + 0.4, t: 0 });
  if (byHand) {
    s.coins += PC_CLEAN_TIP;
    s.stats.earned += PC_CLEAN_TIP;
    bump('earn', PC_CLEAN_TIP);
    w.floats.push({ kind: 'coin', n: PC_CLEAN_TIP, x: it.x, y: it.y, t: 0 });
  }
  if (s.tut === LESSON_CLEAN) s.tut = LESSON_END;
  emit('pcClean', { byHand });
  return true;
}

// ───── 가게 전체 ─────

// 손님의 반응: 온 까닭마다 가끔 보이는 모습(그림은 render.js). 장사에는 아무 영향이 없다.
const REACTIONS = { game: ['win', 'win', 'lose'], video: ['lol'], work: ['idea'], pair: ['lol', 'heart'], quick: [] };
const REACT_TIME = { win: 2, lose: 2.6, lol: 2, idea: 2, heart: 1.2 };

export function tickPc(dt) {
  const w = G.world, { tut } = G.state;
  for (const m of w.mess) m.t += dt;
  if (w.mess.some(m => !itemById(m.id))) w.mess = w.mess.filter(m => itemById(m.id)); // 치우기 전에 팔거나 보관한 자리
  // 라면 배우기는 가게 모습을 보고 나아간다. 먼저 끓여 두었거나 그사이 다 팔렸어도 안내가 맞는다.
  if (tut >= LESSON_COOK && tut <= LESSON_FOOD) {
    G.state.tut = w.customers.some(c => c.food) || menu().length ? LESSON_FOOD : stoves().some(st => st.cook) ? LESSON_TAKE : LESSON_COOK;
  }
  w.reactCd -= dt;
  w.typeCd -= dt;
  if (G.edit || (w.reactCd > 0 && w.typeCd > 0)) return;
  const using = w.customers.filter(c => c.state === 'pc_use');
  if (w.typeCd <= 0) {
    // 키보드 소리: 쓰는 사람이 많을수록 자주 난다.
    w.typeCd = (2 + Math.random() * 3) / Math.sqrt(Math.max(1, Math.min(6, using.length)));
    if (using.length) emit('pcType');
  }
  if (w.reactCd <= 0) {
    w.reactCd = 4 + Math.random() * 4;
    const c = pick(using.filter(c => REACTIONS[c.purpose].length && !(c.got?.hot && w.time - c.got.at < PC_EAT)));
    if (!c) return;
    const kind = pick(REACTIONS[c.purpose]);
    c.react = { kind, t: REACT_TIME[kind] };
    if (kind === 'heart') w.floats.push({ kind: 'heart', x: c.x, y: c.y - 0.6, t: 0 });
  }
}

// ───── 재고 ─────

// 간식이나 음료를 PC_ORDER_N개 채운다. 채운 개수, 못 채웠으면 0.
export function pcOrder(kind) {
  const s = G.state, stock = s.pcStock[kind], cost = PC_ORDER_COST[kind];
  if (!stationOf(kind)) return fail('먼저 필요한 가구를 놓아 주세요') || 0;
  if (stock >= PC_STOCK_MAX) return fail('재고가 가득 찼어요') || 0;
  if (s.coins < cost) return fail('코인이 모자라요') || 0;
  const n = Math.min(PC_ORDER_N, PC_STOCK_MAX - stock);
  s.coins -= cost;
  s.pcStock[kind] = stock + n;
  emit('pcStock', { kind, n, cost });
  return n;
}

// 관리 데스크, 간식 선반, 음료 냉장고를 눌렀을 때: 비어 있으면 채우고, 거기서 가져올 부탁이 있으면 들어준다. 할 일이 없으면 false.
export function pcUseStation(it) {
  const f = FURN[it.type], from = f.pcDesk ? 'desk' : f.pcService, empty = pcEmpty(it);
  if (empty && !pcOrder(from)) return true; // 못 채운 까닭은 pcOrder가 알려 준다
  const c = G.world.customers.find(c => c.state === 'pc_request' && PC_REQUESTS[c.request].from === from);
  if (c) pcHelp(c, true);
  return empty || !!c;
}

// ───── 동물 친구의 심부름 ─────
// p.errand: guide 손님을 자리로 데려다주러 감, fetch 가지러 감(다음은 bring), bring 가져다주러 감, clean 치우러 감
// p.target: 챙기는 손님의 id(clean이면 치울 PC석의 id), p.carry: 물고 있는 것

// (x, y) 옆의 빈 칸까지 가는 길. 되도록 의자가 없는 칸에 선다.
function pathBeside(p, x, y) {
  const C = G.state.cols, open = blockGrid(), lanes = pcLanes();
  const to = grid => findPath(Math.round(p.x), Math.round(p.y), (tx, ty) => !grid[ty * C + tx] && Math.abs(tx - x) + Math.abs(ty - y) === 1, open);
  return to(lanes) || to(open);
}

// 할 일을 하나 맡는다: 기다리는 손님, 부탁, 치울 자리 차례로 본다. 다른 친구가 맡은 것은 건너뛴다. 맡았으면 true.
export function takeErrand(p) {
  const w = G.world, guest = pcGuest(), { tut, pcStock, stock } = G.state;
  const start = (target, errand, path) => {
    if (!path) return false;
    Object.assign(p, { state: 'errand', errand, target: target.id, path, carry: null, act: null, meet: null, goUse: null });
    return true;
  };
  const care = (c, errand, path) => { if (!start(c, errand, path)) return false; c.claim = p.id; return true; };
  if (guest && guest.claim == null && w.pcHeld?.id !== guest.id && guest.t > (tut === LESSON_SEAT ? 25 : GUIDE_AFTER)
    && guest.plan?.best && care(guest, 'guide', pathBeside(p, Math.round(guest.x), Math.round(guest.y)))) return true;
  for (const c of w.customers) {
    if (c.state !== 'pc_request' || c.claim != null || c.t < (learning() || (c.food && tut === LESSON_FOOD) ? 12 : HELP_AFTER)) continue;
    const { from } = PC_REQUESTS[c.request], station = from && stationOf(from);
    if (from && (!station || (stocked(from) && !(pcStock[from] > 0)) || (c.food && !(stock[c.food] > 0)))) continue;
    if (station ? care(c, 'fetch', pathBeside(p, station.x, station.y)) : care(c, 'bring', pathBeside(p, c.x, c.y))) return true;
  }
  // 앉을 자리가 없어서 손님이 서 있으면 바로 치운다.
  const wait = tut === LESSON_CLEAN ? 15 : guest?.plan && !guest.plan.best ? 1 : CLEAN_AFTER;
  for (const m of w.mess) {
    if (m.t < wait || w.pets.some(q => q.errand === 'clean' && q.target === m.id)) continue;
    const seat = pcSeats().find(s => s.id === m.id);
    if (seat && start(m, 'clean', pathBeside(p, seat.x, seat.y))) return true;
  }
  return false;
}

export function updateErrand(p, speed, dt) {
  const w = G.world, rest = { state: 'idle', t: 0.6, path: [], errand: null, target: null, carry: null };
  if (p.errand === 'clean') {
    if (messAt(p.target) && !stepAlong(p, speed, dt)) return;
    const done = pcClean(p.target);
    Object.assign(p, rest, done && { wag: 1.6 });
    return;
  }
  const c = w.customers.find(o => o.id === p.target);
  const wanted = c && (p.errand === 'guide' ? c.state === 'pc_wait' && w.pcHeld?.id !== c.id : c.state === 'pc_request');
  if (!wanted) {
    if (c?.claim === p.id) c.claim = null;
    Object.assign(p, rest);
    return;
  }
  if (!stepAlong(p, speed, dt)) return;
  if (p.errand === 'guide') {
    // 친구는 앉고 싶은 자리까지는 모르고, 갈 수 있는 빈자리로 데려다준다. 앉으러 가는 손님을 뒤따라간다.
    const seat = pick(pcFree().filter(s => fits(c.purpose, s) && walkTo(c, s.x, s.y)));
    c.claim = null;
    Object.assign(p, rest, { wag: 1.6 });
    if (seat && pcSit(c, seat.id)) Object.assign(p, { state: 'walk', path: pathBeside(p, seat.x, seat.y) || [] });
    return;
  }
  const path = p.errand === 'fetch' && pathBeside(p, c.x, c.y);
  if (path) { Object.assign(p, { errand: 'bring', carry: c.icon, path }); return; }
  pcHelp(c);
  Object.assign(p, rest, { wag: 1.6 });
}

// ───── 첫 안내 ─────

const CLEAN_HINT = '그릇이 남은 자리를 눌러 치워 주세요';
export function pcHint() {
  const { customers, mess } = G.world, asking = customers.find(c => c.state === 'pc_request');
  // 쓰는 사람은 없고 치울 자리만 남았으면, 무엇을 배우는 중이든 치우는 것이 먼저다(치워야 손님이 앉는다).
  if (G.state.tut < LESSON_END && mess.length && !customers.some(c => c.seat)) return CLEAN_HINT;
  switch (G.state.tut) {
    case LESSON_SEAT: return pcGuest() ? '손님이 왔어요! 반짝이는 자리를 눌러 앉혀 주세요' : '문을 열었어요. 곧 첫 손님이 와요';
    case LESSON_HELP:
    case LESSON_FIX: return asking ? PC_REQUESTS[asking.request].hint
      : G.state.tut === LESSON_HELP ? '손님이 컴퓨터를 써요. 곧 말풍선이 떠요' : '하트 두 개를 채우면 팁을 주는 단골이 돼요';
    case LESSON_PAY: return '초록 막대가 다 차면 이용료를 내고 가요';
    case LESSON_GROW: return '꾸미기에서 PC석을 늘려 손님을 더 받아 보세요';
    case LESSON_COOK: return stoves().length ? '라면 조리기를 눌러 라면을 끓여 보세요' : '꾸미기에서 라면 조리기를 놓아 보세요';
    case LESSON_TAKE: return '다 끓으면 조리기를 눌러 꺼내요';
    case LESSON_FOOD: return asking?.food ? PC_REQUESTS.food.hint : '이제 배고픈 손님이 음식을 시켜요';
    case LESSON_CLEAN: return mess.length ? CLEAN_HINT : '먹고 간 자리에는 빈 그릇이 남아요';
    default: return '';
  }
}
