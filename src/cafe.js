// 2호점 카페(2.6.0)의 손님: 머물면서 하트를 하나씩 채운다. 하트마다 시키거나 부탁한다(data.js의 HEART_SLOTS와 GUESTS.cafe).
// 걸어 들어와 앉고 시킨 것을 기다리는 일(in, wait)은 game.js가, 부탁을 맡고 가져다주는 일은 care.js가 한다. 여기서는 그 사이의 일을 한다.
//   손님의 흐름: in → wait → eat → rest → (다음 하트: wait나 ask) → … → out. 케이크 구경하는 손님은 진열장부터 들른다: in → peek → ask → in
//   c: slots 하트마다 할 일, round 지금 하트의 번호(1부터), hearts 채운 하트 수, ate 이번 것을 먹은 시간, plan 먹다가 할 부탁
//      act 쉬면서 하는 일 { kind, t 지난 시간, … }. kind: view 창밖 보기, look 친구 찾기, book 책, type 노트북, chat 수다, sip 커피, sleep 담요 덮고 자기, listen 노래 듣기, party 생일, pat 쓰다듬기
//      mug 받은 커피 { art, species }, split 반으로 자른 때, power 충전기를 꽂은 때(world.time), want 부르고 싶은 친구의 id
//      stop 진열장 앞에 선 곳 { id 진열장, x, y }, tasted 한 입 맛봤는지
//      pal 마주 앉은 짝(state가 'with'인 또 하나의 손님), host 그 짝을 데려온 손님
//   부른 친구: state가 'lap'이다. host 부른 손님의 id, path 달려가는 길, on 무릎에 올라가는지(아니면 곁에 앉는다), sat 도착했는지
//   world: pour 붓고 있는 라테 { id 손님, t 누른 시간, at 커진 잔이 뜨는 곳, species }, song { id 연주하는 가구, from, until }, party { from, until } 모두가 박수 치는 동안
// 가만히 두어도 친구가 부탁을 들어준다. 못 들어줘도 손님은 하던 것을 마저 하고 나간다. 잃는 것은 팁과 단골뿐이다.
import {
  G, WALK_SPEED, PET_SPEED, emit, findPath, blockGrid, stepAlong, leave, pay, addXp, completeGuest, becomeRegular, pickOrder, faceTable, freshLook,
  allRecipes, recipeOf, priceOf, petById, itemById, addLove, josa,
} from './game.js';
import {
  FURN, PETS, GUESTS, REQUESTS, SHOP_RECIPES, HEART_SLOTS, STAY_REST, ASK_TIME, ASK_TIP, LATTE, PAT_TIME, PATS_PER_DAY, SONG_TIME, SONG_CALM, PARTY_TIME, dayKey, widthOf,
} from './data.js';
import { stationOf, sourceOf, acrossOf, ask, help, handOver, thank, scene, pathBeside } from './care.js';
import { playing } from './play.js';

// 첫 안내(state.tut): 20 커피 만들기, 21 꺼내기, 22 친구 부르기, 23 라테 아트, 5 끝. 이미 키우던 카페(4)는 첫 부탁이 뜰 때 한 번만 알려 준다(care.js).
const LESSON_MAKE = 20, LESSON_CALL = 22, LESSON_POUR = 23, LESSON_END = 5;
const HALF_AT = 1.8; // 먹기 시작하고 이만큼 지나면 반으로 잘라 달라고 한다. 그 전에는 사진을 찍는다
const PEEK_TIME = 2.4, MUNCH_TIME = 1.6; // 진열장을 들여다보는 시간, 한 입 먹고 놀라는 시간
const SHORT_REST = 5; // 마지막 하트를 채우고 나가기 전에 쉬는 시간
const CALL_MAX = 14; // 부른 친구를 이만큼 기다린다(다른 일을 하는 중이면 마치고 온다)
export const BLOW_AT = 1.7, CLAP_AT = 2.3; // 생일 케이크를 받고 촛불을 끄는 때, 모두가 박수 치기 시작하는 때
const ANY = { coffee: 0.45, pet: 0.3, song: 0.25 }; // 누구나 하는 부탁의 비율
// 쉬는 동안 하는 일. 앞은 부탁을 들어주기 전, 뒤는 그 부탁을 들어준 뒤
const IDLE = { rest: 'view', fan: 'look', pair: 'chat', read: 'book', work: 'type', taste: 'view', bday: 'view' };
const AFTER = { coffee: 'sip', blanket: 'sleep', plug: 'type', song: 'listen', candle: 'party', pet: 'pat' };

const rand = n => Math.floor(Math.random() * n);
const pick = list => list[rand(list.length)];
const cell = v => Math.max(0, Math.round(v));
const own = c => GUESTS.cafe[c.kind].own;
const bodyOf = id => G.world.pets.find(p => p.id === id);
// 부르면 바로 갈 수 있는 친구인지. 재주를 보여 주는 중이면 마치고 간다.
const free = p => ['idle', 'walk', 'nap', 'use'].includes(p.state) && !p.eat && !playing(p) && p.act?.kind !== 'trick';
// 반으로 잘라 나눠 먹을 수 있는 것. 직접 그린 메뉴는 마실 것인지 알 수 없어서 자르지 않는다.
export const cuttable = r => !r.drink && !r.custom;
// 만들어 둔 것 가운데 마실 것이 아닌 것
const foods = () => allRecipes().filter(r => !r.drink && G.state.stock[r.id] > 0);
const finest = () => foods().reduce((a, b) => (!a || priceOf(b) > priceOf(a) ? b : a), null);

// ───── 온 까닭 ─────

const lesson = () => (G.state.tut >= LESSON_MAKE && G.state.tut <= LESSON_POUR ? G.state.tut : 0);
// 그 부탁을 지금 배우는 중인지. 그동안에는 친구가 나서지 않고 직접 눌러 보기를 기다린다.
export const learning = request => (request === 'pet' && lesson() === LESSON_CALL) || (request === 'coffee' && lesson() === LESSON_POUR);

// 그 까닭의 손님이 지금 올 수 있는지. 배우는 동안에는 배울 것을 부탁하는 손님만 온다.
export function cafeReady(kind) {
  if (lesson() && kind !== (lesson() === LESSON_POUR ? 'rest' : 'fan')) return false;
  if (kind === 'fan') return G.world.pets.length > 0;
  if (kind === 'taste') return foods().length > 0 && !!peekSpot({ x: G.state.door, y: 0 });
  return kind !== 'bday' || !G.world.customers.some(c => c.kind === 'bday');
}

// 진열장 앞에 서서 들여다볼 칸과 거기까지 가는 길. 유리 앞(아래)부터 찾고, 막혀 있으면 옆이나 뒤에 선다. 없으면 null
function peekSpot(from, c = null) {
  const { cols: C, rows, door, items } = G.state, grid = blockGrid();
  const used = new Set(G.world.customers.filter(o => o !== c && o.stop).map(o => o.stop.y * C + o.stop.x));
  for (const it of items) {
    if (FURN[it.type].role !== 'cakes' || (c && c.stop.id !== it.id)) continue;
    const w = widthOf(it.type), row = y => Array.from({ length: w }, (_, k) => [it.x + k, y]);
    for (const [x, y] of [...row(it.y + 1), [it.x - 1, it.y], [it.x + w, it.y], ...row(it.y - 1)]) {
      if (x < 0 || x >= C || y < 0 || y >= rows || grid[y * C + x] || used.has(y * C + x) || (x === door && y === 0)) continue;
      const path = findPath(cell(from.x), cell(from.y), (tx, ty) => tx === x && ty === y, grid);
      if (path) return { stop: { id: it.id, x, y }, path };
    }
  }
  return null;
}

// 문으로 들어오는 손님(game.js의 trySpawn)에게 카페에서 할 일을 정해 준다. 짝이 앉을 자리나 진열장 앞자리가 없으면 false.
export function joinCafe(c, seats) {
  const { door } = G.state, start = { x: door, y: 0 };
  Object.assign(c, { slots: HEART_SLOTS[c.rounds], hearts: 0, act: null, plan: null, mug: null, split: null, power: null, want: null, stop: null, tasted: false, pal: null });
  if (c.kind === 'taste') {
    const spot = peekSpot(start);
    if (!spot) return false;
    Object.assign(c, { slots: ['own', ...c.slots.filter(s => s !== 'own')], stop: spot.stop, order: null, path: [start, ...spot.path] });
  } else if (c.kind === 'pair') {
    const seat = acrossOf(c.seat, seats), path = seat && findPath(door, 0, (x, y) => x === seat.x && y === seat.y);
    if (!path) return false;
    c.pal = {
      id: G.world.nextCid++, look: freshLook(undefined, c.look), kind: c.kind, host: c, seat, order: null, x: door, y: -2.2, path: [start, ...path],
      state: 'in', t: 0, dir: 1, up: false, walk: 0, claim: null, round: 0, rounds: 0,
    };
  }
  return true;
}

// ───── 하트의 차례 ─────

// 쉬면서 저마다 하는 일을 한다.
const relax = (c, kind, secs, more) => Object.assign(c, { state: 'rest', t: secs, act: { kind, t: 0, ...more }, request: null, claim: null });
const last = c => c.round >= c.rounds;

// 시킨 것을 받았을 때(game.js의 serve)
export function startTreat(c) {
  c.hearts++;
  const half = c.slots[c.round] === 'own' && own(c) === 'half' && cuttable(recipeOf(c.order));
  Object.assign(c, { ate: 0, act: null, mug: null, split: null, plan: half ? 'half' : null });
  if (c.pal) emit('cafe', 'photo');
}

function nextHeart(c) {
  if (last(c)) { goodbye(c); return; }
  const slot = c.slots[c.round++];
  if (slot === 'order') { Object.assign(c, { order: pickOrder(c.kind), state: 'wait', t: 0, act: null, mug: null, split: null }); return; }
  Object.assign(c, { t: 0, act: null });
  ask(c, slot === 'own' ? ownOf(c) : anyOf(c));
  if (c.request === 'pet') choose(c);
}
// 하트를 다 채웠으면 단골이 되어 나간다.
function goodbye(c) {
  const full = c.hearts >= c.rounds;
  completeGuest(c, full);
  if (full) becomeRegular(c);
  leave(c);
}

// 온 까닭에 맞는 부탁. 가져올 가구가 없거나, 나눠 먹을 음식이 아니었으면 커피를 부탁한다. 배우는 동안에는 모두 배울 것을 부탁한다.
function ownOf(c) {
  const want = lesson() === LESSON_CALL ? 'pet' : lesson() === LESSON_POUR ? 'coffee' : own(c);
  return want === 'half' || (REQUESTS[want].from && !sourceOf(want)) || (want === 'pet' && !G.world.pets.length) ? 'coffee' : want;
}
function anyOf(c) {
  const w = G.world, can = Object.entries(ANY).filter(([request]) => request !== own(c) && (request === 'pet' ? w.pets.some(free) : request !== 'song' || (stationOf('song') && !w.song)));
  let k = Math.random() * can.reduce((sum, [, n]) => sum + n, 0);
  return can.find(([, n]) => (k -= n) < 0)?.[0] || 'coffee';
}
// 부르고 싶은 친구를 고른다. 말풍선에 그 친구의 얼굴이 뜬다. 되도록 손이 빈 친구를 부른다.
function choose(c) {
  const { pets } = G.world, p = pick(pets.filter(free)) || pick(pets.filter(q => !playing(q))) || pets[0];
  Object.assign(c, { want: p?.id ?? null, icon: `face_${p ? petById(p.id).species : 'schnauzer'}` });
}

// ───── 손님을 dt만큼 움직인다 ─────

// 여기서 한 일이면 true. 나머지(걸어가기, 시킨 것 기다리기)는 game.js가 한다.
export function updateCafe(c, dt) {
  if (c.host) return updatePal(c, dt);
  if (c.stop && c.state === 'in') {
    if (stepAlong(c, WALK_SPEED, dt)) { const it = itemById(c.stop.id); Object.assign(c, { state: 'peek', t: 0, up: it.y < c.y, dir: it.x > c.x ? 1 : -1 }); }
  } else if (c.state === 'peek') {
    c.t += dt;
    if (c.tasted) { if (c.t > MUNCH_TIME) goSeat(c); } else if (c.t > PEEK_TIME) ask(c, 'taste');
  } else if (c.state === 'eat') {
    c.t -= dt;
    c.ate += dt;
    if (c.plan && c.ate > HALF_AT) { c.plan = null; c.round++; ask(c, 'half'); } else if (c.t <= 0) {
      pay(c);
      c.split = null; // 반쪽도 다 먹었다
      if (last(c)) goodbye(c); else relax(c, IDLE[c.kind], STAY_REST);
    }
  } else if (c.state === 'rest') {
    const { act } = c, before = act.t;
    act.t += dt;
    if (act.kind === 'pat' && !act.on) { waitPet(c, dt); return true; }
    if (act.kind === 'pat' && !(bodyOf(act.pet)?.host === c.id)) c.t = Math.min(c.t, 0.6); // 친구가 다른 데로 불려 갔다
    if (act.kind === 'party') blow(c, before);
    if ((c.t -= dt) <= 0) nextHeart(c);
  } else if (c.state === 'ask') {
    if (G.world.pour?.id === c.id) return true; // 붓는 동안에는 기다려 준다
    c.t += dt;
    if (c.request === 'pet' && !(bodyOf(c.want) && !playing(bodyOf(c.want)))) choose(c);
    if (c.t > ASK_TIME) pass(c);
  } else return false;
  return true;
}

// 끝내 못 들어준 부탁: 그 하트는 빈 채로 하던 것을 마저 한다.
function pass(c) {
  if (c.request === 'taste') goSeat(c);
  else if (c.request === 'half') Object.assign(c, { state: 'eat', t: c.left, request: null, claim: null });
  else relax(c, IDLE[c.kind], last(c) ? 1 : STAY_REST / 2);
}

// 진열장에서 자리로 간다. 한 입 맛본 손님은 만들어 둔 것 가운데 제일 좋은 것을 시킨다.
function goSeat(c) {
  const { seat } = c, path = findPath(cell(c.x), cell(c.y), (x, y) => x === seat.x && y === seat.y), best = c.tasted && finest();
  Object.assign(c, { stop: null, request: null, claim: null, round: c.round + 1, order: best ? best.id : pickOrder(c.kind) });
  if (path) Object.assign(c, { state: 'in', t: 0, path }); else leave(c);
}

// 마주 앉은 짝: 자리까지 따로 걸어가 앉고, 데려온 손님이 나가면 같이 나간다.
function updatePal(o, dt) {
  const { host } = o;
  if (o.state === 'out' || o.state === 'gone') return false;
  if (host.state === 'out' || host.state === 'gone') { o.sad = host.sad; leave(o); } else if (o.state === 'in' && stepAlong(o, WALK_SPEED, dt)) { o.state = 'with'; faceTable(o); }
  return true;
}

// ───── 부탁 들어주기 ─────

// care.js의 help가 부른다. byHand: 플레이어가 누른 것, art: 라테 아트의 단계(LATTE의 차례), pressed: 손님 대신 누른 가구
export function helpCafe(c, byHand, art, pressed) {
  const w = G.world, s = G.state, { request } = c, dish = recipeOf(c.order) || finest() || SHOP_RECIPES.cafe[0], short = last(c) ? SHORT_REST : STAY_REST;
  const tip = Math.max(1, Math.round(priceOf(dish) * (request === 'coffee' ? LATTE[art].tip : ASK_TIP)));
  if (learning(request)) s.tut = request === 'pet' ? LESSON_POUR : LESSON_END;
  if (request === 'pet') { callPet(c, byHand, tip); return; }
  c.hearts++;
  addXp(1);
  const station = pressed || sourceOf(request), wait = request === 'coffee' ? 0 : handOver(c, station, tip, byHand), at = { x: (c.seat.x + c.seat.tx) / 2, y: c.seat.ty - 0.2 };
  switch (request) {
    case 'coffee':
      c.mug = { art: LATTE[art].art, species: w.pour?.species || nextFace() };
      thank(c, tip, byHand, byHand ? 0.9 : 0);
      if (byHand && art) s.stats.arts = (s.stats.arts || 0) + 1;
      relax(c, AFTER.coffee, short);
      emit('cafe', byHand ? `art${art}` : 'cup');
      break;
    case 'half':
      Object.assign(c, { state: 'eat', t: c.left, split: w.time, request: null, claim: null });
      emit('cafe', 'cut');
      scene('halves', at, 1);
      break;
    case 'taste':
      Object.assign(c, { state: 'peek', t: 0, tasted: true, request: null, claim: null });
      emit('cafe', 'munch');
      break;
    case 'blanket':
      relax(c, AFTER.blanket, short + 1);
      scene('doze', c, wait + 1.2);
      break;
    case 'plug':
      c.power = w.time + wait;
      relax(c, AFTER.plug, short);
      break;
    case 'song':
      if (!station) { relax(c, IDLE[c.kind], short); break; } // 그사이 악기를 치웠다
      play(station);
      for (const o of w.customers) if (o.state === 'wait') { o.t = Math.max(0, o.t - SONG_CALM); w.floats.push({ kind: 'heart', x: o.x, y: o.y - 0.6, t: -0.3 }); }
      relax(c, AFTER.song, short + 1);
      scene('encore', { x: (c.x + station.x) / 2, y: (c.y + station.y) / 2, wide: true }, 2.5);
      break;
    case 'candle':
      relax(c, AFTER.candle, PARTY_TIME);
      scene('birthday', at, CLAP_AT + 0.8);
      break;
    default:
  }
}
// 피아노나 턴테이블이 노래를 들려준다.
export function play(it) {
  const w = G.world;
  w.song = { id: it.id, from: w.time, until: w.time + SONG_TIME };
  emit('song', it.type);
}
// 다 연주했거나, 연주하는 동안 악기를 치우거나 가게를 옮겼으면 그친다.
export function stopSong() {
  if (!G.world.song) return;
  G.world.song = null;
  emit('song');
}
// 생일: 촛불을 끄면 가게의 모두가 박수를 친다.
function blow({ act }, before) {
  const w = G.world, passed = at => before < at && act.t >= at;
  if (passed(BLOW_AT)) emit('cafe', 'blow');
  if (!passed(CLAP_AT)) return;
  w.party = { from: w.time, until: w.time + PARTY_TIME - CLAP_AT - 0.6 };
  emit('cafe', 'clap');
}

// ───── 라테 아트 ─────

export const pourable = c => c.state === 'ask' && c.request === 'coffee';
// 라테 아트를 몇 번 그려 볼 때까지 커피 말풍선 옆에 "꾹"을 붙인다.
export const teaching = c => G.state.type === 'cafe' && pourable(c) && !G.visit && (G.state.stats.arts || 0) < 3;
// 라테에 그릴 얼굴: 가게에 있는 친구가 차례로 나온다.
function nextFace() {
  const w = G.world, p = w.pets[w.faceN++ % Math.max(1, w.pets.length)];
  return p ? petById(p.id).species : 'schnauzer';
}
// 커피 말풍선을 누르고 있는 동안 우유를 붓는다. 금방 떼면 하트, 조금 더 누르면 나뭇잎, 끝까지 누르면 우리 친구의 얼굴이 그려진다. 망치는 일은 없다.
// at: 커진 잔이 뜨는 곳 { x, y(px), tile: 그 가운데의 칸 }. 손가락에 안 가리는 곳을 화면이 정한다(render-cafe.js의 cupSpot).
export function startPour(c, at) {
  const w = G.world;
  if (w.pour || !pourable(c)) return false;
  w.pour = { id: c.id, t: 0, at, species: nextFace() };
  emit('cafe', 'pour');
  return true;
}
// 가장 쉬운 그림의 단계. 라테 아트 바가 있으면 하트를 건너뛰고 나뭇잎부터 그려진다.
export const firstArt = () => (stationOf('artbar') ? 1 : 0);
// 부은 만큼 그려진 그림의 단계(LATTE의 차례)
export const artOf = pour => Math.max(firstArt(), LATTE.filter(l => pour.t >= l.at).length - 1);
export function endPour() {
  const w = G.world, { pour } = w, c = pour && w.customers.find(o => o.id === pour.id);
  if (!pour) return;
  const art = artOf(pour);
  if (c && pourable(c)) {
    help(c, true, art);
    w.floats.push({ kind: 'latte', art: LATTE[art].art, species: pour.species, at: pour.at, x: c.x, y: c.y, t: 0 });
    if (LATTE[art].art === 'face') {
      w.floats.push({ kind: 'snap', x: c.seat.tx, y: c.seat.ty, t: -1.4 });
      scene('latteface', pour.at.tile, 0.4);
    }
  }
  w.pour = null;
}

// ───── 친구 부르기 ─────

function callPet(c, byHand, tip) {
  relax(c, AFTER.pet, PAT_TIME, { pet: c.want, on: false, wait: 0, byHand, tip });
  const p = bodyOf(c.want);
  if (p && free(p)) sendPet(p, c);
  if (p && byHand) emit('call', petById(p.id));
}
// 부른 친구가 오는 동안. 나르던 것이 있으면 그 일을 마치고 온다. 끝내 못 오면 그 하트는 비워 둔다.
function waitPet(c, dt) {
  const { act } = c, p = bodyOf(act.pet), coming = p?.state === 'lap' && p.host === c.id;
  act.wait += dt;
  if (!p || playing(p) || (!coming && act.wait > CALL_MAX) || (!coming && free(p) && !sendPet(p, c))) nextHeart(c);
}
// 곁에 앉거나 무릎에 올라가러 달려간다. 강아지는 테이블 반대쪽 곁에 앉고, 그 칸이 막혔거나 고양이면 무릎에 올라간다. 길이 없으면 false.
function sendPet(p, c) {
  const { seat, act } = c, { cols: C, rows } = G.state, grid = blockGrid();
  const taken = new Set(G.world.pets.filter(q => q !== p && q.state === 'lap' && !q.on).map(q => { const to = q.path.at(-1) || q; return to.y * C + to.x; }));
  const open = (x, y) => x >= 0 && x < C && y >= 0 && y < rows && !grid[y * C + x] && !taken.has(y * C + x);
  let path = null, on = false;
  if (!PETS[petById(p.id).species].cat) for (const dx of seat.tx === seat.x ? [1, -1] : [seat.x - seat.tx]) {
    const beside = { x: seat.x + dx, y: seat.y };
    if (!path && open(beside.x, beside.y)) path = findPath(Math.round(p.x), Math.round(p.y), (x, y) => x === beside.x && y === beside.y, grid);
    if (path && !path.length) path = [beside]; // 칸 사이를 걷던 중이면 그 칸까지 마저 걷는다
  }
  if (!path) { path = pathBeside(p, seat.x, seat.y); on = true; }
  if (!path) return false;
  Object.assign(p, { state: 'lap', host: c.id, on, sat: false, path, act: null, meet: null, goUse: null, use: null, target: null, fill: null, hurry: act.byHand });
  return true;
}
// 부른 손님에게 간 친구를 dt만큼 움직인다(game.js의 updatePet). 다 쓰다듬었거나 손님이 나갔으면 돌아온다.
export function updateLap(p, dt) {
  const w = G.world, c = w.customers.find(o => o.id === p.host), pet = petById(p.id);
  if (c?.state !== 'rest' || c.act.pet !== p.id) { Object.assign(p, { state: 'idle', t: 1.2, path: [], host: null, on: false, sat: false, wag: 1.2 }); return; }
  if (p.path.length && !stepAlong(p, PET_SPEED * (p.hurry ? 1.8 : 1.2), dt)) return;
  if (!p.sat) {
    p.sat = true;
    if (Math.abs(c.x - p.x) > 0.1) p.dir = c.x > p.x ? 1 : -1;
    Object.assign(c.act, { on: true, t: 0, side: p.on ? 0 : Math.sign(p.x - c.x), purr: 1.1 });
    c.hearts++;
    addXp(1);
    thank(c, c.act.tip, c.act.byHand, 0);
    const today = pet.pats?.day === dayKey() ? pet.pats.n : 0;
    if (!G.visit && today < PATS_PER_DAY) { pet.pats = { day: dayKey(), n: today + 1 }; addLove(pet, 1); }
    emit('cuddle', pet);
    scene('cuddle', { x: (c.x + p.x) / 2, y: c.y }, 1.6);
  }
  p.wag = Math.max(p.wag, 0.3);
  if ((c.act.purr -= dt) <= 0) { c.act.purr = 1.5; w.floats.push({ kind: 'heart', x: (p.on ? c.x : (c.x + p.x) / 2) + Math.random() * 0.6 - 0.3, y: c.y - 0.7, t: 0 }); }
}

// ───── 가구가 바뀐 뒤 ─────

// 진열장을 보던 손님: 진열장이 옮겨졌으면 따라가고, 없어졌거나 앞이 막혔으면 자리로 간다.
export function repathStop(c) {
  const spot = itemById(c.stop.id) && peekSpot(c, c);
  if (!spot) { goSeat(c); return; }
  c.stop = spot.stop;
  if (c.state === 'in') c.path = spot.path.length ? spot.path : [{ x: spot.stop.x, y: spot.stop.y }];
  else { const it = itemById(c.stop.id); Object.assign(c, { x: c.stop.x, y: c.stop.y, path: [], up: it.y < c.stop.y, dir: it.x > c.stop.x ? 1 : -1 }); }
}
// 둘이 아직 테이블을 사이에 두고 마주 보고 있는지
export const facing = c => !!acrossOf(c.seat, [c.pal.seat]);

// ───── 가게 전체 ─────

// 부탁을 배우는 동안 위쪽에 보여 줄 글. 글의 줄 수가 바뀌면 가게가 위아래로 움직여서 손님을 누르기 어려우니, 기다리는 동안에도 비워 두지 않고 모두 한 줄로 쓴다.
export function cafeHint() {
  const asking = request => G.world.customers.find(c => c.state === 'ask' && c.request === request);
  if (G.state.tut === LESSON_POUR) return asking('coffee') ? REQUESTS.coffee.hint : '이번에는 커피 말풍선을 기다려 봐요';
  return asking('pet') ? petHint(asking('pet')) : '말풍선이 뜬 손님을 눌러서 챙겨 주세요';
}
export function petHint(c) {
  return `${josa(bodyOf(c.want) ? petById(c.want).name : '친구', '을', '를')} 찾아요! 손님을 눌러 주세요`;
}

export function tickCafe(dt) {
  const w = G.world;
  if (w.pour) {
    w.pour.t += dt;
    if (w.pour.t >= LATTE.at(-1).at || !w.customers.some(c => c.id === w.pour.id && pourable(c))) endPour();
  }
  if (w.song && (w.time > w.song.until || !itemById(w.song.id))) stopSong();
  if (w.party && w.time > w.party.until) w.party = null;
  if (G.edit || (w.careT -= dt) > 0) return;
  w.careT = 2.5 + Math.random() * 3;
  // 가게에 깔리는 소리: 책장 넘기기, 타자, 고양이의 골골
  const on = { page: c => c.act.kind === 'book', type: c => c.act.kind === 'type' && (c.power != null || c.t > 3), purr: c => c.act.kind === 'pat' && c.act.on && PETS[petById(c.act.pet)?.species]?.cat };
  const sounds = Object.keys(on).filter(name => w.customers.some(c => c.state === 'rest' && !c.host && on[name](c)));
  if (sounds.length) emit('cafe', pick(sounds));
}
