// 목욕탕(6호점, 2.4.0): 손님이 맡긴 강아지와 고양이를 씻기고 말려서 뽀송하게 돌려보낸다. 샴푸 만들기는 다른 가게와 같다(샴푸 솥 = stove).
// 손님(주인)은 의자에 앉아 기다리고, 동물(c.pet)이 온 까닭(data.js의 GUESTS.bath)의 course에 적힌 가구(station)를 차례로 들른다.
//   주인: in(의자로 걸어감) → bath(앉아서 기다림) → out(같이 나감)
//   동물이 하고 있는 일 pet.act: go(다음 가구로 감), hold(다음 가구가 비기를 기다림), home(주인에게 감), meet(주인을 만남), out(나감),
//     run·back(대야에서 도망친 고양이가 뛰어다님, 돌아감), 그 밖에는 가구마다 하는 일(ACTS)
// c: kind 온 까닭, plan 아직 안 끝난 곳들, request·icon·rt 하는 부탁과 말풍선 그림과 부탁한 지 지난 시간(초), order 시키거나 쓴 샴푸, used·price·foam 쓴 샴푸의 값과 거품 색,
//    rub·crown 문지른 거리와 거품 단계(0~3), missed 못 들어준 부탁 수, clean 다 씻었는지, friend 우리 친구를 씻기는 것이면 그 친구의 id(주인이 없다)
// pet: x·y·path·dir·walk 서 있거나 걷는 칸, at 맡아 둔 가구의 id, in 그 안에 들어가 있는지, look 모습(''·dirty·wet·fluff), acts 그 가구에서 남은 일, t 지금 일을 한 시간,
//    need 자리가 없어서 기다리는 가구, foamAt·duck·towel 샴푸·오리·수건이 닿는 때(world.time), bow 리본을 달았는지, glad 웃는 얼굴이 끝나는 때,
//    ran 한 번 도망쳤는지, washed 도망칠 때까지 씻은 시간, rest 뛰다가 쉬는 시간
// 가만히 두어도 친구가 부탁을 들어준다. 못 들어줘도 다음 차례로 넘어간다. 잃는 것은 팁뿐이다. 샴푸가 없으면 맹물로 씻고 조금만 낸다.
import {
  G, WALK_SPEED, emit, fail, level, charm, findPath, blockGrid, stepAlong, nearestFree, bathSeats, leave, addXp, completeGuest, becomeRegular,
  allRecipes, recipeOf, priceOf, itemById, petById, stoves, josa, addLove, rejoice, freshLook, guestBook,
} from './game.js';
import {
  FURN, PETS, GUESTS, SHOP_TYPES, SHOP_RECIPES, BATH_WASH_TIME, BATH_SOAK_TIME, BATH_DRY_TIME, BATH_ASK_TIME, BATH_RUBS, BATH_FOAM_BONUS, BATH_WATER_PRICE, BATH_SPA_PRICE,
  BATH_MILK_PRICE, BATH_XP, BATH_OWN_LOVE, BATH_REQUESTS, BATH_WASHERS, dayKey, widthOf,
} from './data.js';
import { stationOf, handOver, startErrand, runFetch, scene, HELP_AFTER } from './care.js';
import { playing, endPlay } from './play.js';
import { bump } from './daily.js';

// 첫 안내(state.tut): 40 비누 만들기, 41 꺼내기, 42 비누 주기, 43 문지르기, 44 드라이룸 열기, 45 끝
export const LESSON_BATH = 40, LESSON_BATH_END = 45;
export const LESSON_RUB = 43;
const LESSON_TAKE = 41, LESSON_SOAP = 42, LESSON_DOOR = 44;
const lesson = () => (G.state.tut >= LESSON_BATH && G.state.tut < LESSON_BATH_END ? G.state.tut : 0); // 배우고 있는 번호. 다 배웠거나 구경하는 가게면 0
const LESSON_WAIT = 12; // 배우는 동안에는 친구가 이만큼 기다렸다가 나선다(초)
const OWN_WAIT = 6; // 우리 친구를 씻길 때는 직접 해 볼 틈을 더 준다(초)

const PET_WALK = 2.4, CAT_RUN = 3.4; // 칸/초
const CAT_REST = 1.1; // 도망친 고양이가 한 번 뛰고 나서 숨을 고르는 시간(초). 이때 누르기 쉽다
const MAX_GUESTS = 6, WAITING_MAX = 2; // 가게 안의 손님 수, 그 가운데 씻을 자리가 나기를 기다리는 손님 수
const RETRY = 0.3; // 빈자리를 다시 찾는 간격(초)
const HOLD_MAX = 60; // 자리가 나기를 이만큼 기다리면 그 차례는 건너뛴다(초)
export const NO_SOAP_AFTER = 8; // 만들어 둔 샴푸가 없으면 이만큼 기다렸다가 맹물로 씻는다(초)
const CAT_RUN_AT = 3; // 고양이는 거품이 나고 이만큼 지나면 도망친다(초)
const MILK_CHANCE = 0.3;
const PRINT_EVERY = 0.22; // 흙투성이 동물이 발자국을 찍는 간격(초)
export const PRINT_TIME = 5; // 발자국이 남아 있는 시간(초)

// 가구마다 차례로 하는 일. 부탁(BATH_REQUESTS)이면 들어줄 때까지 기다리고, 나머지는 TIMES만큼 걸린다.
const ACTS = {
  tub: ['duck', 'soap', 'wash', 'towel'], basin: ['soap', 'wash', 'towel'], spa: ['towel', 'soak'], dryer: ['dry', 'door', 'pop'],
  brush: ['brush', 'groom'], ribbon: ['ribbon', 'groom'], photo: ['photo', 'groom'],
};
const TIMES = { calm: 0.8, wrap: 0.7, shake: 1.2, wash: BATH_WASH_TIME, soak: BATH_SOAK_TIME, dry: BATH_DRY_TIME, pop: 0.9, groom: 2.4, meet: 1.5 };

const rand = n => Math.floor(Math.random() * n);
const pick = list => list[rand(list.length)];
const cell = v => Math.max(0, Math.round(v));
const placesOf = station => G.state.items.filter(it => FURN[it.type].station === station);
const has = need => !!stationOf(need) || placesOf(need).length > 0;
const washing = station => BATH_WASHERS.includes(station);

// ───── 길 ─────

// 그 가구(또는 칸)의 바로 옆 빈 칸까지 가는 길. 문 밖에 있으면 문 앞 칸부터 걷는다. 길이 없으면 null.
function wayTo(from, { type, x, y }) {
  const grid = blockGrid(), C = G.state.cols, w = type ? widthOf(type) : 1;
  const beside = (tx, ty) => !grid[ty * C + tx] && ((ty === y && (tx === x - 1 || tx === x + w)) || (tx >= x && tx < x + w && Math.abs(ty - y) === 1));
  const path = findPath(cell(from.x), cell(from.y), beside, grid);
  return path && (from.y < 0 ? [{ x: G.state.door, y: 0 }, ...path] : path);
}
const near = c => ({ x: cell(c.x), y: cell(c.y) });

// 동물이 보이는 자리(칸, 소수까지). 말풍선이 뜨고 손가락으로 누르는 곳이다. 두 칸짜리 온천탕에서는 왼쪽에, 포토존에서는 가운데에 있다.
export function bathSpot({ pet: p }) {
  const it = p.in && itemById(p.at);
  if (!it) return { x: p.x, y: p.y, station: null };
  const { station } = FURN[it.type];
  return { x: it.x + (station === 'spa' ? 0.4 : station === 'photo' ? 0.5 : 0), y: it.y, station };
}

// ───── 손님 ─────

const isCat = species => !!PETS[species].cat;
const CATS = Object.keys(PETS).filter(isCat), DOGS = Object.keys(PETS).filter(id => !isCat(id));

const newPet = (species, look, x, y) => ({
  species, look, x, y, path: [], dir: -1, up: false, walk: 0, at: null, in: false, act: 'hold', acts: [], t: 0, need: null, retry: 0, print: 0, foamAt: 0, duck: null, towel: null, bow: false, glad: 0,
});
const newGuest = (kind, pet, rest) => ({
  id: G.world.nextCid++, bath: true, kind, pet, plan: [...GUESTS.bath[kind].course], mate: null, dir: 1, up: false, walk: 0, t: 0, claim: null,
  request: null, icon: null, rt: 0, order: null, used: false, price: null, foam: null, rub: 0, suds: 0, crown: 0, missed: 0, clean: false, face: null, friend: null, ...rest,
});

// 문으로 들어오는 새 손님. 앉을 자리나 씻길 곳이 없으면 null. returning: 다시 온 손님이면 손님 도감의 그 손님(전에 데려온 동물과 같이 온다)
export function newBathGuest(returning) {
  const w = G.world, { door } = G.state;
  if (w.customers.length >= MAX_GUESTS || w.customers.filter(c => c.pet.act === 'hold' && !c.clean).length >= WAITING_MAX) return null;
  const taken = new Set(w.customers.filter(c => c.seat && c.state !== 'out').map(c => c.seat.key));
  const seats = bathSeats().filter(s => !taken.has(s.key)).map(seat => ({ seat, path: findPath(door, 0, (x, y) => x === seat.x && y === seat.y) })).filter(s => s.path);
  if (!seats.length) return null;
  const petOf = g => (g?.pet && PETS[g.pet] ? g.pet : null), look = returning?.look ?? freshLook(), species = petOf(returning);
  // 고양이 대야와 온천탕은 하나씩이라, 비어 있을 때만 그 손님이 온다. 욕조는 차 있어도 곁에서 기다린다. 가구에 막혀 갈 수 없는 곳을 쓰는 손님은 안 온다.
  const used = new Set(w.customers.map(c => c.pet.at)), open = station => placesOf(station).some(it => (station === 'tub' || !used.has(it.id)) && wayTo({ x: door, y: -1 }, it));
  const kinds = Object.entries(GUESTS.bath).filter(([id, k]) => (!k.needs || has(k.needs)) && open(k.course[0]) && (id !== 'cat' || !species || isCat(species)) && (!lesson() || id === 'walk'));
  if (!kinds.length) return null;
  let k = Math.random() * kinds.reduce((sum, [, v]) => sum + v.weight, 0);
  const [kind] = kinds.find(([, v]) => (k -= v.weight) < 0) || kinds[0], { seat, path } = pick(seats);
  // 도감에 있는 사람은 별이 없는 날에도 같은 동물을 데려온다. 고양이를 씻기러 온 날만 고양이를 데려온다(강아지를 데려온 사람만 아는 가게에도 고양이 손님이 끊기지 않게).
  const mine = petOf(guestBook().find(g => g.look === look)), animal = species || (kind !== 'cat' && mine) || pick(kind === 'cat' || Math.random() < 0.15 ? CATS : DOGS);
  // 주인이 먼저 들어오고 동물이 바로 뒤따라 들어온다.
  const c = newGuest(kind, newPet(animal, kind === 'spa' ? '' : 'dirty', door, -1.6), { look, seat, x: door, y: -1, path: [{ x: door, y: 0 }, ...path], state: 'in' });
  if (!go(c)) c.pet.path = wayTo(c.pet, seat) || []; // 씻을 자리가 없으면 주인 곁에서 기다린다
  return c;
}

// ───── 우리 친구 씻기기 ─────

export const washedToday = pet => pet.washed === dayKey();
// 목욕탕에서 우리 친구를 씻긴다(하루 한 번). 손님 동물과 똑같이 욕조와 드라이룸을 거친다. 시작했으면 true.
export function bathOwn(petId) {
  const w = G.world, pet = petById(petId), p = w.pets.find(q => q.id === petId);
  if (G.visit || G.edit || !SHOP_TYPES[G.state.type].bath) return false;
  if (!p) return fail(`${josa(pet.name, '은', '는')} 지금 다른 가게를 맡고 있어요`);
  if (p.state === 'bath') return fail(`${josa(pet.name, '은', '는')} 지금 씻는 중이에요`);
  if (washedToday(pet)) return fail(`${josa(pet.name, '은', '는')} 오늘 벌써 씻었어요. 내일 또 씻겨 주세요`);
  if (!placesOf('tub').length) return fail('꾸미기에서 욕조를 먼저 놓아 주세요');
  if (!allRecipes().some(r => G.state.stock[r.id] > 0)) return fail('씻길 샴푸가 없어요. 샴푸 솥에서 먼저 만들어 주세요'); // 하루 한 번뿐이라 맹물로 씻기지 않는다
  if (playing(p)) endPlay();
  const c = newGuest('walk', newPet(pet.species, '', p.x, p.y), { friend: petId, look: 0, seat: null, x: p.x, y: p.y, path: [], state: 'bath' });
  if (!go(c)) return fail('빈 욕조가 없어요. 조금 있다가 다시 해 봐요');
  for (const o of w.customers) if (o.claim === petId) o.claim = null; // 챙기러 가던 손님은 다른 친구에게 맡긴다
  hide(p);
  w.customers.push(c);
  return true;
}
// 씻는 동안에는 가게를 돌아다니는 몸을 감춘다(updatePet과 render.js가 'bath'면 건너뛴다).
const hide = p => Object.assign(p, { state: 'bath', path: [], target: null, act: null, meet: null, goUse: null, fill: null, errand: null, carry: null, eat: null });
export const beingWashed = id => G.world.customers.some(c => c.friend === id);
function washedOwn(c) {
  const pet = petById(c.friend);
  pet.washed = dayKey();
  addLove(pet, BATH_OWN_LOVE);
}
// 다 씻은 친구가 가게로 돌아온다. 씻기 전에 욕조가 없어졌으면 그냥 나오고, 오늘 다시 씻길 수 있다.
function comeOut(c) {
  const w = G.world, p = w.pets.find(q => q.id === c.friend), at = nearestFree(cell(c.pet.x), cell(c.pet.y));
  c.state = 'gone';
  Object.assign(p, { x: at.x, y: at.y, state: 'idle', t: 2 });
  if (!c.clean) { fail(`${josa(petById(c.friend).name, '은', '는')} 씻지 못하고 나왔어요. 빈 욕조가 있을 때 다시 씻겨 주세요`); return; }
  p.spin = 0.8;
  rejoice(p, 3);
  for (let i = 0; i < 3; i++) w.floats.push({ kind: 'heart', x: at.x + (i - 1) * 0.45, y: at.y - 0.6, t: -i * 0.12 });
  washedOwn(c);
  emit('bathOwn', petById(c.friend));
}

// ───── 다음 차례 ─────

// 다음 가구로 보낸다. 빈 가구가 없으면 있던 자리에서 기다린다(false). 다 들렀으면 주인에게 간다.
function go(c) {
  const p = c.pet;
  while (c.plan.length) {
    const want = c.plan[0], places = placesOf(want);
    if (!places.length) {
      if (washing(want) && !c.clean) { c.plan = placesOf('tub').length ? ['tub', ...c.plan.slice(1)] : []; continue; } // 씻을 곳을 치웠으면 욕조로, 욕조도 없으면 그냥 간다
      if (want === 'dryer' && c.clean && p.look === 'wet') { // 드라이룸이 없으면 털고 간다. 드라이룸 안내도 여기서 끝난다
        if (G.state.tut === LESSON_DOOR && c.friend == null) G.state.tut = LESSON_BATH_END;
        p.acts = ['shake'];
        begin(c);
        return true;
      }
      c.plan.shift();
      continue;
    }
    const used = new Set(G.world.customers.filter(o => o !== c && o.state !== 'out').map(o => o.pet.at));
    let best = null;
    for (const it of places) {
      const path = !used.has(it.id) && wayTo(p, it);
      if (path && (!best || path.length < best.path.length)) best = { it, path };
    }
    p.need = best ? null : want;
    if (!best) return false;
    Object.assign(p, { at: best.it.id, in: false, path: best.path, act: 'go', acts: [], t: 0 });
    return true;
  }
  goHome(c);
  return true;
}

// 맡아 둔 가구에 들어가서 거기서 할 일을 시작한다.
function enter(c) {
  const p = c.pet, it = itemById(p.at), { station } = FURN[it.type];
  Object.assign(p, { in: true, acts: [...ACTS[station]] });
  if (washing(station)) { splash(c, 3); emit('bath', 'splash'); }
  begin(c);
}

// 그 가구에서 남은 일 가운데 다음 것을 시작한다. 다 했으면 다음 가구로 간다.
function begin(c) {
  const p = c.pet, act = p.acts.shift();
  Object.assign(c, { request: null, claim: null, rt: 0 });
  Object.assign(p, { act: act || 'hold', t: 0, retry: 0 });
  if (!act) { // hold가 바로 다음 가구를 찾는다. 욕조에서 나온 뒤에만 자리를 비운다(드라이룸이 빌 때까지는 욕조 안에서 기다린다)
    if (!p.in) p.at = null;
    c.plan.shift();
    return;
  }
  if (act === 'duck' && !(c.kind === 'scared' && stationOf('duck'))) return begin(c);
  if (act === 'soap' && c.used) return begin(c); // 씻다가 욕조를 옮긴 손님은 샴푸를 또 쓰지 않는다
  if (act === 'towel' && !stationOf('towel')) { if (c.kind !== 'spa') p.acts.unshift('shake'); return begin(c); }
  if (BATH_REQUESTS[act]) ask(c, act);
  else if (act === 'pop') pop(c);
  else if (act === 'shake') { splash(c, 7); emit('bath', 'shake'); }
}

function ask(c, request) {
  Object.assign(c, { request, icon: BATH_REQUESTS[request].icon, rt: 0, claim: null });
  if (request === 'soap') pickSoap(c);
  emit('bathAsk', c);
}

// 시킬 샴푸를 고른다: 만들어 둔 것 가운데 다른 손님이 이미 시킨 몫을 뺀 것. 다시 온 손님은 지난번 것을 또 찾는다. 만들어 둔 것이 없으면 order는 null이고 말풍선이 흐리다.
function pickSoap(c) {
  const taken = id => G.world.customers.filter(o => o !== c && o.request === 'soap' && o.order === id).length;
  const have = allRecipes().filter(r => G.state.stock[r.id] > taken(r.id));
  const r = (c.specialRequest?.kind === 'favorite' && have.find(o => o.id === c.specialRequest.target)) || pick(have);
  Object.assign(c, { order: r?.id ?? null, icon: (r || SHOP_RECIPES.bath[0]).icon });
}

// 그 손님이 내는 값(부탁을 들어준 팁을 정할 때 쓴다). 아직 샴푸를 안 받았으면 지금 레벨의 가장 좋은 샴푸로 친다.
const worth = c => c.price ?? (c.kind === 'spa' ? BATH_SPA_PRICE : priceOf(SHOP_RECIPES.bath.filter(r => r.lv <= level()).at(-1)));

// 부탁을 들어준다. byHand: 플레이어가 누른 것(친구가 한 것과 구분한다). 들어줬으면 true.
export function bathHelp(c, byHand = false) {
  const kind = c?.request;
  if (!kind) return false;
  const s = G.state, w = G.world, p = c.pet, { from, tip } = BATH_REQUESTS[kind];
  if (kind === 'soap') {
    if (!(s.stock[c.order] > 0)) return byHand ? fail('만들어 둔 샴푸가 없어요. 샴푸 솥을 눌러 만들어 주세요') : false;
    s.stock[c.order]--;
    const r = recipeOf(c.order);
    Object.assign(c, { used: true, price: priceOf(r), foam: r.foam || 'white' });
  }
  const { x, y } = bathSpot(c), pay = tip && c.friend == null ? Math.max(2, Math.round(worth(c) * tip)) : 0;
  const at = w.time + handOver({ x, y, icon: c.icon }, sourceOf(from), pay, byHand);
  bump('bathHelp');
  if (kind === 'soap') {
    p.foamAt = at;
    if (s.tut === LESSON_SOAP) s.tut = LESSON_RUB;
  } else if (kind === 'duck') { p.duck = at; p.acts.unshift('calm'); } else if (kind === 'towel') { p.towel = at; p.acts.unshift('wrap'); }
  p.glad = at + 1.5;
  emit('bathHelp', { kind, byHand });
  if (kind === 'catch') comeBack(c); else begin(c);
  if (kind === 'towel' && c.kind === 'spa') scene('sheep', { x, y: y - 0.4 }, 2.5);
  return true;
}
// 부탁한 것을 가져오는 가구: 샴푸는 진열장이 있으면 거기서, 없으면 솥에서 가져온다.
const sourceOf = from => (from === 'stove' ? stationOf('shampoo') || stoves()[0] : from ? stationOf(from) : null);

// 끝내 못 들어준 부탁: 만들어 둔 샴푸는 주인이 가져다 쓰고 없으면 맹물로 씻는다. 수건이 없으면 털고, 나머지는 건너뛴다.
function pass(c) {
  const p = c.pet, kind = c.request;
  c.missed++;
  if (kind === 'soap' && bathHelp(c)) return;
  if (kind === 'soap') Object.assign(c, { order: null, price: BATH_WATER_PRICE });
  else if (kind === 'towel' && c.kind !== 'spa') p.acts.unshift('shake');
  else if (kind === 'brush' || kind === 'ribbon' || kind === 'photo') p.acts = [];
  if (kind === 'catch') comeBack(c); else begin(c);
}

// ───── 거품 ─────

// 샴푸로 씻고 있는지(soapy). 그 가운데 거품이 나 있어서 문지를 수 있는지(foamy)
export const soapy = c => !!c.foam && c.pet.act === 'wash';
export const foamy = c => soapy(c) && G.world.time >= c.pet.foamAt;
// 거품이 난 동물을 dist픽셀만큼 문지른다. 거품이 모자, 뿔, 왕관으로 커지고, 커진 만큼 값을 더 받는다. 안 해도 씻긴다.
export function rubBath(c, dist) {
  if (!foamy(c)) return false;
  const w = G.world, spot = bathSpot(c);
  c.rub += dist;
  c.pet.glad = w.time + 1.5;
  if ((c.suds += dist) > 14) {
    c.suds = 0;
    w.floats.push({ kind: 'soap', big: rand(3) === 0, x: spot.x + Math.random() - 0.5, y: spot.y - 0.5, t: 0 });
    emit('bath', 'rub');
  }
  const crown = BATH_RUBS.filter(n => c.rub >= n).length;
  if (crown <= c.crown) return true;
  c.crown = crown;
  if (G.state.tut === LESSON_RUB) G.state.tut = LESSON_DOOR;
  for (let i = 0; i < crown; i++) w.floats.push({ kind: 'heart', x: spot.x + (i - (crown - 1) / 2) * 0.5, y: spot.y - 1, t: -i * 0.1 });
  emit('bathFoam', crown);
  if (crown === BATH_RUBS.length) {
    if (c.friend == null) bump('bathFoam');
    scene('crown', { x: spot.x, y: spot.y - 0.2 }, 1.3);
  }
  return true;
}

// ───── 움직이기 ─────

function splash(c, n) {
  const { x, y } = bathSpot(c);
  for (let i = 0; i < n; i++) G.world.floats.push({ kind: 'drop', x, y: y - 0.3, dx: (i - (n - 1) / 2) * (2.4 / n), t: -Math.random() * 0.25 });
}
// 드라이룸에서 부푼 채로 펑 하고 나온다.
function pop(c) {
  const w = G.world, p = c.pet, it = itemById(p.at);
  Object.assign(p, { in: false, look: 'fluff', towel: null, glad: Infinity });
  if (it) p.dir = p.x >= it.x ? 1 : -1;
  w.floats.push({ kind: 'burst', x: p.x, y: p.y, t: 0 }, { kind: 'heart', x: p.x - 0.4, y: p.y - 1, t: -0.2 }, { kind: 'heart', x: p.x + 0.4, y: p.y - 1.1, t: -0.35 });
  if (G.state.tut === LESSON_DOOR && c.friend == null) { G.state.tut = LESSON_BATH_END; emit('bathLesson'); }
  emit('bath', 'pop');
  scene('pop', { x: p.x, y: p.y }, 0.35);
}
// 고양이가 거품을 묻힌 채 대야에서 뛰어나와 가게를 뛰어다닌다. 누르거나 친구가 데려오면 돌아간다.
function runAway(c) {
  const p = c.pet;
  Object.assign(p, { ran: true, washed: p.t, in: false, act: 'run', t: 0, path: dash(p), rest: 0, look: 'wet' });
  splash(c, 5);
  ask(c, 'catch');
  scene('foamcat', p, 0.9); // 뛰어다니는 곳을 그때그때 따라가며 찍는다
}
function comeBack(c) {
  const p = c.pet, it = itemById(p.at);
  Object.assign(c, { request: null, claim: null, rt: 0 });
  Object.assign(p, { act: 'back', t: 0, path: (it && wayTo(p, it)) || [] });
}
// 다시 뛰어갈 곳. 가까운 칸은 뛰어다니는 것처럼 보이지 않아서 먼 칸을 고른다.
function dash(p) {
  const { cols, rows } = G.state;
  for (let i = 0; i < 6; i++) {
    const to = nearestFree(rand(cols), rand(rows)), path = Math.abs(to.x - p.x) + Math.abs(to.y - p.y) > 2 && findPath(cell(p.x), cell(p.y), (x, y) => x === to.x && y === to.y);
    if (path) return path;
  }
  return [];
}

function goHome(c) {
  const p = c.pet;
  Object.assign(p, { at: null, in: false, need: null, act: 'home', t: 0, path: c.friend != null ? [] : wayTo(p, near(c)) || [] });
}
// 주인을 만난다. 뽀송해졌으면 주인이 깜짝 놀라고, 값을 낸 뒤 같이 나간다.
function meet(c) {
  const p = c.pet, wow = p.look === 'fluff';
  Object.assign(p, { act: 'meet', t: 0 });
  if (Math.abs(c.x - p.x) > 0.1) p.dir = c.x > p.x ? 1 : -1;
  c.face = c.clean ? 'smile' : null;
  if (wow) G.world.floats.push({ kind: 'bang', x: c.x, y: c.y, t: 0 });
  if (c.clean) for (let i = 0; i < 2; i++) G.world.floats.push({ kind: 'heart', x: c.x + (i ? 0.4 : -0.4), y: c.y - 0.8, t: -0.35 - i * 0.15 });
}
function goOut(c) {
  const p = c.pet, { door } = G.state, path = findPath(cell(p.x), cell(p.y), (x, y) => x === door && y === 0);
  Object.assign(p, { act: 'out', at: null, in: false, path: path ? [...path, { x: door, y: -1 }] : [] });
  Object.assign(c, { request: null, claim: null });
  leave(c);
}

// 지금 하는 일을 dt만큼 한다.
function act(c, dt) {
  const w = G.world, p = c.pet, before = p.t, t = (p.t += dt), passed = at => before < at && t >= at;
  if (c.request) {
    // 배우는 동안에는 비누가 다 될 때까지 기다려 준다.
    if (c.request === 'soap' && !(G.state.stock[c.order] > 0)) {
      if ((p.retry -= dt) <= 0) { p.retry = RETRY; pickSoap(c); }
      if (c.order == null) {
        if (c.friend != null || !lesson() || lesson() >= LESSON_RUB) { if ((c.rt += dt) > NO_SOAP_AFTER) pass(c); }
        return;
      }
    }
    if ((c.rt += dt) > BATH_ASK_TIME) { pass(c); return; }
    if (p.act === 'run') {
      if (p.rest > 0) p.rest -= dt;
      else if (stepAlong(p, CAT_RUN, dt)) Object.assign(p, { path: dash(p), rest: CAT_REST });
      if (p.rest <= 0 && (p.print -= dt) <= 0) { p.print = 0.18; w.floats.push({ kind: 'soap', big: false, x: p.x, y: p.y, t: 0 }); }
    }
    return;
  }
  switch (p.act) {
    case 'go':
      if (stepAlong(p, PET_WALK, dt)) enter(c);
      return;
    case 'back':
      if (!stepAlong(p, CAT_RUN * 0.8, dt)) return;
      Object.assign(p, { in: true, act: 'wash', t: p.washed });
      splash(c, 3);
      emit('bath', 'splash');
      return;
    case 'hold':
      if (p.path.length) stepAlong(p, PET_WALK, dt);
      if ((p.retry -= dt) > 0) return;
      p.retry = RETRY;
      if (go(c) || t < HOLD_MAX) return;
      // 오래 기다려도 자리가 안 났다: 아직 못 씻었으면 그냥 나가고, 씻었으면 그 차례를 건너뛴다.
      c.missed++;
      if (c.clean) c.plan.shift(); else { c.plan = []; c.sad = true; emit('miss'); }
      p.t = 0;
      return;
    case 'home':
      if (!stepAlong(p, PET_WALK, dt)) return;
      if (c.friend != null) comeOut(c); else if (c.state === 'bath') meet(c);
      return;
    case 'meet':
      if (t < TIMES.meet) return;
      if (c.clean) payBath(c);
      goOut(c);
      return;
    case 'wash':
      if (c.kind === 'cat' && !p.ran && passed(CAT_RUN_AT)) { runAway(c); return; }
      if (passed(BATH_WASH_TIME * 0.4)) p.look = 'wet';
      break;
    case 'groom':
      groom(c, passed, t);
      break;
    default:
  }
  if (t < TIMES[p.act]) return;
  if (p.act === 'wash' || p.act === 'soak') {
    c.clean = true;
    p.look = 'wet';
    if (G.state.tut === LESSON_RUB) G.state.tut = LESSON_DOOR; // 안 문질러도 넘어간다
  }
  begin(c);
}
// 마무리: 빗질하면 털이 뭉쳐 떨어지고, 리본을 달면 한 바퀴 돌고, 포토존에서는 사진을 찍는다.
function groom(c, passed, t) {
  const w = G.world, p = c.pet, spot = bathSpot(c), kind = spot.station;
  if (kind === 'brush') {
    for (const at of [0.2, 0.8, 1.4, 2]) if (passed(at)) { w.floats.push({ kind: 'fur', x: spot.x + (at % 1.2 < 0.5 ? -0.5 : 0.5), y: spot.y - 0.2, t: 0 }); emit('bath', 'brush'); }
    if (passed(1.4)) scene('furball', spot, 0.2);
  } else if (kind === 'ribbon' && passed(0.4)) { p.bow = true; emit('bath', 'ribbon'); } else if (kind === 'photo' && passed(1.2)) {
    w.floats.push({ kind: 'shine', x: spot.x, y: spot.y, t: 0 });
    emit('bath', 'photo');
    scene('portrait', { x: spot.x, y: spot.y - 0.2 }, 0.5);
  }
  if (t > 0.4) p.glad = Infinity;
}

// 값을 받는다: 샴푸 값(온천 손님은 온천 값)에 거품을 키운 만큼 더 받는다. 분위기가 좋으면 팁을 준다. 바나나 우유 냉장고가 있으면 하나 사 가기도 한다.
function payBath(c) {
  const s = G.state, price = Math.round((c.price ?? BATH_SPA_PRICE) * (1 + BATH_FOAM_BONUS * c.crown));
  const tip = Math.random() < Math.min(0.6, charm() * 0.03) ? Math.max(1, Math.round(price * 0.15)) : 0;
  c.milk = !!stationOf('milk') && Math.random() < MILK_CHANCE;
  const pay = price + tip + (c.milk ? BATH_MILK_PRICE : 0);
  s.coins += pay;
  s.stats.sold++;
  s.stats.earned += pay;
  bump('bathWash');
  bump('sell');
  bump('earn', pay);
  G.world.floats.push({ kind: 'coin', n: pay, x: c.x, y: c.y, t: 0 });
  emit('sale');
  addXp(BATH_XP[c.crown]);
  completeGuest(c, !c.missed);
  // 거품을 끝까지 키워 주고 부탁을 다 들어준 손님은 단골이 된다.
  if (!c.missed && c.crown === BATH_RUBS.length) { s.stats.happy++; becomeRegular(c); }
}

export function updateBath(c, dt) {
  const w = G.world, p = c.pet;
  if (c.friend != null) {
    // 씻는 동안 친구의 몸은 감춰 둔다. 그사이 점장으로 떠났으면 그만둔다.
    const body = w.pets.find(q => q.id === c.friend);
    if (!body) { c.state = 'gone'; return; }
    if (body.state !== 'bath') hide(body);
  }
  if (p.look === 'dirty' && p.act !== 'run' && p.path.length && (p.print -= dt) <= 0) { p.print = PRINT_EVERY; w.prints.push({ x: p.x, y: p.y, t: 0 }); }
  if (c.state === 'out') {
    const owner = stepAlong(c, WALK_SPEED, dt), pet = stepAlong(p, PET_WALK, dt);
    if (owner && pet) c.state = 'gone';
    return;
  }
  if (c.state === 'in' && stepAlong(c, WALK_SPEED, dt)) Object.assign(c, { state: 'bath', up: false });
  act(c, dt);
}

// 가게를 옮기거나 문을 닫을 때: 다 씻은 손님은 값을 낸다. 우리 친구는 씻은 것으로 친다.
export function settleBath(c) {
  if (!c.clean || c.state === 'out') return;
  if (c.friend != null) washedOwn(c); else payBath(c);
}

// 가구가 바뀐 뒤 손님과 동물을 새 배치에 맞춘다. 앉은 의자와 들어가 있던 욕조가 옮겨졌으면 따라가고, 없어졌으면 다른 자리를 찾는다.
export function repathBath(c) {
  const p = c.pet, stay = o => Object.assign(o, nearestFree(cell(o.x), cell(o.y)), { path: [] });
  c.claim = null;
  if (c.state === 'gone') return;
  if (c.state === 'out') { goOut(c); return; }
  if (c.friend == null) {
    const seats = bathSeats(), taken = new Set(G.world.customers.filter(o => o !== c && o.seat && o.state !== 'out').map(o => o.seat.key));
    const way = seat => findPath(cell(c.x), cell(c.y), (x, y) => x === seat.x && y === seat.y);
    const same = c.seat && seats.find(s => s.key === c.seat.key);
    if (same && c.state === 'bath') Object.assign(c, { seat: same, x: same.x, y: same.y, path: [] });
    else {
      const seat = [same, ...seats.filter(s => !taken.has(s.key))].find(s => s && way(s));
      if (seat) Object.assign(c, { seat, state: 'in', path: way(seat).length ? way(seat) : [{ x: seat.x, y: seat.y }] });
      else { c.seat = null; c.state = 'bath'; stay(c); } // 앉을 자리가 없으면 서서 기다린다
    }
  }
  const it = p.at == null ? null : itemById(p.at);
  if (p.at != null && !it) {
    // 들어가 있던 가구가 없어졌다. 거기서 할 일을 다 못 했으면 같은 가구를 다시 찾는다.
    if (washing(c.plan[0]) ? c.clean : c.plan[0] !== 'dryer') c.plan.shift();
    Object.assign(c, { request: null, rt: 0 });
    Object.assign(p, { at: null, in: false, act: 'hold', acts: [], t: 0, retry: 0 });
  }
  if (p.in || p.act === 'pop') {
    const beside = wayTo({ ...nearestFree(it.x, it.y) }, it);
    Object.assign(p, beside?.at(-1) || nearestFree(it.x, it.y), { path: [] });
    return;
  }
  stay(p);
  if (p.act === 'go' || p.act === 'back') {
    const path = wayTo(p, it);
    if (path) p.path = path; else Object.assign(p, { at: null, act: 'hold', acts: [], t: 0, retry: 0 });
  } else if (p.act === 'home') p.path = c.friend != null ? [] : wayTo(p, near(c)) || [];
}

// 직접 만든 샴푸를 지울 때: 시키기만 한 손님은 다른 것을 고르고, 쓰고 있는 손님은 그대로 씻는다(값은 받을 때 적어 뒀다).
export function forgetSoap(id) {
  for (const c of G.world.customers) if (c.bath && c.order === id) { c.order = null; if (c.request === 'soap') pickSoap(c); }
}

// ───── 동물 친구의 심부름 ─────

// 부탁한 지 이만큼 지나면 친구가 나선다(초).
const patient = ({ request, friend }) => ((request === 'soap' && lesson() === LESSON_SOAP) || (request === 'door' && lesson() === LESSON_DOOR) ? LESSON_WAIT : friend != null ? OWN_WAIT : HELP_AFTER);
const wanted = c => !!c.request && (c.request !== 'soap' || G.state.stock[c.order] > 0);
const byPet = c => { const { x, y } = bathSpot(c), it = c.pet.in && itemById(c.pet.at); return it || { x: cell(x), y: cell(y) }; };
// 부탁 하나를 맡는다. 다른 친구가 맡은 것은 건너뛴다. 맡았으면 true.
export function takeBath(p) {
  for (const c of G.world.customers) {
    if (!wanted(c) || c.claim != null || c.rt < patient(c)) continue;
    const { from } = BATH_REQUESTS[c.request], source = sourceOf(from);
    if (from && !source) continue; // 그사이 가구를 치웠다
    if (!startErrand(p, c, source ? 'fetch' : 'bring', wayTo(p, source || byPet(c)))) continue;
    c.claim = p.id;
    return true;
  }
  return false;
}
export function runBath(p, speed, dt) {
  const c = G.world.customers.find(o => o.id === p.target);
  // 도망 다니는 고양이는 쫓아간다. 코앞까지 가야 잡는다.
  if (c?.request === 'catch') {
    if (!stepAlong(p, speed * 1.3, dt)) return;
    const path = Math.hypot(c.pet.x - p.x, c.pet.y - p.y) > 1.6 && wayTo(p, byPet(c));
    if (path?.length) { p.path = path; return; }
  }
  runFetch(p, speed, dt, { wanted, give: o => bathHelp(o), beside: q => wayTo(q, byPet(c)) });
}

// 부탁과 상관있는 가구를 눌렀을 때: 그것을 기다리는 손님이 있으면 챙긴다. 챙겼으면 true.
export function bathStation(it) {
  const f = FURN[it.type], c = G.world.customers.find(o => wanted(o) && (o.pet.at === it.id || (f.role && BATH_REQUESTS[o.request].from === f.role) || (f.role === 'shampoo' && o.request === 'soap')));
  return bathHelp(c, true);
}

// ───── 가게 전체 ─────

export function tickBath(dt) {
  const w = G.world, s = G.state;
  for (const f of w.prints) f.t += dt;
  if (w.prints.length && w.prints[0].t > PRINT_TIME) w.prints = w.prints.filter(f => f.t < PRINT_TIME);
  // 비누 만들기 안내는 가게 모습을 보고 나아간다. 먼저 만들어 두었거나 그사이 다 썼어도 안내가 맞는다.
  if (s.tut >= LESSON_BATH && s.tut <= LESSON_SOAP) {
    s.tut = allRecipes().some(r => s.stock[r.id] > 0) ? LESSON_SOAP : stoves().some(st => st.cook) ? LESSON_TAKE : LESSON_BATH;
  }
  // 가게에 깔리는 소리: 드라이룸이 돌아가거나, 욕조에서 거품이 뽀글거린다.
  if (G.edit || (w.bathT -= dt) > 0) return;
  w.bathT = 2.2 + Math.random() * 1.6;
  const doing = act => w.customers.some(c => c.pet.act === act);
  if (doing('dry') && Math.random() < 0.6) emit('bath', 'dry'); else if (doing('wash') || doing('soak')) emit('bath', 'bubble');
}

export function bathHint() {
  const asking = kind => G.world.customers.find(c => c.request === kind);
  switch (G.state.tut) {
    case LESSON_BATH: return stoves().length ? '샴푸 솥을 눌러 첫 비누를 만들어 보세요' : '꾸미기에서 샴푸 솥을 놓아 보세요';
    case LESSON_TAKE: return '다 되면 샴푸 솥을 눌러 꺼내요';
    case LESSON_SOAP: return asking('soap') ? BATH_REQUESTS.soap.hint : '곧 손님이 와요. 말풍선이 뜨면 눌러서 샴푸를 줘요';
    case LESSON_RUB: return '거품이 났어요! 손가락으로 살살 문질러 보세요';
    case LESSON_DOOR: return asking('door') ? BATH_REQUESTS.door.hint : asking('soap') ? BATH_REQUESTS.soap.hint : '다 씻으면 드라이룸에서 마르면서 털이 부풀어요';
    default: return '';
  }
}
