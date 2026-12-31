// 3호점 옷가게(2.7.0)의 손님과 우리 친구의 패션쇼. 온 까닭(data.js의 GUESTS.clothes)마다 들르는 곳이 다르고, 산 옷을 입은 채로 나간다.
// 만들고 건네는 일(serve)은 game.js가, 부탁을 맡고 가져다주는 일은 care.js가 한다. 여기서는 그 사이의 일을 한다.
//   손님의 흐름: in(걸어 들어옴) → act(browse 옷걸이 뒤적이기, gaze 마네킹 보기) → wait(시키고 기다림) 또는 ask(골라 주기)
//     → go(탈의실로) → fit(안에서 갈아입음, 가끔 ask 큰 치수) → act(reveal 커튼이 열림) → go(거울로) → act(look) → ask(어울려요? 모자, 구두, 강아지 옷) → act(twirl 빙글) → out
//     탈의실을 안 쓰는 옷은 그 자리에서 걸친다(dress). 선물은 포장대로(ask → wrap), 수선은 수선대로(ask → sew → admire) 간다.
//   c: kind 온 까닭, seat 서 있거나 가고 있는 곳 { id 가구, x, y 칸, tx, ty 그 가구 쪽, dx 두 칸짜리 거울의 가운데로 반 칸 }, goal 그곳에서 할 일
//      act·len·t 하고 있는 일과 걸리는 시간과 지난 시간(초), order·tint 고른 옷과 색, unpaid 받았고 값은 아직 안 냈는지, outfit 입고 있는 것(sprites-wear.js의 dressed), room 들어간 탈의실의 id
//      choices 골라 주기의 세 가지 색, fav 좋아하는 색을 입었는지, knew 그 색을 플레이어가 맞혔는지, more 가져다준 것(hat, shoe, dog), box 리본 묶은 상자를 안았는지, held 산 것을 손에 들고 나가는지, missed 못 들어준 부탁 수, side 거울 앞에서 부탁하는 말풍선이 뜨는 쪽
//      dog 데려온 강아지 { species, wear, x, y, path, dir, walk, at 주인이 있던 칸 }, pal 둘이 온 손님의 짝(또 하나의 손님, 소파에 앉아 있으면 state가 'with'), host 그 짝을 데려온 손님
//   world: choosing 골라 주는 중인 손님의 id, party 박수 { by, from, until }, runway 패션쇼 { pet, cells, step, t }, runwayT 다음 쇼까지 남은 시간, sold 최근에 입고 나간 사람들 { look, outfit, dog }
// 가만히 두어도 친구가 부탁을 들어준다. 못 들어줘도 손님은 하던 것을 마저 하고 나간다. 잃는 것은 팁뿐이다. 부탁을 들어줘도 경험치는 안 준다(레벨이 너무 빨리 오른다).
import {
  G, WALK_SPEED, emit, level, findPath, blockGrid, stepAlong, leave, pay, completeGuest, faceTable, freshLook, facesHere, guestBook, patience, rackSeats,
  allRecipes, recipeOf, priceOf, displayed, itemById, petById, rugAt, addLove, rejoice, nearestFree,
} from './game.js';
import {
  FURN, PETS, GUESTS, GARMENTS, GOWN_LOOKS, GUEST_TINTS, REQUESTS, ASK_TIME, DISPLAY_PULL, CLOTHES_TIME, BROWSE_AGAIN, CLOTHES_CARE_TIP, FAVORITE_TIP, FAVORITE_PULL, SIZE_CHANCE, MIRROR_CHANCE, MIRROR_ASKS,
  RUNWAY_FIRST, RUNWAY_EVERY, RUNWAY_TIP, PATS_PER_DAY, mendFee, dayKey, widthOf,
} from './data.js';
import { stationOf, sourceOf, ask, handOver, thank, scene } from './care.js';
import { playing } from './play.js';
import { madeId } from './mix.js';
import { bump } from './daily.js';

// 첫 안내(state.tut): 25 옷 만들기, 26 꺼내기, 27 마네킹에 입히기, 28 색 골라 주기, 29 박수 치기, 5 끝. 이미 키우던 옷가게(4)는 첫 부탁이 뜰 때 한 번만 알려 준다(care.js).
export const LESSON_DOLL = 27, LESSON_PICK = 28;
const LESSON_WOW = 29, LESSON_END = 5;
const lesson = () => (G.state.tut === LESSON_PICK ? 'pick' : G.state.tut === LESSON_WOW ? 'wow' : null);
// 그 부탁을 지금 배우는 중인지. 그동안에는 친구가 더 기다렸다가 나선다.
export const learningWear = request => lesson() === request;

const T = CLOTHES_TIME;
const ROOM_WAIT = 5, RETRY = 0.4; // 탈의실이 비기를 이만큼 기다리다가 그 자리에서 입는다. 다시 찾아보는 간격(초)
const PAL_WAIT = 12; // 같은 옷을 하나 더 사려는 짝이, 그 옷이 다 팔렸을 때 기다려 보는 시간(초)
const CLAP_TIME = 2, CLAP_NEAR = 4.5; // 박수 치는 시간(초), 박수가 나오는 거리(칸)
const SHOW_OFF = 2.1; // 빙글 돌고 두 팔을 드는 때(초). 이때 장면을 찍는다
const DOGS = Object.keys(PETS).filter(id => !PETS[id].cat);
const FACING = ['browse', 'gaze', 'look']; // 그 가구 쪽을 보고 하는 일. 나머지는 앞을 본다

const rand = n => Math.floor(Math.random() * n);
const pick = list => list[rand(list.length)];
const cell = v => Math.max(0, Math.round(v));
const weighted = pairs => { let k = Math.random() * pairs.reduce((sum, [, n]) => sum + n, 0); return pairs.find(([, n]) => (k -= n) < 0)?.[0]; };
const byRole = role => G.state.items.filter(it => FURN[it.type].role === role);
const spark = (c, y = 0.5) => G.world.floats.push({ kind: 'spark', x: c.x, y: c.y - y, t: 0 });
const sound = (what, more) => emit('clothes', { what, ...more });

// ───── 서는 곳 ─────

const spotsOf = ({ x, y, dx }) => (dx ? [[x, y], [x + 1, y]] : [[x, y]]);
// 다른 손님이 서 있거나 가고 있는 칸들의 번호
const usedCells = c => new Set(G.world.customers.filter(o => o !== c && o.seat && o.state !== 'out').flatMap(o => spotsOf(o.seat).map(([x, y]) => y * G.state.cols + x)));
// 가구들 가운데 가장 가까운 것 앞에 설 곳과 거기까지 걷는 길 { seat, path }. 앞(아래)부터 찾고, 막혀 있으면 옆이나 뒤에 선다. 다른 손님이 서 있거나 가고 있는 칸은 뺀다. 없으면 null
// front: 앞에만 설 수 있다(탈의실)
function standBy(items, c, { front = false, from = c } = {}) {
  const { cols: C, rows, door } = G.state, grid = blockGrid(), used = usedCells(c);
  const open = ([x, y]) => x >= 0 && x < C && y >= 0 && y < rows && !grid[y * C + x] && !used.has(y * C + x) && (x !== door || y > 0);
  let best = null;
  for (const it of items) {
    const w = widthOf(it.type), row = y => Array.from({ length: w }, (_, k) => [it.x + k, y]);
    const ahead = row(it.y + 1).filter(open), sides = front ? [] : [[it.x - 1, it.y], [it.x + w, it.y], ...row(it.y - 1)].filter(open);
    const cells = ahead.length ? ahead : sides, wide = w > 1 && ahead.length === w && !c.dog; // 두 칸짜리 거울은 가운데에 선다. 강아지와 온 손님은 나란히 서게 한 칸만 쓴다
    const path = cells.length && findPath(cell(from.x), cell(from.y), (x, y) => cells.some(([cx, cy]) => cx === x && cy === y), grid);
    if (!path || (best && best.path.length <= path.length)) continue;
    const { x, y } = path.at(-1) || { x: cell(from.x), y: cell(from.y) };
    best = wide ? { seat: { id: it.id, x: it.x, y, tx: it.x, ty: it.y, dx: 0.5, stand: true }, path: [...path, { x: it.x + 0.5, y }] }
      : { seat: { id: it.id, x, y, tx: Math.min(Math.max(x, it.x), it.x + w - 1), ty: it.y, stand: true }, path };
  }
  return best;
}
// 비어 있는 옷걸이 하나. not: 빼고 찾을 옷걸이의 id
function freeRack(c, from = c, not = null) {
  const taken = new Set(G.world.customers.filter(o => o !== c && o.seat && o.state !== 'out').map(o => o.seat.id));
  const items = rackSeats().filter(s => s.id !== not && !taken.has(s.id)).map(s => itemById(s.id));
  while (items.length) {
    const [it] = items.splice(rand(items.length), 1), found = standBy([it], c, { from });
    if (found) return found;
  }
  return null;
}
const go = (c, goal, { seat, path }) => Object.assign(c, { state: 'go', goal, seat, path: path.length ? path : [{ x: seat.x + (seat.dx || 0), y: seat.y }], claim: null });

// ───── 옷 고르기 ─────

const inStock = r => G.state.stock[r.id] > 0;
// 그 손님이 살 수 있는 옷인지. 치마는 어울리는 손님만(선물은 누구나), 강아지와 온 손님은 강아지도 입을 수 있는 것만, 둘이 온 손님은 둘 다 입을 수 있는 것만 산다.
export const suits = ({ kind, look }, { wear }) => (!GARMENTS[wear.shape].gown || kind === 'gift' || (kind !== 'pair' && GOWN_LOOKS.includes(look))) && (kind !== 'duo' || GARMENTS[wear.shape].dog);
const openFor = c => allRecipes().filter(r => r.lv <= level() && suits(c, r));
// 여러 색으로 만들어 둔 옷(골라 주기에 쓴다)
const colorful = c => openFor(c).filter(r => r.wear.ink && inStock(r));
// 그 손님이 시킬 옷. 마네킹에 입혀 둔 옷이 있으면 절반은 그 가운데서 고르고, 강아지나 친구와 온 손님은 만들어 둔 것만 고른다. have: 만들어 둔 것 가운데서만. 없으면 undefined
function choose(c, have = c.kind === 'duo' || c.kind === 'pair') {
  const open = openFor(c), ready = open.filter(inStock), shown = open.filter(r => displayed(r.id) && (!have || inStock(r)));
  return shown.length && Math.random() < DISPLAY_PULL ? pick(shown) : pick(have || (ready.length && Math.random() < 0.8) ? ready : open);
}
// 옷과 색을 정한다. 좋아하는 색이 있으면 절반은 그 색을 집는다.
export function setOrder(c, r, tint) {
  const { tints } = r.wear, fav = GUEST_TINTS[c.look];
  Object.assign(c, { order: r.id, tint: tint || (tints ? (tints.includes(fav) && Math.random() < FAVORITE_PULL ? fav : pick(tints)) : null) });
}
// 손님이 산 옷 한 벌(sprites-wear.js의 it). tint를 적으면 그 색으로 본 모습
export function garmentOf(c, tint = c.tint) {
  const { shape, pattern, print, color } = recipeOf(c.order).wear;
  return { shape, tint, pattern, print, color };
}

// ───── 온 까닭 ─────

const dolls = () => G.state.items.filter(it => FURN[it.type].show && it.show);
// 그 손님이 올 수 있는 가게인지: 놓여 있어야 하는 가구가 있고, 마네킹 손님은 옷을 입힌 마네킹이 있어야 한다.
export const clothesPlaced = kind => { const { needs } = GUESTS.clothes[kind]; return (!needs || !!stationOf(needs)) && (kind !== 'window' || dolls().length > 0); };
// 지금 부를 수 있는지. 강아지와 온 손님, 둘이 온 손님, 수선 손님은 한 번에 한 팀씩만 온다.
function ready(kind, look) {
  const guest = { kind, look };
  if (!clothesPlaced(kind) || (['duo', 'pair', 'mend'].includes(kind) && G.world.customers.some(c => c.kind === kind))) return false;
  if (kind === 'window') return dolls().some(it => G.state.stock[it.show] > 0 && suits(guest, recipeOf(it.show)));
  if (kind === 'pick') return colorful(guest).length > 0;
  return kind === 'duo' ? openFor(guest).some(inStock) : kind !== 'pair' || openFor(guest).some(r => G.state.stock[r.id] > 1);
}
// 새로 오는 손님(game.js의 trySpawn). 부를 수 있는 손님이 없으면 null
export function newClothesGuest(returning) {
  const look = returning?.look ?? freshLook(), kinds = Object.entries(GUESTS.clothes).map(([id, k]) => [id, k.weight]).filter(([id]) => ready(id, look));
  // 배우는 동안에는 배울 것을 부탁하는 손님만 온다. 만들어 둔 옷이 없으면 아무나 온다.
  let can = lesson() === 'pick' && kinds.some(([id]) => id === 'pick') ? [['pick', 1]] : lesson() === 'wow' ? [['shop', 1]] : kinds;
  while (can.length) {
    const kind = weighted(can), c = invite(kind, look);
    if (c) return c;
    can = can.filter(([id]) => id !== kind);
  }
  return null;
}
function invite(kind, look) {
  const w = G.world, { door } = G.state, start = { x: door, y: 0 };
  const c = {
    id: w.nextCid++, look, kind, seat: null, order: null, tint: null, outfit: {}, x: door, y: -1, path: [], state: 'in', t: 0, act: null, len: 0, dir: 1, up: false, walk: 0, claim: null,
    round: 1, rounds: 1, missed: 0, unpaid: false, room: null, again: Math.random() < BROWSE_AGAIN,
  };
  if (kind === 'duo') c.dog = newDog(door);
  const found = kind === 'mend' ? standBy(byRole('mend'), c, { from: start })
    : kind === 'window' ? standBy(dolls().filter(it => G.state.stock[it.show] > 0 && suits(c, recipeOf(it.show))), c, { from: start }) : freeRack(c, start);
  if (!found) return null;
  Object.assign(c, { seat: found.seat, path: [start, ...found.path] });
  if (kind === 'mend') c.outfit = { hole: true };
  else if (kind === 'window') { const it = itemById(found.seat.id), r = recipeOf(it.show); setOrder(c, r, it.tint || r.wear.tints?.[0]); }
  else { const r = choose(c); if (!r) return null; setOrder(c, r); }
  return kind !== 'pair' || bringPal(c) ? c : null;
}

// 데려온 강아지. 우리 친구와 헷갈리지 않게 다른 종으로 오고, 목줄을 하고 주인을 한 칸 뒤에서 따라다닌다.
function newDog(door) {
  const ours = new Set(G.state.pets.map(p => p.species)), others = DOGS.filter(id => !ours.has(id));
  return { species: pick(others.length ? others : DOGS), wear: {}, x: door, y: -2.2, path: [], at: { x: door, y: -1 }, dir: -1, up: false, walk: 0 };
}
function follow({ x, y, dog }, dt) {
  const at = { x: Math.round(x), y: Math.round(y) };
  if (at.x !== dog.at.x || at.y !== dog.at.y) { if (dog.path.at(-1)?.x !== dog.at.x || dog.path.at(-1)?.y !== dog.at.y) dog.path.push(dog.at); dog.at = at; }
  if (stepAlong(dog, WALK_SPEED * 1.15, dt)) { dog.walk = 0; if (Math.abs(x - dog.x) > 0.3) dog.dir = x > dog.x ? 1 : -1; } // 서 있을 때는 주인을 본다
}

// 둘이 온 손님의 짝: 소파에 앉아 기다린다. 앉을 소파가 없으면 false
function bringPal(c) {
  const { door } = G.state, taken = G.world.customers.filter(o => o.seat && o.state !== 'out').map(o => o.seat);
  for (const it of byRole('bench')) for (let x = it.x + widthOf(it.type) - 1; x >= it.x; x--) {
    const path = !taken.some(s => s.x === x && s.y === it.y) && findPath(door, 0, (tx, ty) => tx === x && ty === it.y);
    if (!path) continue;
    c.pal = {
      id: G.world.nextCid++, look: freshLook(undefined, c.look), kind: c.kind, host: c, seat: { id: it.id, x, y: it.y, tx: x, ty: it.y + 1 }, order: null, tint: null, outfit: {}, x: door, y: -2.2,
      path: [{ x: door, y: 0 }, ...path], state: 'in', t: 0, act: null, len: 0, dir: 1, up: false, walk: 0, claim: null, round: 0, rounds: 0, missed: 0, unpaid: false, room: null,
    };
    return true;
  }
  return false;
}

// ───── 손님의 차례 ─────

function begin(c, act, len = T[act]) {
  Object.assign(c, { state: 'act', act, len, t: 0, path: [], claim: null, request: null });
  if (FACING.includes(act) && !(act === 'look' && !atMirror(c))) faceTable(c); else c.up = false;
}
// 거울 앞에 서 있는지. 거울이 없어서 그 자리에서 물어보는 손님이면 false
export const atMirror = c => FURN[itemById(c.seat?.id)?.type]?.role === 'mirror';
const want = c => Object.assign(c, { state: 'wait', t: 0, up: false, claim: null, request: null });
// 거울을 보는 손님의 말풍선이 뜰 쪽(-1 왼쪽, 1 오른쪽): 벽에 막히지 않고 다른 손님이 없는 쪽
function bubbleSide(c) {
  const reach = c.seat.dx ? 1.6 : 1, at = side => c.x + side * reach, fits = [-1, 1].filter(side => at(side) > -0.6 && at(side) < G.state.cols - 0.4);
  return fits.find(side => !G.world.customers.some(o => o !== c && o.state !== 'out' && Math.abs(o.y - c.y) < 1.5 && Math.abs(o.x - at(side)) < 1)) ?? fits[0];
}
// 부탁한다. 거울 앞에서는 거울을 본 채로, 나머지는 앞을 보고 부탁한다. 가져올 가구가 없으면 false
function askFor(c, request) {
  if (!ask(c, request)) return false;
  if (!['wow', 'hat', 'shoe', 'dog'].includes(request)) c.up = false;
  if (c.up) c.side = bubbleSide(c);
  return true;
}
function bye(c) {
  Object.assign(c, { room: null, claim: null, request: null });
  leave(c);
  if (c.dog && c.state === 'out') c.path.push({ x: G.state.door, y: -2.2 }); // 뒤따르는 강아지까지 나가야 문이 닫힌다
}
// 받은 옷의 값을 낸다. 짝은 값만 내고, 도감에는 데려온 손님을 적는다.
export function settleClothes(c) {
  if (!c.unpaid) return;
  pay(c);
  Object.assign(c, { unpaid: false, held: !c.outfit.it && !c.box });
  if (!c.host) completeGuest(c, !c.missed);
}
function finish(c) {
  settleClothes(c);
  const { sold } = G.world, known = c.knew && !G.visit && guestBook().find(g => g.look === c.look);
  if (known && !known.tint) { known.tint = true; emit('favorite', known); }
  if (c.outfit.it) { sold.unshift({ look: c.look, outfit: c.outfit, dog: c.dog && { species: c.dog.species, wear: c.dog.wear } }); sold.length = Math.min(sold.length, 6); }
  bye(c);
}

// 그 자리까지 걸어왔다
function arrive(c) {
  const { goal } = c;
  c.goal = null;
  if (c.state === 'in') {
    if (c.kind === 'mend') askFor(c, 'mend'); else begin(c, c.kind === 'window' ? 'gaze' : 'browse', c.strolled ? T.again : undefined);
  } else if (goal === 'fit') {
    Object.assign(c, { state: 'fit', t: 0, up: false, small: Math.random() < SIZE_CHANCE });
    sound('curtain');
  } else if (goal === 'wrap') askFor(c, 'wrap');
  else if (goal === 'meet') { begin(c, 'twirl'); begin(c.host, 'twirl'); } // 짝이 소파에서 일어났다. 둘이 같이 뽐낸다
  else begin(c, goal);
}

// 옷걸이를 다 봤다. 다른 옷걸이도 둘러보거나, 색을 못 고르겠다고 하거나, 하나를 시킨다.
function browsed(c) {
  const found = c.again && freeRack(c, c, c.seat.id);
  c.again = false;
  if (found) { go(c, null, found); Object.assign(c, { state: 'in', strolled: true }); return; }
  const have = c.kind === 'pick' ? colorful(c) : [];
  if (!have.length) { want(c); return; }
  const fav = GUEST_TINTS[c.look], r = have.find(o => o.id === c.order) || pick(have), others = r.wear.tints.filter(t => t !== fav);
  const choices = [fav, ...others.splice(rand(others.length), 1), ...others.splice(rand(others.length), 1)].sort(() => Math.random() - 0.5);
  setOrder(c, r, choices[0]);
  c.choices = choices;
  askFor(c, 'pick');
}

// 시킨 옷을 받았다(game.js의 serve)
export function gotClothes(c) {
  c.unpaid = true;
  if (c.host) { begin(c, 'dress'); return; }
  const table = c.kind === 'gift' && standBy(byRole('wrap'), c);
  if (table) go(c, 'wrap', table); else if (c.kind === 'gift') finish(c); else tryOn(c);
}
// 탈의실에서 갈아입는 옷이면 빈 탈의실로 간다. 다 차 있으면 조금 기다려 보고, 하나도 없으면 그 자리에서 걸친다.
function tryOn(c) {
  if (GARMENTS[recipeOf(c.order).wear.shape].room && G.state.items.some(it => FURN[it.type].fit)) { if (!enterRoom(c)) begin(c, 'hold', ROOM_WAIT); } else begin(c, 'dress');
}
function enterRoom(c) {
  const busy = new Set(G.world.customers.filter(o => o !== c).map(o => o.room)), found = standBy(G.state.items.filter(it => FURN[it.type].fit && !busy.has(it.id)), c, { front: true });
  if (found) { go(c, 'fit', found); c.room = found.seat.id; }
  return !!found;
}
function toMirror(c) {
  c.room = null;
  const found = standBy(byRole('mirror'), c);
  if (found) go(c, 'look', found); else begin(c, 'look'); // 거울이 없거나 다 차 있으면 그 자리에서 물어본다
}
// 거울을 봤다. 온 까닭에 맞는 부탁을 하거나, 그냥 한 바퀴 돌아본다.
function looked(c) {
  if (c.kind === 'duo' && askFor(c, 'dog')) return;
  const can = Object.entries(MIRROR_ASKS).filter(([id]) => (id === 'wow' ? true : stationOf(REQUESTS[id].from) && !(id === 'hat' && c.outfit.it.shape === 'cap')));
  if (lesson() === 'wow') askFor(c, 'wow');
  else if (c.kind === 'pick' || c.kind === 'pair' || Math.random() >= MIRROR_CHANCE) twirl(c);
  else askFor(c, weighted(can));
}
// 빙글 돌며 뽐낸다. 좋아하는 색을 골라 줬으면 그 장면을 찍는다.
function twirl(c) {
  begin(c, 'twirl');
  if (c.fav && c.kind === 'pick') scene('match', c, SHOW_OFF);
  if (c.pal?.state === 'with') clap(c);
}
// 가까이 있는 손님들이 박수를 치고, 손이 빈 친구가 폴짝 뛴다.
function clap(c) {
  const w = G.world;
  w.party = { by: c.id, x: c.x, y: c.y, from: w.time, until: w.time + CLAP_TIME };
  const near = w.pets.filter(p => p.state === 'idle' && !p.eat && Math.hypot(p.x - c.x, p.y - c.y) < CLAP_NEAR);
  if (near.length) { const p = pick(near); rejoice(p, 1.4); p.wag = 1.6; if (Math.abs(c.x - p.x) > 0.3) p.dir = c.x > p.x ? 1 : -1; }
  sound('cheers');
}
// 지금 박수를 치고 있는 손님인지(손이 빈 사람만)
export function clapping(c) {
  const { party, time } = G.world;
  return !!party && time < party.until && party.by !== c.id && (c.state === 'with' || c.state === 'wait' || (c.state === 'act' && ['browse', 'gaze', 'hold', 'rest'].includes(c.act))) && Math.hypot(c.x - party.x, c.y - party.y) < CLAP_NEAR;
}

// 하던 일을 마쳤다
function done(c) {
  switch (c.act) {
    case 'browse': browsed(c); break;
    case 'gaze': want(c); break;
    case 'hold': begin(c, 'dress'); break;
    case 'dress': if (c.host) standUp(c); else toMirror(c); break;
    case 'reveal': toMirror(c); break;
    case 'look': looked(c); break;
    case 'take': wearMore(c); break;
    case 'twirl': if (c.pal && c.pal.state === 'with') askPal(c); else finish(c); break;
    case 'wrap': c.box = true; finish(c); break;
    case 'sew': c.outfit = { patch: true }; begin(c, 'admire'); spark(c, 0.3); sound('patch'); scene('patch', c, 0.6); break;
    case 'admire': completeGuest(c, true); bye(c); break;
    case 'rest': finish(c); break;
  }
}

// 짝도 같은 옷을 하나 더 산다. 다 팔렸으면 그냥 둘이 나간다. 데려온 손님은 그동안 기다린다(rest).
function askPal(c) {
  const { pal } = c;
  if (!(G.state.stock[c.order] > 0)) { finish(c); return; }
  Object.assign(pal, { order: c.order, tint: c.tint });
  want(pal);
  begin(c, 'rest', patience() + PAL_WAIT);
}
const wearIt = c => { c.outfit = { ...c.outfit, it: garmentOf(c) }; };
// 옷을 입은 짝이 소파에서 일어나 둘이 나란히 뽐낸다. 설 자리가 없으면 앉은 채로 있는다.
function standUp(pal) {
  const found = standBy([itemById(pal.seat.id)], pal);
  if (found) go(pal, 'meet', found); else { begin(pal, 'twirl'); begin(pal.host, 'twirl'); }
}

// 손님을 dt만큼 움직인다. 나가는 것(out)만 game.js가 한다.
export function updateClothes(c, dt) {
  if (c.dog) follow(c, dt);
  if (c.state === 'out' || c.state === 'gone') return false;
  const { host } = c;
  if (host && (host.state === 'out' || host.state === 'gone')) { if (host.sad) c.sad = true; settleClothes(c); bye(c); return true; }
  if (c.state === 'in' || c.state === 'go') {
    if (!stepAlong(c, WALK_SPEED, dt)) return true;
    if (host && c.state === 'in') Object.assign(c, { state: 'with', t: 0, up: false }); else arrive(c);
    return true;
  }
  if (c.state === 'ask') { if (G.world.choosing !== c.id && (c.t += dt) > ASK_TIME) missed(c); return true; } // 골라 주는 동안에는 기다려 준다
  c.t += dt;
  if (c.state === 'wait') waiting(c);
  else if (c.state === 'fit') {
    if (c.small && c.t >= T.fit / 2) { c.small = false; askFor(c, 'size'); }
    else if (c.t >= T.fit) { wearIt(c); begin(c, 'reveal'); spark(c, 0.8); sound('curtain'); }
  } else if (c.state === 'act') {
    if (c.act === 'dress' && c.t >= T.dress / 2 && !c.outfit.it) { wearIt(c); spark(c); sound('dress'); }
    if (c.act === 'hold' && Math.floor(c.t / RETRY) > Math.floor((c.t - dt) / RETRY) && enterRoom(c)) return true;
    if (c.t >= c.len) done(c);
  }
  return true;
}
// 시킨 옷이 다 팔렸으면, 만들어 둔 다른 옷으로 마음을 바꾼다. 끝내 못 받으면 시무룩하게 나간다. 짝은 같은 옷이 없으면 그냥 간다.
function waiting(c) {
  const have = G.state.stock[c.order] > 0;
  if (c.host) { if (c.t > (have ? patience() : PAL_WAIT)) { Object.assign(c, { state: 'with', t: 0 }); finish(c.host); } return; }
  if (c.t > 6 && !have) { const other = choose(c, true); if (other) setOrder(c, other); }
  if (c.t > patience()) { c.sad = true; emit('miss'); bye(c); }
}

// ───── 부탁 ─────

// 부탁을 들어주고 받는 팁
const tipOf = c => Math.max(1, Math.round(priceOf(recipeOf(c.order)) * CLOTHES_CARE_TIP * (c.fav ? FAVORITE_TIP : 1)));
// care.js의 help가 부른다. byHand: 플레이어가 누른 것, tint: 골라 준 색(친구가 고르면 안 적는다), pressed: 손님 대신 누른 가구
export function helpClothes(c, byHand, tint, pressed) {
  const { request } = c, s = G.state;
  if (learningWear(request)) s.tut = request === 'pick' ? LESSON_WOW : LESSON_END;
  if (request === 'pick') { takeColor(c, tint ?? pick(c.choices), byHand); return; }
  const wait = handOver(c, pressed || sourceOf(request), request === 'mend' ? mendFee(level()) : tipOf(c), byHand);
  if (request === 'size') Object.assign(c, { state: 'fit', t: c.left, request: null, claim: null });
  else if (request === 'wow') { twirl(c); clap(c); scene('wow', c, SHOW_OFF); }
  else if (request === 'wrap') { begin(c, 'wrap'); sound('ribbon'); scene('ribbon', c, T.wrap - 0.3); }
  else if (request === 'mend') { begin(c, 'sew'); sound('sew'); }
  else { const { up } = c; begin(c, 'take', wait + 0.25); Object.assign(c, { more: request, up }); }
}
// 가져다준 모자, 구두, 강아지 옷이 닿았다
const HATS = [['beret', null], ['straw', 'yellow']]; // 얹어 주는 모자와 색(안 적으면 그 손님이 좋아하는 색)
function wearMore(c) {
  if (c.more === 'dog') {
    const it = garmentOf(c), id = madeId(it), { dog } = c;
    dog.wear = { [it.shape === 'cap' ? 'hat' : it.shape === 'hanky' ? 'neck' : 'body']: id };
    spark(dog);
    sound('bark', { species: dog.species });
    scene('twins', { get x() { return (c.x + dog.x) / 2; }, get y() { return (c.y + dog.y) / 2; } }, SHOW_OFF); // 둘이 같이 나오게 가운데를 찍는다
  } else if (c.more === 'hat') { const [shape, tint] = pick(HATS); c.outfit = { ...c.outfit, hat: { shape, tint: tint || GUEST_TINTS[c.look] } }; spark(c, 0.9); }
  else { c.outfit = { ...c.outfit, shoes: pick(['red', 'yellow', 'sky', 'pink']) }; spark(c, 0); }
  twirl(c);
}
// 고른 색의 옷을 받는다. 그사이 다 팔렸으면 만들어 둔 다른 옷을 그 색으로 받고, 아무것도 없으면 시키고 기다린다. by: true 플레이어, false 친구, null 스스로 고름
function takeColor(c, tint, by) {
  const { stock } = G.state, r = stock[c.order] > 0 ? recipeOf(c.order) : pick(colorful(c));
  c.choices = null;
  if (!r) { want(c); return; }
  setOrder(c, r, tint);
  stock[r.id]--;
  Object.assign(c, { fav: tint === GUEST_TINTS[c.look], request: null, claim: null });
  c.knew = c.fav && by === true;
  if (by !== null) {
    thank(c, tipOf(c), by, 0);
    if (c.fav) G.world.floats.push({ kind: 'heart', x: c.x + 0.5, y: c.y - 0.8, t: -0.15 });
  }
  gotClothes(c);
}
// 끝내 못 들어준 부탁. 고르던 손님은 스스로 고르고, 나머지는 하던 것을 마저 하거나 나간다.
function missed(c) {
  c.missed++;
  if (c.request === 'pick') takeColor(c, pick(c.choices), null);
  else if (c.request === 'size') Object.assign(c, { state: 'fit', t: c.left, request: null, claim: null });
  else if (c.request === 'mend') bye(c);
  else finish(c);
}

// 골라 주기 창을 연다(화면은 ui-choose.js). 닫으면 손님은 계속 기다린다.
export function openChoice(c) {
  if (c?.state !== 'ask' || c.request !== 'pick') return false;
  G.world.choosing = c.id;
  return true;
}
export const closeChoice = () => { G.world.choosing = null; };
export const choosingGuest = () => { const { choosing, customers } = G.world; return (choosing != null && customers.find(c => c.id === choosing && c.state === 'ask' && c.request === 'pick')) || null; };

// ───── 우리 친구 패션쇼 ─────

const dressedUp = p => Object.keys(petById(p.id).wear).length;
// 걸을 수 있는 런웨이: 한 줄로 이어 깐 카펫 가운데 가장 긴 것. 가구가 올라가 있는 칸은 뺀다. 두 칸이 안 되면 null
function catwalk() {
  const { cols: C, rows } = G.state, grid = blockGrid();
  let best = [];
  for (let y = 0; y < rows; y++) for (let x = 0, run = []; x <= C; x++) {
    if (x < C && !grid[y * C + x] && FURN[rugAt(x, y)?.type]?.role === 'runway') run.push({ x, y });
    else { if (run.length > best.length) best = run; run = []; }
  }
  return best.length > 1 ? best : null;
}
// 옷을 입은 친구 한 마리가 런웨이로 간다. 손님이 없거나, 친구가 한 마리뿐인데 기다리는 손님이 있으면 다음에 한다.
function startShow() {
  const w = G.world, { pets, customers } = w, cells = catwalk(), watching = customers.filter(c => c.state !== 'out');
  if (!cells || !watching.length || (pets.length === 1 && watching.some(c => c.state === 'wait' || c.state === 'ask'))) return false;
  const p = pick(pets.filter(q => ['idle', 'walk', 'nap'].includes(q.state) && !q.eat && !playing(q) && dressedUp(q) > 0));
  if (!p) return false;
  if (Math.hypot(p.x - cells.at(-1).x, p.y - cells[0].y) < Math.hypot(p.x - cells[0].x, p.y - cells[0].y)) cells.reverse(); // 가까운 쪽 끝에서 시작한다
  const path = findPath(cell(p.x), cell(p.y), (x, y) => x === cells[0].x && y === cells[0].y);
  if (!path) return false;
  w.runway = { pet: p.id, cells, step: 'go', t: 0 };
  Object.assign(p, { state: 'runway', path, act: null, meet: null, goUse: null });
  return true;
}
// 런웨이를 걷는 친구: 시작하는 곳으로 가서(go) 천천히 걸어가고(out), 끝에서 한 바퀴 돌고(pose), 돌아온다(back).
const STROLL = 0.75, POSE_TIME = 2;
export function updateRunway(p, dt) {
  const { runway } = G.world;
  if (runway?.pet !== p.id) { Object.assign(p, { state: 'idle', path: [], t: 0.5 }); return; }
  if (runway.step === 'pose') {
    p.walk = 0;
    if ((runway.t += dt) >= POSE_TIME) { runway.step = 'back'; p.path = runway.cells.slice(0, -1).reverse(); }
  } else if (stepAlong(p, runway.step === 'go' ? 2.8 : STROLL, dt)) {
    if (runway.step === 'go') { runway.step = 'out'; p.path = runway.cells.slice(1); } else if (runway.step === 'out') { runway.step = 'pose'; strike(p); } else { G.world.runway = null; Object.assign(p, { state: 'idle', t: 1.5, wag: 1.6 }); }
  }
}
// 런웨이 끝에서 돈다. 보고 있는 손님이 박수를 치고 팁을 준다.
function strike(p) {
  const w = G.world, s = G.state, pet = petById(p.id), near = w.customers.filter(c => c.state !== 'out' && Math.hypot(c.x - p.x, c.y - p.y) < CLAP_NEAR).length, today = dayKey();
  const tip = Math.round((dressedUp(p) * RUNWAY_TIP.worn + near * RUNWAY_TIP.guest) * (s.items.some(it => FURN[it.type].role === 'flash') ? 1.25 : 1));
  Object.assign(p, { spin: 0.9, joy: POSE_TIME, wag: POSE_TIME });
  w.party = { by: null, x: p.x, y: p.y, from: w.time, until: w.time + CLAP_TIME };
  w.floats.push({ kind: 'heart', x: p.x - 0.4, y: p.y - 0.6, t: 0 }, { kind: 'coin', n: tip, x: p.x + 0.4, y: p.y - 0.3, t: 0 });
  s.coins += tip;
  s.stats.earned += tip;
  bump('earn', tip);
  if (!G.visit) {
    if (pet.pats?.day !== today) pet.pats = { day: today, n: 0 };
    if (pet.pats.n < PATS_PER_DAY) { pet.pats.n++; addLove(pet, 1); }
  }
  sound('clap');
  if (stationOf('flash')) sound('flash');
  scene('runway', { x: p.x, y: p.y, wide: true }, 1.2);
}
// 런웨이 조명이 번쩍이는 순간인지
export const flashing = () => { const { runway } = G.world; return runway?.step === 'pose' && [0.05, 0.55, 1.1].some(at => runway.t >= at && runway.t < at + 0.16); };

// ───── 가게 앞을 지나가는 사람 ─────

// 새로 지나갈 사람 { look, outfit, dog }. 옷가게 앞에는 최근에 옷을 사 입고 간 손님이 다시 지나가곤 한다.
export function passer() {
  const { sold } = G.world, here = facesHere(), at = G.state.type === 'clothes' && Math.random() < 0.7 ? sold.findIndex(o => !here.has(o.look)) : -1;
  return at < 0 ? { look: freshLook() } : sold.splice(at, 1)[0];
}

// ───── 가구가 바뀌거나 없어질 때 ─────

// 손님을 그 자리로 바로 옮긴다. 강아지는 옆의 빈칸에 선다.
function putAt(c, seat) {
  const { cols: C, rows } = G.state, grid = blockGrid(), { x, y, dx = 0 } = seat;
  Object.assign(c, { seat, x: x + dx, y, path: [] });
  if (!c.dog) return;
  const [dogX, dogY] = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].find(([a, b]) => a >= 0 && a < C && b >= 0 && b < rows && !grid[b * C + a]) || [x, y];
  Object.assign(c.dog, { x: dogX, y: dogY, path: [], at: { x, y } });
}
// 곁에 있던 가구가 없어진 손님은 지금 있는 칸(막혔거나 다른 손님이 있으면 가까운 빈칸)에 그대로 선다.
function stayPut(c) {
  const { cols: C } = G.state, grid = blockGrid(), used = usedCells(c), at = { x: cell(c.x), y: cell(c.y) };
  const path = findPath(at.x, at.y, (x, y) => !grid[y * C + x] && !used.has(y * C + x), grid), { x, y } = path ? path.at(-1) || at : nearestFree(at.x, at.y);
  putAt(c, { id: null, x, y, tx: x, ty: y, stand: true });
  Object.assign(c, { up: false, goal: null, room: null });
}
// 꾸미기를 마친 뒤(game.js의 repathCustomers): 서 있던 가구가 옮겨졌으면 따라가고, 없어졌으면 그 자리에서 이어서 하거나 다른 옷걸이로 간다. 할 수 없으면 값을 내고 나간다.
export function repathClothes(c) {
  if (c.state === 'gone') return;
  if (c.state === 'out') { bye(c); return; }
  if (c.dog && blockGrid()[cell(c.dog.y) * G.state.cols + cell(c.dog.x)]) Object.assign(c.dog, { x: cell(c.x), y: cell(c.y), path: [] });
  if (c.host && !c.seat.stand) { repathPal(c); return; }
  const walking = c.state === 'in' || c.state === 'go', it = itemById(c.seat.id), found = it && standBy([it], c, { front: c.room != null });
  if (found) {
    const { seat, path } = found;
    if (walking) { c.seat = seat; c.path = path.length ? path : [{ x: seat.x + (seat.dx || 0), y: seat.y }]; return; }
    const still = Math.abs(c.seat.tx - it.x) < widthOf(it.type) && c.seat.ty === it.y && !blockGrid()[c.seat.y * G.state.cols + c.seat.x]; // 가구가 그대로면 서 있던 자리에 있는다
    if (still) return;
    putAt(c, seat);
    if (c.up) { faceTable(c); c.side = bubbleSide(c); }
    return;
  }
  const { goal, room, act, request } = c, doing = c.state === 'act' && act;
  if (goal === 'meet') { stayPut(c); begin(c, 'twirl'); begin(c.host, 'twirl'); return; }
  if (room != null) { stayPut(c); begin(c, 'dress'); return; }
  if (goal === 'look' || doing === 'look') { stayPut(c); begin(c, 'look'); return; }
  if ((doing && !['browse', 'gaze', 'wrap', 'sew'].includes(doing)) || (c.state === 'ask' && ['wow', 'hat', 'shoe', 'dog'].includes(request))) { stayPut(c); return; }
  const rack = !c.unpaid && c.kind !== 'mend' && !c.host && freeRack(c);
  if (rack) { if (c.kind === 'window') c.kind = 'shop'; go(c, null, rack); Object.assign(c, { state: 'in', request: null, choices: null }); return; }
  settleClothes(c);
  bye(c);
}
// 소파에 앉은 짝: 소파가 옮겨졌으면 앉은 채로 따라가고, 없어졌거나 갈 수 없으면 둘 다 값을 내고 나간다.
function repathPal(c) {
  const sendBoth = () => { for (const o of [c, c.host]) if (o.state !== 'out' && o.state !== 'gone') { settleClothes(o); bye(o); } };
  const it = itemById(c.seat.id);
  if (!it) { sendBoth(); return; }
  const side = Math.min(widthOf(it.type) - 1, Math.max(0, c.seat.x - it.x));
  c.seat = { id: it.id, x: it.x + side, y: it.y, tx: it.x + side, ty: it.y + 1 };
  if (c.state !== 'in') { Object.assign(c, { x: c.seat.x, y: c.seat.y, path: [] }); return; }
  const path = findPath(cell(c.x), cell(c.y), (x, y) => x === c.seat.x && y === c.seat.y);
  if (path) c.path = path.length ? path : [{ x: c.seat.x, y: c.seat.y }]; else sendBoth();
}
// 나만의 옷을 지울 때(game.js의 deleteCustom): 받은 손님은 값을 내고 나간다. 지운 뒤에 forgetGarment를 부르면 아직 못 받은 손님이 다른 것을 고른다.
export function sellGarment(id) {
  for (const c of G.world.customers) if (c.order === id && c.unpaid) { settleClothes(c); bye(c); }
}
export function forgetGarment(id) {
  for (const c of G.world.customers) {
    if (c.order !== id) continue;
    if (c.state === 'out' || c.state === 'gone') { Object.assign(c, { order: null, held: false }); continue; } // 들고 나가던 옷은 그림이 없어진다
    const r = !c.host && choose(c);
    if (r) setOrder(c, r); else if (c.host) { c.order = null; if (c.state === 'wait') { c.state = 'with'; finish(c.host); } } else { settleClothes(c); bye(c); }
  }
}

// ───── 가게 전체 ─────

export function tickClothes(dt) {
  const w = G.world, s = G.state;
  if (w.choosing != null && !choosingGuest()) w.choosing = null;
  if (w.party && w.time > w.party.until) w.party = null;
  if (w.runway && w.pets.find(p => p.id === w.runway.pet)?.state !== 'runway') w.runway = null; // 놀거나 간식을 먹으러 갔다
  if (s.tut === LESSON_DOLL && !s.items.some(it => FURN[it.type].show)) s.tut = LESSON_PICK; // 마네킹을 치웠으면 그 안내는 건너뛴다
  if (G.edit) return;
  if (!w.runway && (w.runwayT -= dt) <= 0) w.runwayT = startShow() ? RUNWAY_EVERY * (0.85 + Math.random() * 0.3) : 6;
  if ((w.careT -= dt) > 0) return;
  w.careT = 4 + Math.random() * 5;
  if (w.customers.some(c => c.state === 'act' && c.act === 'browse')) sound('hanger'); // 가게에 깔리는 소리: 옷걸이를 넘기는 소리
}
export const newWardrobe = () => ({ choosing: null, runway: null, runwayT: RUNWAY_FIRST, sold: [] }); // world에 두는 값(game.js의 freshWorld)

// 부탁을 배우는 동안 위쪽에 보여 줄 글(한 줄)
export function clothesHint() {
  const what = lesson();
  if (!what) return '';
  if (G.world.customers.some(c => c.state === 'ask' && c.request === what)) return REQUESTS[what].hint;
  if (what === 'pick' && !allRecipes().some(r => r.wear.ink && inStock(r))) return '양말이나 손수건을 만들어 두면 손님이 와요'; // 나만의 옷은 색이 하나뿐이라 골라 주기에 안 쓴다
  if (!allRecipes().some(inStock) && !G.world.customers.some(c => c.unpaid)) return '옷을 더 만들어 두면 손님이 와요';
  return what === 'pick' ? '색을 못 고르는 손님이 곧 와요' : '새 옷을 입은 손님이 곧 물어봐요';
}
