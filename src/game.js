// 게임 상태와 규칙. 화면(DOM, canvas)은 모른다. 바뀐 일은 on()으로 알린다.
import {
  RECIPE, CUSTOM_TIERS, MAX_CUSTOM, CUSTOM_NAME_MAX, FURN, FLOORS, WALLS,
  PETS, PET_SLOTS, PET_NAME_MAX, START_ROWS, START_COLS, START_DOOR, EXPANSIONS, WIDENINGS, EXPAND_DIRS,
  STOVE_SPEED, STOVE_UPGRADE_COST, PHOTO_MAX_CHARS, TREATS, TREATS_PER_DAY, SHOP_TYPES, FIRST_SHOP, SHOP_RECIPES, SHOP_NAME_MAX,
  MANAGER_RATE, SHOW_EVERY, STAY_REST, REGULAR_EVERY, DISPLAY_PULL, DISPLAY_BONUS, WEAR_TIP, TINTS, clothesGap, AROMA_CALM,
  SHELF_CAP, PICK_TIME, EMPTY_WAIT, QUEUE_MAX, PC_REQUEST_BONUS, PC_BASE_PRICE, PC_SEATS, PC_STOCK_MAX,
  GUEST_BOOK_MAX, GUEST_NAMES, GUEST_MILESTONES, THEMES, THEME_NEED, THEME_STAMPS, GUESTS, guestOf,
  levelOf, levelReward, stoveLimit, onSale, bondOf, dayKey, shopOf, furnIn, stayRounds, regularGift, sellPrice, basketStops, bundleBonus, keepOf, widthOf, ownWord, tierIn, restsOf, BATH_WASHERS,
} from './data.js';
import { CUSTOMER_LOOKS, validIcon, mainColor } from './sprites.js';
import { MIXES, cleanMix, wearOf, madeId } from './mix.js';
import { clearPhotos } from './album.js';
import { mirror } from './device.js';
import { bump } from './daily.js';
import { playing, updatePlay, endPlay, showOff, goUse, startUse, petSpot } from './play.js';
import { LESSON_CARE, pickKind, seatsFor, acrossOf, wishes, startMeal, updateMeal, updateCare, payBill, owesBill, takeCare, runCare, careHint, tickCare, scene, stationOf } from './care.js';
import { joinCafe, startTreat, updateCafe, updateLap, repathStop, facing, tickCafe, stopSong, cafeHint } from './cafe.js';
import {
  LESSON_DOLL, LESSON_PICK, newClothesGuest, updateClothes, gotClothes, setOrder, suits, repathClothes, settleClothes, sellGarment, forgetGarment, updateRunway, tickClothes, newWardrobe, clothesHint,
} from './clothes.js';
import { LESSON_SEAT, LESSON_COOK, newPcGuest, pcSeatSelf, pcRestand, pcLanes, pcPay, pcSettle, pcHint, tickPc, updatePc, takeErrand, updateErrand } from './pc.js';
import { LESSON_BATH, newBathGuest, updateBath, repathBath, settleBath, forgetSoap, beingWashed, takeBath, runBath, tickBath, bathHint } from './bath.js';
import { through } from './bytes.js';

// 가게 크기는 저장에 있다: state.rows(세로 줄 수), state.cols(가로 칸 수). 칸 번호는 y * cols + x.
// 문은 윗벽의 state.door 칸 위에 있고, 그 아래 칸 (door, 0)은 손님이 드나드는 길이다.
const cols = () => G.state.cols;
const SAVE_KEY = 'schnauzer-cafe-v1';
const PATIENCE = 40; // 손님이 기다려 주는 시간(초)
export const WALK_SPEED = 2.2; // 칸/초
export const PET_SPEED = 2.8;
const PET_BOOST_TIME = 20;
// 동물 친구가 가만히 있을 때 가끔 하는 짓 [이름, 가장 짧게, 가장 길게(초)]. 그림은 render.js의 PET_POSES.
const PET_ACTS = [['sit', 3, 6], ['stretch', 1.8, 1.8], ['scratch', 1.6, 2.4]];
const MEET_EVERY = 25; // 친구끼리 곁에 가서 마주 보는 일 사이의 간격(초)
// 가게마다 첫 안내(state.tut)가 시작하는 번호. 분식 0~3, 편의점 10~13, 카페 20~23(cafe.js), 옷가게 25~29(clothes.js), PC방 30~38(pc.js), 목욕탕 40~44(bath.js). 4는 다 배운 것이다(PC방은 39, 목욕탕은 45).
// 손님이 부탁을 하는 가게(GUESTS)에서는 4에서 첫 부탁이 뜰 때 한 번 더 알려 주고, 들어주면 5가 된다(care.js).
const LESSON_CAFE = 20, LESSON_WEAR = 25;
const FIRST_LESSON = { bunsik: 0, conv: 10, cafe: LESSON_CAFE, clothes: LESSON_WEAR, pc: LESSON_SEAT, bath: LESSON_BATH };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// state: 저장되는 것. world: 화면에 돌아다니는 것(저장 안 함). edit: 꾸미기 중일 때만 있음.
// visit: 친구 가게를 구경하는 중일 때만 있음. 그동안 state는 친구 가게(임시)이고 내 가게는 home에 있다.
export const G = { state: null, world: null, edit: null, visit: null, home: null };

const listeners = {};
export const on = (evt, fn) => { (listeners[evt] ||= []).push(fn); };
export const emit = (evt, data) => { for (const fn of listeners[evt] || []) fn(data); };
export const fail = msg => { emit('toast', msg); return false; };
const rand = n => Math.floor(Math.random() * n);

// 처음 벽지와 바닥(가게 종류의 look에 적은 것, 없으면 크림색 벽지와 나무 바닥)
const PLAIN = { wall: 'cream', floor: 'wood' };
const lookOf = type => SHOP_TYPES[type].look || PLAIN;
const ownWall = (s, id) => { if (!s.walls.includes(id)) s.walls.push(id); };
const plain = shop => shop.wall === PLAIN.wall && Array.isArray(shop.floor) && shop.floor.every(f => f === PLAIN.floor);
// 벽지와 바닥을 그 가게의 처음 모습으로 바꾼다.
function dress(shop, s) {
  const { wall, floor } = lookOf(shop.type);
  shop.wall = wall;
  shop.floor = shop.floor.map(() => floor);
  ownWall(s, wall);
}

// 새 가게 하나의 값(아래 SHOP_FIELDS): 만드는 기구 하나, 화분, 손님 자리(테이블 두 벌이나 옷걸이 둘), 100코인.
// 진열하는 가게(옷가게)에는 마네킹도, 분식에는 정수기도 하나 놓는다. 기구는 손님의 말풍선이 덮지 않는 칸에 둔다.
function freshShop(type, shopName) {
  let id = 1;
  const it = (kind, x, y, extra) => ({ id: id++, type: kind, x, y, ...extra }), pot = { lv: 1, cook: null };
  return {
    type, shopName,
    coins: 100, xp: 0, rows: START_ROWS, cols: START_COLS, door: START_DOOR,
    items: [
      ...(SHOP_TYPES[type].pc
        ? [it('pcdesk', 1, 0), it('plant', 0, 0), it('pcseat', 2, 2), it('pcseat', 3, 2), it('pcseat', 4, 2), it('pcshelf', 7, 1), it('stove', 2, 0, pot)]
        : SHOP_TYPES[type].bath
        ? [it('stove', 1, 0, pot), it('plant', 0, 0), it('dryroom', 3, 0), it('bathtub', 1, 3), it('bathtub', 4, 3), it('stool', 0, 5), it('stool', 2, 5), it('plant', 7, 5)]
        : [
          it('stove', SHOP_TYPES[type].stand ? 1 : 2, 0, pot), it('plant', 0, 0),
          ...(SHOP_TYPES[type].self
            ? [it('counter', 4, 0), it('gshelf', 1, 2), it('fridge', 7, 2)]
            : SHOP_TYPES[type].stand
              ? [it('rack', 2, 2), it('rack', 5, 4)]
              : [it('table', 2, 2), it('stool', 1, 2), it('stool', 3, 2), it('table', 5, 4), it('stool', 4, 4), it('stool', 6, 4)])
        ]),
      ...(SHOP_TYPES[type].display ? [it('mannequin', 7, 1)] : []),
      ...(type === FIRST_SHOP ? [it('waterer', 7, 0)] : []),
    ],
    nextId: id,
    floor: Array(START_ROWS * START_COLS).fill(lookOf(type).floor),
    wall: lookOf(type).wall, stock: {}, ...(SHOP_TYPES[type].pc ? { pcStock: { snack: 3, drink: 0 } } : {}),
    custom: [], nextCustom: 1,
    guestBook: [],
    photo: null,
    share: false, // 가게 모습을 서버에 올려 최신 모습을 보여 줄지. 가게 번호(sid)와 열쇠(skey)는 visit.js가 처음 쓸 때 채운다
    stats: { sold: 0, cooked: 0, earned: 0, requests: 0, happy: 0 },
    tut: FIRST_LESSON[type],
    kit: KIT, // 이 버전에 맞춘 가게(아래 refit)
  };
}

function freshState() {
  return {
    v: 1, started: false, ...freshShop(FIRST_SHOP, ''),
    walls: [PLAIN.wall, lookOf(FIRST_SHOP).wall], inv: {},
    pets: [], nextPet: 1, closet: [],
    notes: [],
    sound: true, music: true, dim: true,
    song: 'auto', // 배경 노래(data.js의 SONG_CHOICES)
    stamps: 0, daily: null, weekly: null, // 도장 수와 오늘·이번 주의 주문(daily.js)
    themes: [], // 도장을 받은 테마들(아래 '테마 완성')
    album: [], // 본 장면들(data.js의 SCENES). 사진은 album.js가 이 기기에만 따로 둔다
    others: [], // 다른 가게들(아래 '가게 여러 개')
  };
}
function normalizeGuest(g, fallbackId = 1) {
  if (!g || typeof g !== 'object') return null;
  const id = Number.isInteger(g.id) && g.id > 0 ? g.id : fallbackId;
  const visits = Number.isInteger(g.visits) && g.visits > 0 ? g.visits : 1;
  const care = Number.isInteger(g.care) && g.care >= 0 ? Math.min(visits, g.care) : 0;
  return {
    id,
    name: typeof g.name === 'string' ? g.name : '',
    look: 0, // settleFaces가 이름을 보고 정한다
    visits,
    care,
    lastDay: typeof g.lastDay === 'string' ? g.lastDay : '',
    favorite: g.favorite && typeof g.favorite === 'object' ? { ...g.favorite } : null,
    ...(typeof g.pet === 'string' && { pet: g.pet }), // 목욕탕에 데려온 동물의 종. 다시 올 때도 같이 온다
    ...(g.tint === true && { tint: true }), // 옷가게에서 이 손님이 좋아하는 색을 맞힌 적이 있는지
    rewards: Number.isInteger(g.rewards) && g.rewards >= 0 ? g.rewards : 0,
  };
}

// 도감의 얼굴은 이름이 정한다. 2.4.0까지는 얼굴이 무작위여서 도감에 똑같은 얼굴이 둘일 수 있었다. 이름과 만난 횟수는 그대로 두고 얼굴만 맞춘다.
function settleFaces(book) {
  const free = new Set(GUEST_NAMES.keys()), take = (g, look) => { free.delete(look); Object.assign(g, { look, name: GUEST_NAMES[look] }); };
  const lost = book.filter(g => { const look = GUEST_NAMES.indexOf(g.name); if (!free.has(look)) return true; take(g, look); return false; });
  for (const g of lost) take(g, [...free][0]); // 모르는 이름이거나 이름이 겹치면 남은 사람으로 바꾼다
  return book;
}
const guestBookOf = book => settleFaces((Array.isArray(book) ? book : []).map((g, i) => normalizeGuest(g, i + 1)).filter(Boolean).slice(0, GUEST_BOOK_MAX));

// 새로 생긴 가구가 없는 예전 가게에 하나를 놓아 준다(라면 조리기가 생기기 전에 연 PC방의 조리기, 정수기가 생기기 전에 연 분식의 정수기).
// 벽 쪽 빈칸부터 찾는다. 문 앞과 의자 자리는 피하고, 놓아도 아무 길도 막히지 않고 앉을 수 있던 자리가 모두 그대로인 칸이어야 한다. 그런 칸이 없으면 보관함에 넣어 준다.
function giveItem(s, inv, type, extra) {
  if (!Array.isArray(s.items) || s.items.some(i => i?.type === type)) return;
  const C = s.cols, at = (x, y) => y * C + x, full = new Set(), walls = new Set();
  for (const i of s.items) {
    for (let k = 0; i.y >= 0 && k < (FURN[i.type]?.w || 1); k++) { full.add(at(i.x + k, i.y)); if (FURN[i.type]?.block) walls.add(at(i.x + k, i.y)); }
  }
  const seats = seatsOf(s);
  for (const seat of seats) full.add(at(seat.x, seat.y));
  // 문에서 걸어갈 수 있는 칸들(extra 칸을 막았을 때)
  const reach = extra => {
    const seen = new Set([s.door]), queue = [s.door];
    for (const cell of queue) {
      for (const [dx, dy] of DIRS) {
        const x = (cell % C) + dx, y = Math.floor(cell / C) + dy, next = at(x, y);
        if (x < 0 || y < 0 || x >= C || y >= s.rows || next === extra || walls.has(next) || seen.has(next)) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    return seen;
  };
  // 의자 칸은 막힌 칸이라, 그 옆까지 갈 수 있는지를 본다
  const sittable = (seen, { x, y }) => seen.has(at(x, y)) || DIRS.some(([dx, dy]) => x + dx >= 0 && x + dx < C && y + dy >= 0 && y + dy < s.rows && seen.has(at(x + dx, y + dy)));
  const open = reach(-1), good = seats.filter(seat => sittable(open, seat));
  for (let cell = 0; cell < C * s.rows; cell++) {
    const x = cell % C, y = Math.floor(cell / C);
    if (full.has(cell) || !open.has(cell) || (y <= 2 && Math.abs(x - s.door) <= 1)) continue;
    const left = reach(cell);
    if (left.size !== open.size - 1 || !good.every(seat => sittable(left, seat))) continue;
    s.items.push({ id: s.nextId++, type, x, y, ...extra });
    return;
  }
  if (inv && !(inv[type] > 0)) inv[type] = 1;
}

// 새 소식: 예전 버전에서 키우던 가게에 무엇이 달라졌는지 화면(ui.js의 showNotice)이 한 번씩 알려 준다. 이 차례로 보여 준다.
// s.notice: { look: 벽지와 바닥을 바꿔 준 가게들, list: 아직 안 보여 준 소식들 }
const NEWS = ['bunsik', 'bath', 'town', 'cafe', 'clothes'];
const tell = (s, what) => { const { look = [], list = [] } = s.notice || {}; s.notice = { look, list: NEWS.filter(x => x === what || list.includes(x)) }; };
export const nextNews = () => G.state.notice?.list[0];
export function readNews() {
  const s = G.state;
  s.notice.list.shift();
  if (!s.notice.list.length) delete s.notice;
}
// 2.4.0까지의 저장에는 list가 없고, 목욕탕 소식만 있으면 only가 'bath', 분식 소식 뒤에 이어지면 bath가 true다.
function settleNotice(s) {
  if (!s.notice) return;
  const { look, only, bath, list } = s.notice, left = Array.isArray(list) ? list : [only !== 'bath' && 'bunsik', (only || bath) && 'bath'];
  s.notice = { look, list: NEWS.filter(what => left.includes(what)) };
  if (!s.notice.list.length) delete s.notice;
}

// 예전 버전에서 키운 가게를 새 버전에 한 번만 맞춘다. shop.kit: 맞춘 번호(새 가게는 처음부터 KIT).
// 1(2.3.0): 벽지와 바닥을 하나도 안 바꾼 가게는 그 가게의 모습으로 바꾸고, 분식에는 정수기를 놓아 준다. (PC방은 2.1.0에서 바꿨다)
// 2(2.4.0): 바꾸는 것은 없고, PC방을 연 사람에게 목욕탕이 생겼다고 알린다.
// 3(2.5.0): 바꾸는 것은 없고, 손님과 골목이 새로워졌다고 알린다.
// 4(2.6.0): 카페에 직원 소개판을 하나 놓아 준다.
// 5(2.7.0): 옷가게에 강아지 옷걸이를 하나 놓아 준다.
const KIT = 5;
function refit(shop, s) {
  const was = shop.kit || 0;
  if (was >= KIT) return;
  shop.kit = KIT;
  if (was < 1 && !SHOP_TYPES[shop.type].pc) {
    tell(s, 'bunsik');
    if (plain(shop) && Array.isArray(s.walls)) { dress(shop, s); s.notice.look.push(shop.type); }
    if (shop.type === FIRST_SHOP) giveItem(shop, s.inv, 'waterer');
  }
  if (was < 2 && SHOP_TYPES[shop.type].pc && ![s, ...s.others].some(o => o.type === 'bath')) tell(s, 'bath');
  if (was < 3 && shop.type === FIRST_SHOP) tell(s, 'town');
  if (was < 4 && shop.type === 'cafe') { giveItem(shop, s.inv, 'petboard'); tell(s, 'cafe'); }
  if (shop.type === 'clothes') { giveItem(shop, s.inv, 'petrack'); tell(s, 'clothes'); }
}

// 예전 버전이 만든 저장을 지금 모양으로 맞춘다. 저장과 백업 코드를 읽을 때마다 거친다.
// 강아지 한 마리(dogName, dog.love)였던 저장은 슈나우저 친구 한 마리로 옮긴다.
function upgrade(s) {
  if (!Array.isArray(s.pets)) {
    s.pets = s.started
      ? [{ id: 1, species: 'schnauzer', name: s.dogName || '슈슈', love: s.dog?.love || 0, wear: {} }]
      : [];
  }
  delete s.dogName;
  delete s.dog;
  s.nextPet ??= s.pets.reduce((max, p) => Math.max(max, p.id), 0) + 1;
  s.closet ??= [];
  s.custom ??= [];
  s.nextCustom ??= 1;
  s.guestBook = guestBookOf(s.guestBook);
  s.music ??= true;
  s.dim ??= true;
  s.photo ??= null;
  s.cols ??= START_COLS;
  s.door ??= START_DOOR;
  s.share ??= false;
  s.stamps ??= 0;
  s.daily ??= null;
  s.weekly ??= null;
  s.themes = Array.isArray(s.themes) ? s.themes.filter(t => has(THEMES, t)) : [];
  s.album = Array.isArray(s.album) ? s.album.filter(id => typeof id === 'string') : [];
  s.song ??= 'auto';
  s.type ??= FIRST_SHOP;
  settleNotice(s);
  s.others = Array.isArray(s.others) ? s.others.filter(o => o && typeof o === 'object') : [];
  for (const shop of [s, ...s.others]) {
    if (!SHOP_TYPES[shop.type]) continue;
    shop.stats ??= {};
    shop.stats.sold = Number.isInteger(shop.stats.sold) && shop.stats.sold >= 0 ? shop.stats.sold : 0;
    shop.stats.cooked = Number.isInteger(shop.stats.cooked) && shop.stats.cooked >= 0 ? shop.stats.cooked : 0;
    shop.stats.earned = Number.isInteger(shop.stats.earned) && shop.stats.earned >= 0 ? shop.stats.earned : 0;
    shop.stats.requests = Number.isInteger(shop.stats.requests) && shop.stats.requests >= 0 ? shop.stats.requests : 0;
    shop.stats.happy = Number.isInteger(shop.stats.happy) && shop.stats.happy >= 0 ? shop.stats.happy : 0;
    if (!(Number.isInteger(shop.stats.arts) && shop.stats.arts > 0)) delete shop.stats.arts; // 카페에서 꾹 눌러 그린 라테 아트의 수. 그린 적이 없으면 적지 않는다
    shop.guestBook = guestBookOf(shop.guestBook);
    refit(shop, s);
    if (!SHOP_TYPES[shop.type].pc) continue;
    shop.pcStock ??= {};
    for (const kind of ['snack', 'drink']) shop.pcStock[kind] = Number.isInteger(shop.pcStock[kind]) && shop.pcStock[kind] >= 0 ? Math.min(shop.pcStock[kind], PC_STOCK_MAX) : 0;
    giveItem(shop, s.inv, 'stove', { lv: 1, cook: null });
  }
  // 2.1.0에서 PC방 조작이 바뀌어 첫 안내를 한 번 더 보여 준다. 벽지와 바닥을 하나도 안 바꾼 PC방은 그때 새 가게의 모습으로 바꿔 준다.
  const pc = [s, ...s.others].find(shop => SHOP_TYPES[shop.type]?.pc);
  if (pc && !(pc.tut >= LESSON_SEAT)) {
    pc.tut = LESSON_SEAT;
    if (plain(pc) && Array.isArray(s.walls)) dress(pc, s);
  }
  // 점장으로 가 있던 가게가 저장에 없으면 데려온다
  for (const p of s.pets) if (p.post !== undefined && p.post !== s.type && !s.others.some(o => o.type === p.post)) delete p.post;
  delete s.lastSeen; // 자리를 비운 동안 팔던 때 쓰던 값
  return s;
}

function freshWorld() {
  if (G.world) stopSong();
  G.world = {
    customers: [], nextCid: 1, nextQ: 1, spawnT: 2, time: 0, floats: [], pets: [], meetCd: MEET_EVERY / 2, showCd: SHOW_EVERY / 2, play: null, themeT: 1,
    pcHeld: null, mess: [], reactCd: 6, typeCd: 2, // PC방(pc.js)
    careT: 3, shots: [], // 만드는 소리까지 남은 시간, 찍을 장면(care.js)
    bathT: 3, // 목욕탕의 소리까지 남은 시간(bath.js)
    pour: null, song: null, party: null, faceN: 0, // 붓고 있는 라테, 신청곡, 모두가 박수 치는 동안(옷가게도 쓴다), 다음에 그릴 친구의 차례(cafe.js)
    ...newWardrobe(), // 골라 주는 중인 손님, 패션쇼, 최근에 옷을 사 입고 간 손님(clothes.js)
  };
  syncPets();
}

// 지금 가게에 있는 친구인지. 점장으로 한 가게를 맡은 친구(pet.post)는 그 가게에만 있고, 나머지는 나를 따라다닌다.
export const isHere = pet => !pet.post || pet.post === G.state.type;

// 지금 가게에 있는 친구마다 가게 안을 돌아다니는 몸을 하나씩 둔다.
function syncPets() {
  const w = G.world;
  w.pets = G.state.pets.filter(isHere).map((pet, i) => {
    const old = w.pets.find(p => p.id === pet.id);
    if (old) return old;
    const pos = nearestFree(4 - i, 1);
    return {
      id: pet.id, x: pos.x, y: pos.y, path: [], state: 'idle', t: 1.5 + i * 0.7,
      dir: 1, up: false, walk: 0, boost: 0, target: null, think: i * 0.15, petCd: 0,
      gift: 0, giftT: 90 + Math.random() * 120, // 물어 온 선물(코인 수)과 다음 선물까지 남은 시간(초)
      joy: 0, wag: 0, spin: 0, eat: null, // 기쁜 얼굴·꼬리 흔들기·제자리 돌기가 남은 시간(초), 먹고 있는 간식 { icon, t, fav }
      act: null, meet: null, // 가만히 있을 때 하는 짓 { kind, t(남은 시간), len }, 마주 보러 가는 친구의 id
      fill: null, // 편의점에서 채우러 가는 진열대의 id
      goUse: null, use: null, // 쓰러 가는 가구, 쓰고 있는 가구(state가 'use'일 때)의 id(play.js)
      errand: null, carry: null, // 하고 있는 심부름과 물고 있는 것(care.js, pc.js)
      host: null, on: false, sat: false, // 카페에서 부른 손님의 id, 그 손님의 무릎에 올라가는지, 도착했는지(cafe.js)
    };
  });
}

// ───── 가게 여러 개 ─────
// G.state의 맨 위에는 지금 연 가게의 값이 있고, 다른 가게는 state.others에 { type, shopName, coins, … } 모양으로 있다.
// 아래가 가게마다 따로 있는 값이다. 나머지(친구, 옷장, 도장, 보관함, 설정)는 모든 가게가 같이 쓴다.
const SHOP_FIELDS = [
  'type', 'shopName', 'coins', 'xp', 'rows', 'cols', 'door', 'items', 'nextId', 'floor', 'wall', 'stock',
    'custom', 'nextCustom', 'guestBook', 'photo', 'stats', 'tut', 'share', 'sid', 'skey', 'regulars', 'pcStock', 'kit',
];
const has = Object.hasOwn;

// s의 맨 위 가게와 others에 있는 type 가게를 서로 바꿔 끼운다.
function rotate(s, type) {
  const other = s.others.find(o => o.type === type);
  for (const k of SHOP_FIELDS) {
    const mine = s[k];
    if (other[k] === undefined) delete s[k]; else s[k] = other[k];
    if (mine === undefined) delete other[k]; else other[k] = mine;
  }
}

// 저장에 쓰는 모양: 언제나 첫 가게(분식)가 맨 위에 있고, 열려 있던 가게는 open에 적는다.
// 다른 가게를 모르는 예전 버전이 이 저장을 읽어도 분식을 그대로 돌리고 others는 건드리지 않는다.
// 첫 가게가 열려 있으면 s 그대로, 아니면 s를 고치지 않고 사본을 돌려준다.
function pack(s) {
  if (s.type === FIRST_SHOP) return s;
  const copy = { ...s, others: s.others.map(o => ({ ...o })), open: s.type };
  rotate(copy, FIRST_SHOP);
  return copy;
}

// 저장에서 읽은 것을 게임이 쓰는 모양으로: open에 적힌 가게를 맨 위로 올린다.
// 이 버전이 모르는 종류의 가게면 그대로 둔다(분식이 열리고, open과 그 가게는 저장에 남는다).
function unpack(s) {
  if (!has(SHOP_TYPES, s.open) || !s.others.some(o => o.type === s.open)) return s;
  rotate(s, s.open);
  delete s.open;
  return s;
}

// ───── 저장 ─────

// 지금 상태를 저장에 쓰는 글(JSON)로 바꾼다.
export const saveText = () => JSON.stringify(pack(G.state));

// 저장하고, 저장한 글(JSON)을 돌려준다.
// 구경 중에는 state가 남의 가게라서 절대 저장하지 않는다. (저장하면 내 가게가 덮인다)
export function save() {
  if (G.visit) return null;
  const json = saveText();
  try { localStorage.setItem(SAVE_KEY, json); } catch { /* 저장 공간이 막힌 브라우저 */ }
  mirror(SAVE_KEY, json);
  return json;
}

export function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { /* 깨진 저장은 버린다 */ }
  G.state = s && s.v === 1 ? unpack(upgrade(s)) : freshState();
  G.edit = null;
  customCache = null;
  freshWorld();
}

export function reset() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* 위와 같음 */ }
  mirror(SAVE_KEY, null);
  clearPhotos();
  load();
}

export function startGame({ shopName, petName, species }) {
  const s = G.state;
  s.shopName = shopName;
  s.pets = [{ id: s.nextPet++, species, name: petName, love: 0, wear: {} }];
  s.started = true;
  syncPets();
  save();
}

// ───── 놀러 가기 ─────

// 친구 가게(state)를 구경하기 시작한다. 거기서 일어난 일(판매, 쓰다듬기)은 돌아올 때 모두 버린다.
// info: { name, sid } 구경 중인 가게
export function enterVisit(state, info) {
  if (G.visit) leaveVisit();
  G.home = G.state;
  G.state = state;
  G.visit = info;
  G.edit = null;
  customCache = null;
  freshWorld();
  for (const c of state.custom) emit('custom', c.id);
  emit('resize');
}

export function leaveVisit() {
  if (!G.visit) return;
  G.state = G.home;
  G.home = null;
  G.visit = null;
  customCache = null;
  freshWorld();
  emit('resize');
}

// ───── 백업 코드 ─────

const BACKUP_PREFIX = 'CAFE1:'; // 저장 글을 그대로 base64로 바꾼 것
const PACKED_PREFIX = 'CAFE2:'; // 저장 글을 압축(deflate-raw)한 뒤 base64로 바꾼 것. 읽기만 하고, 아직 이 모양으로 내지는 않는다
const MAX_BACKUP_BYTES = 400000; // 압축을 푼 저장 글의 크기 한도
export const MAX_ROWS = START_ROWS + Object.keys(EXPANSIONS).length;
export const MAX_COLS = START_COLS + Object.keys(WIDENINGS).length;
const int = Number.isInteger;
const obj = v => !!v && typeof v === 'object';

// 가게 하나의 값이 이 게임이 읽을 수 있는 모양인지 본다.
function usableShop(s) {
  const recipe = id => has(RECIPE, id) || s.custom.some(c => c.id === id);
  return has(SHOP_TYPES, s.type) && typeof s.shopName === 'string'
    && int(s.coins) && s.coins >= 0 && int(s.xp) && s.xp >= 0 && int(s.nextId) && int(s.nextCustom)
    && int(s.rows) && s.rows >= START_ROWS && s.rows <= MAX_ROWS
    && int(s.cols) && s.cols >= START_COLS && s.cols <= MAX_COLS && int(s.door) && s.door >= 0 && s.door < s.cols
    && Array.isArray(s.floor) && s.floor.length === s.rows * s.cols && s.floor.every(f => has(FLOORS, f))
    && has(WALLS, s.wall) && (s.photo === null || validPhoto(s.photo)) && typeof s.share === 'boolean'
    && (s.sid === undefined || /^[a-z0-9]{6,24}$/.test(s.sid)) && (s.skey === undefined || /^[a-f0-9]{32}$/.test(s.skey))
    && obj(s.stock) && (!SHOP_TYPES[s.type].pc || (obj(s.pcStock) && ['snack', 'drink'].every(kind => int(s.pcStock[kind] ?? 0) && s.pcStock[kind] >= 0 && s.pcStock[kind] <= PC_STOCK_MAX)))
    && obj(s.stats) && (s.regulars === undefined || (int(s.regulars) && s.regulars >= 0))
    && (s.guestBook === undefined || (Array.isArray(s.guestBook) && s.guestBook.length <= GUEST_BOOK_MAX && s.guestBook.every(g => obj(g) && int(g.id) && typeof g.name === 'string' && int(g.look) && g.look >= 0 && g.look < CUSTOMER_LOOKS && int(g.visits) && g.visits > 0 && int(g.care) && g.care >= 0 && typeof g.lastDay === 'string' && (g.favorite === null || obj(g.favorite)) && int(g.rewards) && g.rewards >= 0)))
    && Array.isArray(s.custom) && s.custom.length <= MAX_CUSTOM && s.custom.every(c => obj(c)
      && /^c\d+$/.test(c.id) && typeof c.name === 'string' && has(CUSTOM_TIERS, c.tier) && validIcon(c.px))
    && Array.isArray(s.items) && s.items.every(i => obj(i) && has(FURN, i.type)
      && int(i.x) && int(i.y) && i.x >= 0 && i.x + widthOf(i.type) <= s.cols
      && (FURN[i.type].wall ? i.y === WALL_ROW : i.y >= 0 && i.y < s.rows)
      && (i.type !== 'stove' || (STOVE_SPEED[i.lv - 1] > 0 && (!i.cook || recipe(i.cook.r))))
      && (i.show === undefined || (FURN[i.type].show === true && recipe(i.show))) && (i.tint === undefined || has(TINTS, i.tint))
      && (i.hold === undefined || (!!FURN[i.type].goods && obj(i.hold)
        && Object.entries(i.hold).every(([id, n]) => recipe(id) && int(n) && n > 0 && n <= SHELF_CAP))));
}

// 붙여 넣은 백업(저장에 쓰는 모양)이 이 게임이 읽을 수 있는 모양인지 본다. 잘린 코드나 엉뚱한 글을 걸러 낸다.
// others에는 종류마다 가게가 하나씩만 있어야 한다. 이 버전이 모르는 종류의 가게는 들여다보지 않고 그대로 간직한다
// (그 가게를 아는 버전으로 올린 뒤에 다시 열린다).
function usable(s) {
  return obj(s) && s.v === 1 && s.type === FIRST_SHOP && usableShop(s)
    && s.others.length <= 8 && s.others.every((o, i) => typeof o.type === 'string' && o.type !== s.type
      && s.others.findIndex(p => p.type === o.type) === i && (!has(SHOP_TYPES, o.type) || usableShop(o)))
    && (s.open === undefined || s.others.some(o => o.type === s.open))
    && int(s.nextPet) && Array.isArray(s.walls) && Array.isArray(s.notes) && typeof s.song === 'string' && obj(s.inv)
    && (s.notice === undefined || (Array.isArray(s.notice?.look) && s.notice.look.every(type => has(SHOP_TYPES, type))))
    && Array.isArray(s.closet) && s.closet.every(id => wearOf(id))
    && int(s.stamps) && s.stamps >= 0 && (s.daily === null || obj(s.daily)) && (s.weekly === null || obj(s.weekly))
    && Array.isArray(s.pets) && s.pets.length >= 1 && s.pets.length <= PET_SLOTS.length && s.pets.every(p => obj(p)
      && int(p.id) && has(PETS, p.species) && typeof p.name === 'string' && int(p.love) && obj(p.wear)
      && (p.post === undefined || typeof p.post === 'string') && (p.tricks === undefined || (obj(p.tricks) && Object.values(p.tricks).every(n => int(n) && n >= 0)))
      && Object.entries(p.wear).every(([slot, id]) => wearOf(id)?.slot === slot));
}

const toBase64 = bytes => {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};
const MAX_PLAIN_CODE = 9000; // 이보다 긴 백업 코드는 압축한다(카톡 한 번에 1만 자까지 붙는다)

// 백업 코드. 가게가 하나이고 짧으면 예전 버전도 읽는 CAFE1 모양으로, 가게가 여럿이거나 길면 압축한 CAFE2 모양으로 낸다.
export async function exportSave() {
  const bytes = new TextEncoder().encode(saveText());
  const plain = BACKUP_PREFIX + toBase64(bytes);
  if ((!G.state.others.length && plain.length <= MAX_PLAIN_CODE) || typeof CompressionStream === 'undefined') return plain;
  return PACKED_PREFIX + toBase64(await through(bytes, new CompressionStream('deflate-raw'), MAX_BACKUP_BYTES));
}

// 백업 코드 → 검사를 통과한 저장. 읽을 수 없으면 null.
async function decodeBackup(code) {
  try {
    const packed = code.startsWith(PACKED_PREFIX);
    if (!packed && !code.startsWith(BACKUP_PREFIX)) return null;
    let bytes = Uint8Array.from(atob(code.slice(BACKUP_PREFIX.length)), ch => ch.charCodeAt(0));
    if (packed) bytes = await through(bytes, new DecompressionStream('deflate-raw'), MAX_BACKUP_BYTES);
    const s = JSON.parse(new TextDecoder().decode(bytes));
    return s && s.v === 1 && usable(upgrade(s)) ? s : null;
  } catch {
    return null;
  }
}

// 백업 코드로 가게를 통째로 바꾼다. 성공하면 저장까지 하고 true.
export async function importSave(code) {
  const s = await decodeBackup(code.replace(/\s+/g, '')); // 메신저가 넣은 줄바꿈을 뺀다
  if (!s) return fail('백업 코드가 올바르지 않아요. 처음부터 끝까지 복사했는지 봐 주세요');
  // 다른 가게를 옮겨 오는 것이면 이 기기에 있던 앨범 사진을 지운다. 내 가게를 되살리는 것이면 그대로 둔다.
  const owner = ({ shopName, pets: [pet] }) => [shopName, pet?.name, pet?.species].join('\n');
  if (owner(pack(G.state)) !== owner(s)) clearPhotos();
  G.state = unpack(s);
  G.edit = null;
  customCache = null;
  freshWorld();
  save();
  return true;
}

// ───── 조회 ─────

export const level = () => levelOf(G.state.xp);
// 내 가게들: 지금 연 가게와 다른 가게들(이 버전이 아는 종류만).
const myShops = (s = G.state) => [s, ...s.others.filter(o => has(SHOP_TYPES, o.type))];
export const shopOfType = type => myShops().find(shop => shop.type === type) || null;
export const shopNo = type => Object.keys(SHOP_TYPES).indexOf(type) + 1; // 몇 호점인지
// 그 종류 가게의 레벨(아직 안 연 가게면 0). 가구·바닥·벽지는 그것이 딸린 가게의 레벨로 열린다.
export const levelIn = type => { const shop = shopOfType(type); return shop ? levelOf(shop.xp) : 0; };
// 내 가게들 가운데 가장 높은 레벨. 친구를 데려오는 조건이나 오늘의 주문 목표처럼 가게 하나에 딸리지 않은 일에 쓴다.
export const bestLevel = (s = G.state) => Math.max(...myShops(s).map(shop => levelOf(shop.xp)));
// 지금 가게에서 본 가구 정보(요리 기구는 가게마다 이름과 그림이 다르다)
export const furnOf = id => furnIn(G.state.type, id);
// 가구가 그 칸을 차지하는지(두 칸짜리는 오른쪽 칸까지)
const covers = (i, x, y) => i.y === y && x >= i.x && x < i.x + widthOf(i.type);
// 그 칸에 놓인 가구. 러그(under)는 다른 가구 아래에 깔릴 수 있어서 따로 찾는다(rugAt).
const topAt = (items, x, y) => items.find(i => !FURN[i.type].under && covers(i, x, y));
export const itemAt = (x, y) => topAt(G.state.items, x, y);
export const rugAt = (x, y) => G.state.items.find(i => FURN[i.type].under && covers(i, x, y));

// 벽에 거는 것(FURN의 wall)은 y가 WALL_ROW이고 x는 그 아래 칸 번호다. 걸 수 있는 자리는 가게마다 정해져 있다:
// 창문 자리(window), 작은 액자 자리와 창문 왼쪽·문 오른쪽의 빈 벽(hang). 큰 액자와 문 자리에는 걸지 않는다.
export const WALL_ROW = -1;
export function wallSlots(s = G.state) {
  const shift = s.door - START_DOOR, out = [{ x: shift, kind: 'window' }, { x: shift + 2, kind: 'hang' }];
  for (let x = 0; x < s.cols; x++) if (x < shift || x > s.door) out.push({ x, kind: 'hang' });
  return out;
}
export const itemById = id => G.state.items.find(i => i.id === id);
export const petById = id => G.state.pets.find(p => p.id === id);
const charmOf = shop => shop.items.reduce((sum, i) => sum + (FURN[i.type].charm || 0), 0);
export const charm = () => charmOf(G.state);
export const stoves = () => G.state.items.filter(i => i.type === 'stove');
export const cookState = st => (!st.cook ? 'idle' : Date.now() >= st.cook.end ? 'done' : 'cooking');
const inBounds = (x, y) => x >= 0 && y >= 0 && x < cols() && y < G.state.rows;
// 주문이 들어오는 간격(초). 분위기가 좋을수록 짧다.
const paceOf = shop => Math.max(3.5, 9 - charmOf(shop) * 0.2);
// 손님 한 명이 시키는 횟수. 머무는 가게(카페)에서는 분위기가 좋을수록 여러 번 시키고,
// 직접 고르는 가게(편의점)에서는 진열대가 많을수록 여러 곳에 들러 하나씩 담는다.
const fixturesOf = shop => shop.items.filter(i => FURN[i.type].goods).length;
const roundsOf = shop => {
  const cfg = SHOP_TYPES[shop.type];
  return cfg.stay ? stayRounds(charmOf(shop)) : cfg.self ? basketStops(fixturesOf(shop)) : 1;
};
export const rounds = () => roundsOf(G.state);
// 단골 수(머무는 가게에서 시킨 것을 끝까지 다 받고 나간 손님). 저장에는 한 명이라도 생긴 뒤에 들어간다.
export const regulars = () => G.state.regulars || 0;
// 손님이 오는 간격. 여러 번 시키는 가게에는 그만큼 드물게 와서, 주문이 들어오는 빠르기는 어느 가게나 같다.
// 목욕탕에서는 한 마리를 씻기고 말리는 데 1분쯤 걸려서, 옷가게에서는 입어 보고 뽐내느라 오래 머물러서 더 드물게 온다.
const spawnInterval = () => (SHOP_TYPES[G.state.type].bath ? Math.max(10.5, 18 - charm() * 0.27) : G.state.type === 'clothes' ? clothesGap(charm()) : paceOf(G.state) * rounds());

// 메뉴: 기본 메뉴와 나만의 메뉴를 같은 모양으로 다룬다.
let customCache = null; // 나만의 메뉴 id → 메뉴. 고칠 때마다 비운다.
function customRecipes() {
  // 옷가게에서 직접 그린 것은 그림에 가장 많이 쓴 색의 윗옷이 된다. 골라서 만든 것은 marks에 옷의 모양과 색이 있다.
  const wearable = SHOP_TYPES[G.state.type].display;
  customCache ||= new Map(G.state.custom.map(c => {
    const { mix } = SHOP_TYPES[G.state.type].custom, marks = c.mix && MIXES[mix]?.marks?.(cleanMix(mix, c.mix)); // 골라서 만든 떡볶이는 매운 정도가 있다
    return [c.id, { ...tierIn(G.state.type, c.tier), id: c.id, name: c.name, icon: `custom_${c.id}`, custom: true, ...(wearable && { wear: { shape: 'dye', color: mainColor(c.px) } }), ...marks }];
  }));
  return customCache;
}
export const recipeOf = id => RECIPE[id] || customRecipes().get(id);
export const allRecipes = () => [...SHOP_RECIPES[G.state.type], ...customRecipes().values()];
const inStock = () => allRecipes().filter(r => G.state.stock[r.id] > 0);

// 진열: 진열하는 가게(옷가게)에서 마네킹(show인 가구)에 걸어 둔 것(item.show)은 손님이 더 자주 찾고 값을 더 받는다.
export const displayed = id => !!SHOP_TYPES[G.state.type].display && G.state.items.some(i => i.show === id);
// 한 개를 팔 때 받는 값. PC방에서는 자리로 가져다주는 값이 더 붙는다.
export const basePrice = r => r.price + (SHOP_TYPES[G.state.type].pc ? PC_REQUEST_BONUS : 0);
export const priceOf = r => (displayed(r.id) ? Math.round(basePrice(r) * DISPLAY_BONUS) : basePrice(r));
// 마네킹에 하나를 걸거나(recipeId) 내린다(null). tint: 옷의 색(안 적으면 그 옷의 첫 색). 바꿨으면 true.
export function setShow(itemId, recipeId, tint) {
  const it = itemById(itemId);
  if (G.visit || !it || !FURN[it.type].show || !SHOP_TYPES[G.state.type].display) return false;
  delete it.tint;
  if (recipeId == null) delete it.show;
  else {
    const r = recipeOf(recipeId);
    if (!r || (!r.custom && shopOf(r) !== G.state.type) || r.lv > level()) return fail('아직 걸 수 없어요');
    it.show = recipeId;
    if (tint && r.wear.ink && tint !== r.wear.tints[0]) it.tint = tint;
    if (G.state.tut === LESSON_DOLL) G.state.tut = LESSON_PICK;
  }
  emit('show');
  return true;
}

// 돈도 재고도 없고 불 위에 올린 것도 없으면, 그 가게의 가장 싼 메뉴는 공짜로 만들 수 있다. (막히지 않게)
const CHEAPEST = Object.fromEntries(Object.entries(SHOP_RECIPES).map(([type, list]) => [type, list.reduce((a, b) => (!a || b.cost < a.cost ? b : a), null)]));
const cheapest = () => CHEAPEST[G.state.type];
const broke = () => cheapest() && G.state.coins < cheapest().cost && !inStock().length && stoves().every(st => !st.cook)
  && !G.state.items.some(i => i.hold); // 편의점에서는 진열대에 놓인 것도 팔 것이다
export const costOf = r => (r === cheapest() && broke() ? 0 : r.cost);

// 받침에 맞는 조사를 붙인다: josa('슈슈', '이', '가') → '슈슈가'
export function josa(word, withBatchim, without) {
  const code = word.charCodeAt(word.length - 1);
  const has = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 !== 0 : false;
  return word + (has ? withBatchim : without);
}

export function hint() {
  const s = G.state;
  if (G.visit) return `${G.visit.name}에 놀러 왔어요. 동물 친구를 눌러 쓰다듬어 보세요`;
  if (G.edit) return '';
  const issue = layoutIssue();
  if (issue) return `${issue}. 꾸미기에서 고쳐 주세요`;
  switch (s.tut) {
    case 0: return '화구를 눌러 첫 메뉴를 만들어 보세요';
    case 1: return '요리가 끝나면 화구를 눌러 꺼내요';
    case 2: return `손님을 누르면 바로 서빙! 기다리면 ${josa(s.pets[0].name, '이', '가')} 가져다줘요`;
    case 3: return '번 돈으로 꾸미기에서 가게를 꾸며 보세요';
    case 10: return '발주대를 눌러 팔 물건을 주문해 보세요';
    case 11: return '물건이 도착하면 발주대를 눌러 창고에 넣어요';
    case 12: return '진열대와 냉장고를 누르면 창고의 물건을 채워요';
    case 13: return `계산대 앞에 온 손님을 누르면 계산! 기다리면 ${josa(s.pets[0].name, '이', '가')} 해 줘요`;
    case LESSON_CAFE: return '커피 머신을 눌러 첫 메뉴를 만들어 보세요';
    case LESSON_CAFE + 1: return '다 되면 커피 머신을 눌러 꺼내요';
    case LESSON_CAFE + 2: case LESSON_CAFE + 3: return cafeHint();
    case LESSON_WEAR: return '재봉틀을 눌러 첫 옷을 만들어 보세요';
    case LESSON_WEAR + 1: return '다 되면 재봉틀을 눌러 꺼내요';
    case LESSON_DOLL: return '마네킹을 눌러 만든 옷을 입혀 보세요. 더 잘 팔려요';
    case LESSON_PICK: case LESSON_PICK + 1: return clothesHint();
    case LESSON_CARE: return careHint();
    default: return SHOP_TYPES[s.type].pc ? pcHint() : SHOP_TYPES[s.type].bath ? bathHint() : '';
  }
}

// 첫 안내가 빈 기구를 눌러 처음 만들어 보라고 하는 중이면 그 기구. 아니면 null
export const lessonMaker = () => ([0, 10, LESSON_CAFE, LESSON_WEAR, LESSON_COOK, LESSON_BATH].includes(G.state.tut) && stoves().find(st => !st.cook)) || null;

// 지금 가게가 lv 레벨이 되면 새로 열리는 것들 [{ kind, icon, name, text }]. name은 짧은 이름, text는 그것이 무엇인지 설명하는 글이다.
// kind: shop 다음 가게, menu 새 메뉴, guest 놓으면 새 손님이 오는 가구, stove 만드는 기구의 수, pet 새 친구, grow 가게 넓히기, furn 그 밖의 가구, own 나만의 메뉴 등급, floor 바닥, wall 벽지.
// 앞의 것일수록 할 수 있는 일이 많이 달라져서 먼저 적는다.
export function unlocksAt(lv) {
  const type = G.state.type, here = x => shopOf(x) === type && x.lv === lv && lv > 1, maker = furnOf('stove'), words = SHOP_TYPES[type].custom, out = [];
  const add = (kind, icon, name, text) => out.push({ kind, icon, name, text });
  for (const [next, shop] of Object.entries(SHOP_TYPES)) {
    if (shop.opens?.after === type && shop.opens.lv === lv && !shopOfType(next)) add('shop', shop.icon, `${shopNo(next)}호점 ${shop.name}`, '아래 골목 단추를 눌러 열 수 있어요');
  }
  for (const r of SHOP_RECIPES[type]) if (r.lv === lv) add('menu', r.icon, r.name, `새 ${words.item}`);
  const furn = Object.values(FURN).filter(f => here(f) && !f.season), first = f => f.shop === type; // 그 가게에서만 쓰는 가구를 먼저 적는다
  // 그 가구가 처음 부르는 손님. 더 낮은 레벨의 가구가 이미 부르는 손님이면(긴 진열장) 새 소식이 아니다.
  const brings = f => { const guest = guestOf(type, f); return guest && !Object.values(FURN).some(o => o.lv < f.lv && shopOf(o) === type && guestOf(type, o) === guest) ? guest : null; };
  for (const f of furn) { const guest = brings(f); if (guest) add('guest', f.sprite, f.name, `놓으면 ${josa(guest.label, '이', '가')} 와요`); }
  if (stoveLimit(lv) > stoveLimit(lv - 1)) add('stove', maker.sprite, `${maker.name} ${stoveLimit(lv)}개`, '하나 더 놓을 수 있어요');
  // 새 친구는 가장 높은 가게 레벨로 열린다. 다른 가게가 이미 넘은 레벨이면 새 소식이 아니다.
  const otherBest = Math.max(0, ...myShops().filter(shop => shop !== G.state).map(shop => levelOf(shop.xp)));
  if (lv > otherBest && PET_SLOTS.some((slot, i) => i > 0 && slot.lv === lv)) add('pet', 'heart', '새 동물 친구', '한 마리 더 데려올 수 있어요');
  if (EXPANSIONS[G.state.rows]?.lv === lv) add('grow', 'hammer', '가게 넓히기', '위아래로 한 줄 넓힐 수 있어요');
  if (WIDENINGS[G.state.cols]?.lv === lv) add('grow', 'hammer', '가게 넓히기', '옆으로 한 줄 넓힐 수 있어요');
  for (const f of [...furn.filter(first), ...furn.filter(f => !first(f))]) if (!brings(f)) add('furn', f.sprite, f.name, '새 가구');
  for (const [id, t] of Object.entries(CUSTOM_TIERS)) if (t.lv === lv && lv > 1) add('own', null, words.tiers[id], `나만의 ${ownWord(type)} 등급`);
  for (const f of Object.values(FLOORS)) if (here(f)) add('floor', null, f.name, '새 바닥');
  for (const w of Object.values(WALLS)) if (here(w)) add('wall', null, w.name, '새 벽지');
  return out;
}

// 지금 손님이 기다리는 메뉴들(만들어 두면 바로 나간다)
export const wanted = () => new Set(G.world.customers.filter(c => c.order && (c.state === 'wait' || c.request === 'soap')).map(c => c.order));
// 그 가게에서 다 만들어져 꺼내기를 기다리는 것의 수
export const doneIn = shop => shop.items.filter(it => it.cook && Date.now() >= it.cook.end).length;

// ───── 길 찾기 ─────

export function blockGrid() {
  const C = cols(), grid = new Uint8Array(C * G.state.rows);
  for (const i of G.state.items) if (FURN[i.type].block) for (let k = 0; k < widthOf(i.type); k++) grid[i.y * C + i.x + k] = 1;
  return grid;
}

// 시작 칸에서 isGoal 칸까지의 길(시작 칸 제외). 막힌 칸이라도 목적지면 들어갈 수 있다. 길이 없으면 null.
export function findPath(sx, sy, isGoal, grid = blockGrid()) {
  const rows = G.state.rows, C = cols();
  const prev = new Int16Array(C * rows).fill(-1);
  const start = sy * C + sx;
  prev[start] = start;
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const cur = queue[qi], cx = cur % C, cy = (cur - cx) / C;
    if (isGoal(cx, cy)) {
      const path = [];
      for (let n = cur; n !== start; n = prev[n]) path.unshift({ x: n % C, y: Math.floor(n / C) });
      return path;
    }
    if (grid[cur] && cur !== start) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const ni = ny * C + nx;
      if (prev[ni] !== -1 || (grid[ni] && !isGoal(nx, ny))) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  return null;
}

// 문에서 걸어서 닿는 빈 칸들(칸 번호 → 1). 가구로 둘러싸인 구석은 들어가지 않는다. 문 앞 칸은 늘 비어 있다(placeError).
function reachable() {
  const C = cols(), { rows, door } = G.state, grid = blockGrid(), seen = new Uint8Array(C * rows), queue = [door];
  seen[door] = 1;
  for (let i = 0; i < queue.length; i++) {
    const x = queue[i] % C, y = (queue[i] - x) / C;
    for (const [dx, dy] of DIRS) {
      const n = (y + dy) * C + x + dx;
      if (inBounds(x + dx, y + dy) && !seen[n] && !grid[n]) { seen[n] = 1; queue.push(n); }
    }
  }
  return seen;
}

// 친구가 설 가장 가까운 빈 칸. 가구에 갇히지 않게 문에서 닿는 칸만 고른다.
export function nearestFree(x, y) {
  const open = reachable(), C = cols();
  let best = null, bestD = Infinity;
  for (let i = 0; i < open.length; i++) {
    const tx = i % C, ty = (i - tx) / C, d = Math.abs(tx - x) + Math.abs(ty - y);
    if (open[i] && d < bestD) { best = { x: tx, y: ty }; bestD = d; }
  }
  return best;
}

// 손님 자리. 음식을 파는 가게는 테이블 옆에 붙은 의자(sits)이고, 서서 고르는 가게(stand)는 옷걸이 옆의 빈 칸이다(옷걸이마다 한 명).
// 분식에는 곁에 서는 자리도 있다: 어묵 통과 포장 선반(NOOKS)의 옆 칸. 손님 얼굴이 보이게 되도록 왼쪽이나 오른쪽에 선다.
// 직접 고르는 가게(self)에서는 진열대·냉장고(goods인 가구) 옆의 빈 칸이고, 계산대 앞에 줄 서는 칸은 비워 둔다.
// { id, x, y: 손님이 있는 칸, tx, ty: 테이블이나 옷걸이가 있는 칸, stand: 서 있는 자리인지, kind: 자리의 종류(의자의 sits, 곁에 서는 가구의 role, PC석의 pcSeat) }
// 긴 의자와 안락의자는 그 의자를 따로 쓰는 가게(SHOP_TYPES의 seats)가 아니면 스툴과 같다.
const STAND_DIRS = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // 앞(아래), 옆, 뒤 순서로 빈 칸을 찾는다
const NOOKS = ['eomuk', 'togo'], NOOK_DIRS = [[-1, 0], [1, 0], [0, 1]];
function seatsOf(s) {
  const at = (x, y) => topAt(s.items, x, y);
  const out = [], cfg = SHOP_TYPES[s.type];
  if (cfg.pc) {
    const taken = new Set();
    for (const desk of s.items) {
      if (!FURN[desk.type]?.pcSeat) continue;
      const d = STAND_DIRS.find(([dx, dy]) => {
        const x = desk.x + dx, y = desk.y + dy;
        return x >= 0 && y >= 0 && x < s.cols && y < s.rows
          && !taken.has(y * s.cols + x) && !FURN[at(x, y)?.type]?.block;
      });
      if (!d) continue;
      const x = desk.x + d[0], y = desk.y + d[1];
      taken.add(y * s.cols + x);
      out.push({ id: desk.id, x, y, tx: desk.x, ty: desk.y, pc: true, kind: FURN[desk.type].pcSeat });
    }
    return out;
  }
  // 목욕탕의 손님 자리는 주인이 앉아 기다리는 의자다(테이블이 없어도 된다). 소파에는 둘이 앉아서 key로 구분한다.
  if (cfg.bath) return s.items.flatMap(it => Array.from({ length: restsOf(it.type) }, (_, k) => ({ id: it.id, key: `${it.id}.${k}`, x: it.x + k, y: it.y, tx: it.x + k, ty: it.y + 1, kind: 'rest' })));
  if (cfg.stand) {
    const taken = new Set(cfg.self ? queueCells(s).map(c => c.y * s.cols + c.x) : []);
    for (const rack of s.items) {
      if (!(cfg.self ? FURN[rack.type].goods : FURN[rack.type].rack)) continue;
      const d = STAND_DIRS.find(([dx, dy]) => {
        const x = rack.x + dx, y = rack.y + dy;
        return x >= 0 && y >= 0 && x < s.cols && y < s.rows && !taken.has(y * s.cols + x) && !FURN[at(x, y)?.type]?.block;
      });
      if (!d) continue;
      taken.add((rack.y + d[1]) * s.cols + rack.x + d[0]);
      out.push({ id: rack.id, x: rack.x + d[0], y: rack.y + d[1], tx: rack.x, ty: rack.y, stand: true });
    }
    return out;
  }
  const taken = new Set([s.door]);
  for (const st of s.items) {
    const { sits, role } = FURN[st.type], nook = NOOKS.includes(role) && !!cfg.roles?.includes(role);
    if (!sits && !nook) continue;
    const d = nook ? NOOK_DIRS.find(([dx, dy]) => {
      const x = st.x + dx, y = st.y + dy;
      return x >= 0 && x < s.cols && y < s.rows && !taken.has(y * s.cols + x) && !FURN[at(x, y)?.type]?.block;
    }) : DIRS.find(([dx, dy]) => FURN[at(st.x + dx, st.y + dy)?.type]?.table);
    if (!d) continue;
    const seat = { id: st.id, x: st.x, y: st.y, tx: st.x + d[0], ty: st.y + d[1], kind: cfg.seats?.includes(sits) ? sits : 'stool' };
    if (nook) {
      Object.assign(seat, { x: seat.tx, y: seat.ty, tx: st.x, ty: st.y, stand: true, kind: role });
      taken.add(seat.y * s.cols + seat.x);
    }
    out.push(seat);
  }
  return out;
}
const seats = () => seatsOf(G.state);
export const pcSeats = () => SHOP_TYPES[G.state.type].pc ? seatsOf(G.state) : [];
export const bathSeats = () => SHOP_TYPES[G.state.type].bath ? seatsOf(G.state) : [];
export const rackSeats = () => SHOP_TYPES[G.state.type].display ? seatsOf(G.state) : [];
export const seatCount = () => seats().length;
export const hasSeat = kind => seats().some(s => s.kind === kind);
export const hasPairSeat = () => { const all = seats(); return all.some(s => acrossOf(s, all)); }; // 테이블을 사이에 두고 마주 보는 두 자리가 있는지

// 가구에 막혀 손님이 갈 수 없는 자리의 수
export function blockedSeats() {
  const open = reachable(), C = cols(), free = (x, y) => inBounds(x, y) && open[y * C + x];
  return seats().filter(s => !free(s.x, s.y) && !DIRS.some(([dx, dy]) => free(s.x + dx, s.y + dy))).length;
}

// 가게를 제대로 할 수 없는 배치면 그 까닭. 괜찮으면 빈 글
export function layoutIssue(s = G.state) {
  const cfg = SHOP_TYPES[s.type], stations = (...kinds) => s.items.filter(it => kinds.includes(FURN[it.type].station));
  if (cfg.self && !queueCells(s).length) return '계산대 앞 줄이 막혀서 손님이 못 와요';
  if (cfg.bath && !stations(...BATH_WASHERS).length) return '씻길 욕조가 하나도 없어요';
  const seats = seatsOf(s);
  if (!seats.length) return cfg.bath ? '주인이 앉아서 기다릴 의자가 하나도 없어요' : `${cfg.name} 손님 자리가 하나도 없어요`;
  if (s !== G.state) return '';
  if (!seats.some(seat => findPath(s.door, 0, (x, y) => x === seat.x && y === seat.y))) return '손님이 자리까지 갈 길이 막혀 있어요';
  if (!cfg.bath) return '';
  const tubs = stations('tub');
  if (!(tubs.length ? tubs : stations(...BATH_WASHERS)).some(openBeside)) return '욕조까지 갈 길이 막혀 있어요';
  const dryers = stations('dryer');
  return dryers.length && !dryers.some(openBeside) ? '드라이룸까지 갈 길이 막혀 있어요' : '';
}
// 문에서 그 가구의 바로 옆 칸까지 걸어갈 수 있는지
function openBeside({ type, x, y }) {
  const open = reachable(), w = widthOf(type), at = (tx, ty) => inBounds(tx, ty) && open[ty * cols() + tx];
  return at(x - 1, y) || at(x + w, y) || Array.from({ length: w }, (_, k) => x + k).some(tx => at(tx, y - 1) || at(tx, y + 1));
}

// ───── 편의점(직접 고르는 가게, SHOP_TYPES의 self) ─────
// 발주한 물건은 창고(state.stock)에 들어간다. 진열대·냉장고(goods인 가구)에 채워야(item.hold = { 물건 id: 개수 }) 손님이 집는다.
// 손님은 진열대를 돌며 하나씩 바구니(c.basket)에 담고, 계산대(till) 앞에 줄을 서서(queue) 맨 앞에서 계산을 기다린다(pay).
// 플레이어가 하는 일: 발주, 진열대 채우기(restock), 계산(checkout). 채우기와 계산은 동물 친구도 해 준다.
const isSelf = (shop = G.state) => !!SHOP_TYPES[shop.type].self;

// 계산대 앞에 줄을 서는 칸들(맨 앞부터). 계산대 아래쪽으로, 막혀 있으면 옆이나 위쪽으로 한 줄로 QUEUE_MAX칸까지 선다.
// 계산대가 없거나 둘레가 다 막혔으면 빈 목록이고, 그동안은 손님이 오지 않는다.
function queueCells(s) {
  const till = s.items.find(i => FURN[i.type].till);
  if (!till) return [];
  const blocked = (x, y) => x < 0 || y < 0 || x >= s.cols || y >= s.rows || !!FURN[topAt(s.items, x, y)?.type]?.block;
  for (const [dx, dy] of STAND_DIRS) {
    const cells = [];
    for (let k = 1; k <= QUEUE_MAX && !blocked(till.x + dx * k, till.y + dy * k); k++) cells.push({ x: till.x + dx * k, y: till.y + dy * k });
    if (cells.length) return cells;
  }
  return [];
}
export const queueLine = () => (isSelf() ? queueCells(G.state) : []);

// 진열대 하나에 놓인 물건 수, 그 물건이 가게 전체의 진열대에 놓인 수
export const heldOn = it => Object.values(it?.hold || {}).reduce((a, b) => a + b, 0);
export const shelved = id => G.state.items.reduce((n, it) => n + (it.hold?.[id] || 0), 0);
// 그 진열대에 놓을 수 있는 창고의 물건들(냉장 물건은 냉장고에, 나머지는 진열대에)
const refills = it => Object.keys(G.state.stock).filter(id => G.state.stock[id] > 0 && recipeOf(id) && keepOf(recipeOf(id)) === FURN[it.type].goods);
export const canRestock = it => isSelf() && !!FURN[it.type].goods && heldOn(it) < SHELF_CAP && refills(it).length > 0;

// 창고의 물건으로 그 진열대를 가득 채운다. 여러 가지가 있으면 그 진열대에 적게 놓인 것부터 하나씩 고르게 놓는다.
// 놓은 수를 돌려준다. byHand: 플레이어가 눌렀을 때(못 채운 까닭을 알려 준다).
export function restock(itemId, byHand = false, quiet = false) {
  const s = G.state, it = itemById(itemId);
  if (!it || !FURN[it.type].goods || !isSelf()) return 0;
  let moved = 0;
  for (let room = SHELF_CAP - heldOn(it); room > 0; room--) {
    const ids = refills(it);
    if (!ids.length) break;
    const hold = (it.hold ||= {});
    const id = ids.reduce((a, b) => ((hold[b] || 0) < (hold[a] || 0) ? b : a));
    hold[id] = (hold[id] || 0) + 1;
    s.stock[id]--;
    moved++;
  }
  if (!moved) {
    if (byHand) {
      fail(heldOn(it) >= SHELF_CAP ? '이미 가득 차 있어요'
        : `창고에 ${FURN[it.type].goods === 'cold' ? '냉장고' : '진열대'}에 놓을 물건이 없어요. 발주대에서 주문해 주세요`);
    }
    return 0;
  }
  if (s.tut === 12) s.tut = 13;
  if (!quiet) G.world.floats.push({ kind: 'food', icon: 'box', n: moved, x: it.x, y: it.y - 0.8, t: 0 });
  emit('restock', { item: it, n: moved });
  return moved;
}

// 지금 가게의 진열대를 모두 채운다(구경하는 가게를 열 때).
export function restockAll() {
  for (const it of G.state.items) if (FURN[it.type].goods) restock(it.id, false, true);
}

// 진열대에 놓인 것을 창고로 되돌린다(그 가구를 보관하거나 팔 때).
function unload(it) {
  for (const [id, n] of Object.entries(it.hold || {})) G.state.stock[id] = (G.state.stock[id] || 0) + n;
  delete it.hold;
}

// 손님이 서 있는 진열대에서 하나를 집어 바구니에 담는다. 아직 안 담은 것부터, 많이 놓인 것일수록 잘 집는다. 놓인 것이 없으면 false.
function pickFrom(c) {
  const it = itemById(c.seat.id), hold = it?.hold;
  if (!hold) return false;
  const fresh = Object.keys(hold).filter(id => !c.basket.includes(id));
  const ids = fresh.length ? fresh : Object.keys(hold);
  let k = rand(ids.reduce((n, id) => n + hold[id], 0)), picked = ids[0];
  for (const id of ids) {
    if (k < hold[id]) { picked = id; break; }
    k -= hold[id];
  }
  if (--hold[picked] <= 0) delete hold[picked];
  if (!Object.keys(hold).length) delete it.hold;
  c.basket.push(picked);
  return true;
}

// 손님이 아직 안 들른 진열대 가운데 물건이 놓인 곳으로 간다. 갈 곳이 없으면 false.
function nextStop(c) {
  const grid = blockGrid();
  const taken = new Set(G.world.customers.filter(o => o !== c && !o.tried).map(o => o.seat.id));
  const open = seats().filter(s => !taken.has(s.id) && !c.seen.includes(s.id) && heldOn(itemById(s.id)) > 0);
  while (open.length) {
    const seat = open.splice(rand(open.length), 1)[0];
    const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === seat.x && y === seat.y, grid);
    if (!path) continue;
    Object.assign(c, { seat, path, state: 'in', t: 0 });
    c.seen.push(seat.id);
    return true;
  }
  return false;
}

// 계산을 기다리는 손님들을 온 차례대로 줄 세운다. 줄이 꽉 찼으면 뒤의 손님은 서 있던 진열대 앞에서 기다린다.
function lineUp() {
  const cells = queueCells(G.state);
  const line = G.world.customers.filter(c => c.state === 'queue' || c.state === 'pay').sort((a, b) => a.qn - b.qn);
  line.forEach((c, i) => {
    const cell = cells[i];
    if (!cell) return;
    c.qi = i;
    if (c.qx === cell.x && c.qy === cell.y) return;
    const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === cell.x && y === cell.y);
    if (!path) return;
    // tried: 진열대 앞을 비웠다(그 자리에 다음 손님이 올 수 있다)
    Object.assign(c, { qx: cell.x, qy: cell.y, path, tried: true, state: 'queue' });
  });
}

// 바구니 값을 받는다. 서로 다른 것을 같이 사면 묶음 덤이 붙고, 분위기가 좋으면 팁을 준다.
function settle(c) {
  const s = G.state, n = c.basket.length;
  if (!n) return;
  const sum = c.basket.reduce((total, id) => total + (recipeOf(id)?.price || 0), 0);
  const price = Math.round(sum * bundleBonus(new Set(c.basket).size));
  const tip = Math.random() < Math.min(0.6, charm() * 0.03) ? Math.max(1, Math.round(price * 0.25)) : 0;
  s.coins += price + tip;
  s.stats.sold += n;
  s.stats.earned += price + tip;
  bump('sell', n);
  bump('earn', price + tip);
  G.world.floats.push({ kind: 'coin', n: price + tip, x: c.x, y: c.y, t: 0 });
  emit('sale');
  addXp(n);
  if (c.specialRequest?.kind === 'favorite') c.specialMatched = c.basket.includes(c.specialRequest.target);
  Object.assign(c, { order: c.basket[0], bought: true, basket: [] }); // 산 것을 들고 나간다
  completeGuest(c);
}

// 계산대 맨 앞에서 계산을 기다리는 손님. 없으면 null.
export const payer = () => G.world.customers.find(c => c.state === 'pay') || null;

// 계산한다. byHand: 플레이어가 직접 눌러서 계산한 경우(친구가 한 계산과 구분한다)
export function checkout(c, byHand = false) {
  if (c.state !== 'pay') return false;
  settle(c);
  if (byHand) bump('serve', 1);
  if (G.state.tut === 13 && !G.visit) G.state.tut = 4;
  leave(c);
  return true;
}

// 너무 오래 기다린 손님은 담은 것을 내려놓고(창고로 돌아간다) 시무룩하게 나간다.
function giveUp(c) {
  for (const id of c.basket) G.state.stock[id] = (G.state.stock[id] || 0) + 1;
  c.basket = [];
  c.sad = true;
  emit('miss');
  leave(c);
}

// 직접 고르는 가게의 손님 한 명을 dt만큼 움직인다(진열대 앞에서 고르기, 줄 서기, 계산 기다리기). 이 가게의 일이 아니면 false.
function updateShopper(c, dt) {
  if (c.state === 'pick') {
    c.t += dt;
    const stocked = heldOn(itemById(c.seat.id)) > 0;
    // 놓인 것이 있으면 잠깐 고르고 집는다. 비어 있으면 채워지기를 조금 기다려 준다.
    if (c.t < (stocked ? PICK_TIME : EMPTY_WAIT)) return true;
    if (stocked) pickFrom(c);
    if (c.basket.length < c.stops && nextStop(c)) return true;
    if (c.basket.length) Object.assign(c, { state: 'queue', t: 0, qn: G.world.nextQ++, path: [] });
    else { c.sad = true; emit('miss'); leave(c); }
  } else if (c.state === 'queue') {
    c.t += dt;
    if (c.path.length) stepAlong(c, WALK_SPEED, dt);
    else if (c.tried) {
      // 줄에 서면 계산대 쪽을 본다. 맨 앞이면 계산을 기다린다.
      const till = G.state.items.find(i => FURN[i.type].till);
      if (till) { c.up = till.y < c.y; if (till.x !== c.x) c.dir = till.x > c.x ? 1 : -1; }
      if (c.qi === 0) Object.assign(c, { state: 'pay', payT: 0 });
    }
    if (c.state !== 'pay' && c.t > patience()) giveUp(c);
  } else if (c.state === 'pay') {
    c.t += dt;
    c.payT += dt;
    if (c.t > patience()) giveUp(c);
  } else return false;
  return true;
}

// 경로를 따라 움직인다. 다 가면 true.
export function stepAlong(e, speed, dt) {
  let left = speed * dt;
  while (e.path.length && left > 0) {
    const p = e.path[0], dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.01) e.dir = dx > 0 ? 1 : -1;
    e.up = dy < -0.01;
    if (d <= left) { e.x = p.x; e.y = p.y; e.path.shift(); left -= d; }
    else { e.x += (dx / d) * left; e.y += (dy / d) * left; left = 0; }
  }
  e.walk += dt;
  return e.path.length === 0;
}

// ───── 돈과 경험치 ─────

export function addXp(n) {
  if (G.visit) return; // 구경 중인 가게는 자라지 않는다
  const s = G.state, before = level();
  s.xp += n;
  const after = level();
  for (let lv = before + 1; lv <= after; lv++) {
    const reward = levelReward(lv);
    s.coins += reward;
    emit('levelup', { lv, reward, unlocks: unlocksAt(lv) });
  }
}

// ───── 손님 ─────

// kind: 온 까닭(care.js). 매운맛 손님은 매운 것을, 포장 손님은 두 그릇 있는 것을 먼저 고른다.
export function pickOrder(kind) {
  const open = allRecipes().filter(r => r.lv <= level());
  // 진열해 둔 것이 있으면 절반은 그 가운데서 고른다.
  const shown = open.filter(r => displayed(r.id));
  if (shown.length && Math.random() < DISPLAY_PULL) return shown[rand(shown.length)].id;
  const have = inStock(), wish = kind ? wishes(kind, have) : [];
  if (wish.length) return wish[rand(wish.length)].id;
  const pool = have.length && Math.random() < 0.8 ? have : open;
  return pool[rand(pool.length)].id;
}
// 단골 손님이 다시 왔을 때만 생기는 부탁. 화면에만 있는 값이라 저장하지 않는다.
// 부탁을 못 들어도 손님은 평소처럼 끝까지 이용하고, 성공했을 때만 작은 보너스를 한 번 준다.
const SPECIAL_REQUEST_BONUS = 5;
// wanting: 메뉴를 시키는 손님인지(어묵만 먹고 가는 손님은 시키지 않는다)
function returningRequest(c, entry, wanting) {
  const favorite = entry?.favorite?.id && allRecipes().find(r => r.id === entry.favorite.id);
  if (favorite && wanting && (!c.outfit || suits(c, favorite))) return { kind: 'favorite', target: favorite.id, label: `${josa(favorite.name, '을', '를')} 찾고 있어요` };
  if (SHOP_TYPES[G.state.type].pc) return { kind: 'seat', label: '반짝이는 자리에 앉고 싶대요' };
  if (SHOP_TYPES[G.state.type].self) return { kind: 'checkout', label: '계산을 부탁했어요' };
  return { kind: 'care', label: '잘 챙겨 달라고 했어요' };
}
function attachReturning(c, entry) {
  if (!entry || G.visit) return;
  // 옷가게(outfit이 있는 손님)에서는 스스로 고르는 손님만 늘 사던 옷을 찾는다. 마네킹을 보고 왔거나 색을 못 고르는 손님은 온 까닭이 먼저다.
  const wanting = c.outfit ? c.kind === 'shop' : !!c.order || isSelf() || c.pc || (c.bath && c.kind !== 'spa'), request = returningRequest(c, entry, wanting);
  // first: 이 가게에 처음으로 다시 온 손님(글 알림은 이때만 띄운다)
  const first = !guestBook().some(g => g.visits > 1);
  Object.assign(c, { guestId: entry.id, guestName: entry.name, returning: true, specialRequest: request, first });
  emit('specialRequest', { first, incoming: true, guest: entry.name });
  // 음식·카페·옷가게는 부탁한 단골 메뉴를 바로 주문한다. 재고가 없으면 기존처럼 다른 메뉴로 바뀐다. PC방과 목욕탕에서는 나중에 시킨다(pc.js, bath.js).
  if (request.kind === 'favorite' && c.order) { if (c.outfit) setOrder(c, recipeOf(request.target)); else c.order = request.target; }
}

function specialRequestFulfilled(c) {
  const request = c.specialRequest;
  if (!request) return false;
  if (request.kind === 'favorite') return c.specialMatched || c.order === request.target;
  if (request.kind === 'seat') return c.goodSeat;
  return true;
}
function resolveSpecialRequest(c) {
  if (!c.specialRequest || c.specialDone || !specialRequestFulfilled(c)) return;
  c.specialDone = true;
  const s = G.state;
  s.coins += SPECIAL_REQUEST_BONUS;
  s.stats.earned += SPECIAL_REQUEST_BONUS;
  bump('earn', SPECIAL_REQUEST_BONUS);
  G.world.floats.push({ kind: 'coin', n: SPECIAL_REQUEST_BONUS, x: c.x, y: c.y, t: 0 });
  emit('specialRequest', { first: c.first, bonus: SPECIAL_REQUEST_BONUS });
}

const LOOKS = [...GUEST_NAMES.keys()]; // 손님 얼굴의 번호들
// 지금 가게에 와 있는 얼굴들과 가게 앞을 지나가는 사람의 얼굴(G.world.passer, main.js가 적는다)
export const facesHere = () => new Set([G.world.passer, ...G.world.customers.filter(c => c.friend == null).flatMap(c => [c.look, c.mate])]);
// 새로 오는 손님 다섯에 하나는 손님 도감에 있는 손님이 다시 온 것이다.
// 지금 가게에 와 있는 얼굴은 빼고 고른다. from: 어울리는 얼굴들(GUESTS의 looks)
function returningGuest(from = LOOKS) {
  if (!guestBook().length || Math.random() >= 0.2) return null;
  const here = facesHere(), away = guestBook().filter(g => from.includes(g.look) && !here.has(g.look));
  return away[rand(away.length)] || null;
}
// 새로 오는 손님의 얼굴: 지금 가게에 없는 사람. 도감에서 아직 못 만난 사람부터 온다. 모두 와 있을 때만 같은 얼굴이 또 온다.
// from: 어울리는 얼굴들. 그 얼굴이 다 와 있으면 다른 사람이 온다. not: 같이 온 친구의 얼굴
export function freshLook(from = LOOKS, not = null) {
  const here = facesHere(), others = LOOKS.filter(look => look !== not), away = others.filter(look => !here.has(look));
  const fits = away.filter(look => from.includes(look)), unmet = fits.filter(look => !guestBook().some(g => g.look === look));
  const pool = [unmet, fits, away, others].find(looks => looks.length);
  return pool[rand(pool.length)];
}

function trySpawn() {
  const w = G.world, door = G.state.door, self = isSelf(), kinds = GUESTS[G.state.type];
  if (self && !queueCells(G.state).length) return; // 계산할 곳이 없으면 손님이 오지 않는다
  const invite = { pc: newPcGuest, bath: newBathGuest, clothes: newClothesGuest }[G.state.type]; // 손님을 스스로 만드는 가게
  if (invite) {
    const returning = returningGuest(), c = invite(returning);
    if (!c) return;
    if (returning) attachReturning(c, returning);
    w.customers.push(c);
    if (c.pal) w.customers.push(c.pal);
    if (c.pc && (G.edit || G.visit)) pcSeatSelf();
    greet();
    emit('enter');
    return;
  }
  // 계산하러 줄을 선 손님(tried)은 진열대 앞을 비운 것이다.
  const taken = new Set(w.customers.filter(c => !c.tried).map(c => c.seat.id));
  let free = seats().filter(s => !taken.has(s.id));
  // 직접 고르는 가게의 손님은 물건이 놓인 진열대부터 찾는다. 다 비어 있으면 빈 진열대 앞에서 기다려 본다.
  if (self && free.some(s => heldOn(itemById(s.id)) > 0)) free = free.filter(s => heldOn(itemById(s.id)) > 0);
  const grid = blockGrid();
  while (free.length) {
    // 온 까닭이 있는 가게(분식, 카페)에서는 까닭을 먼저 고르고, 그 까닭에 맞는 자리에 앉힌다.
    const kind = kinds ? pickKind(free) : undefined, why = kinds?.[kind];
    if (kinds && !why) return;
    const fits = why ? seatsFor(why, free) : free, seat = fits[rand(fits.length)];
    free = free.filter(s => s !== seat);
    const path = findPath(door, 0, (x, y) => x === seat.x && y === seat.y, grid);
    if (!path) continue;
    const returning = returningGuest(why?.looks), look = returning?.look ?? freshLook(why?.looks);
    const c = {
      id: w.nextCid++, look, seat, order: self || kind === 'eomuk' ? null : pickOrder(kind),
      x: door, y: -1, path: [{ x: door, y: 0 }, ...path],
      state: 'in', t: 0, dir: 1, up: false, walk: 0, claim: null,
      round: 1, rounds: self ? 1 : why?.again ? 2 : rounds(), // 몇 번째 주문인지, 모두 몇 번 시킬지
      ...(why && { kind, mate: why.two ? freshLook(why.looks, look) : null, sticks: 0, wants: kind === 'eomuk' ? 2 + rand(3) : 0 }),
      // 직접 고르는 가게: 담은 것, 들른 진열대, 들를 곳 수
      ...(self && { basket: [], seen: [seat.id], stops: rounds() }),
    };
    if (G.state.type === 'cafe' && !joinCafe(c, free)) continue;
    if (returning) attachReturning(c, returning);
    w.customers.push(c);
    if (c.pal) w.customers.push(c.pal);
    if (c.rounds > rounds() || kind === 'togo') w.spawnT += paceOf(G.state); // 두 그릇을 시키는 손님 뒤에는 그만큼 뜸하게 온다(주문이 들어오는 빠르기는 같다)
    greet();
    emit('enter');
    return;
  }
}

// '친구' 단계부터는 들어오는 손님을 반긴다: 꼬리를 흔들고, 가만히 있었다면 문 쪽을 본다.
function greet() {
  for (const p of G.world.pets) {
    if (bondOf(petById(p.id).love) < 1 || ['nap', 'use', 'play', 'bath', 'lap', 'runway'].includes(p.state) || p.eat) continue;
    p.wag = 1.6;
    if (p.state === 'idle') {
      p.dir = G.state.door >= p.x ? 1 : -1;
      p.t = Math.max(p.t, 1.2);
    }
  }
}

export function leave(c) {
  const door = G.state.door;
  const toDoor = grid => findPath(Math.round(c.x), Math.max(0, Math.round(c.y)), (x, y) => x === door && y === 0, grid);
  const path = (c.pc && toDoor(pcLanes())) || toDoor(); // PC방에서는 앉아 있는 손님을 피해서 나간다
  if (!path) { c.state = 'gone'; return; }
  c.path = [...path, { x: door, y: -1 }];
  c.state = 'out';
}

// 받았지만 아직 값을 안 낸 손님(먹는 중, 먹다가 부탁하는 중). 옷가게 손님은 clothes.js가 따로 센다(unpaid).
const served = c => c.state === 'eat' || (c.state === 'ask' && c.back === 'eat');

// 값을 받는다. 진열해 둔 것은 더 받고, 옷가게에서 입어 보고 사는 손님(outfit.it)은 꼭 팁을 준다. c.n: 포장해 가는 그릇 수(안 적으면 하나)
export function pay(c) {
  const s = G.state, n = c.n || 1, price = priceOf(recipeOf(c.order)) * n;
  const tip = c.outfit?.it || Math.random() < Math.min(0.6, charm() * 0.03) ? Math.max(1, Math.round(price * (c.outfit ? WEAR_TIP : 0.25))) : 0;
  s.coins += price + tip;
  s.stats.sold += n;
  s.stats.earned += price + tip;
  bump('sell', n);
  bump('earn', price + tip);
  // 서빙 안내는 세 그릇 팔 때까지 보여 준다. (친구가 먼저 서빙해도 읽을 시간이 있게)
  if (s.tut === 2 && s.stats.sold >= 3) s.tut = 3;
  G.world.floats.push({ kind: 'coin', n: price + tip, x: c.x, y: c.y, t: 0 });
  if (c.specialRequest?.kind === 'favorite' && c.order === c.specialRequest.target) c.specialMatched = true;
  emit('sale');
  addXp(n);
}

export const guestStageOf = entry => GUEST_MILESTONES.filter(m => entry.visits >= m.visits).at(-1).name;

export function completeGuest(c, care = true) {
  if (G.visit || c.guestDone) return;
  c.guestDone = true;
  const s = G.state;
  let entry = c.guestId && s.guestBook.find(g => g.id === c.guestId);
  if (!entry) {
    if (s.guestBook.some(g => g.look === c.look)) return; // 이미 아는 얼굴이다. 다시 찾아온 날(별이 붙은 손님)만 센다
    entry = {
      id: Math.max(0, ...s.guestBook.map(g => g.id)) + 1,
      name: GUEST_NAMES[c.look],
      look: c.look,
      visits: 0,
      care: 0,
      lastDay: '',
      favorite: c.order && recipeOf(c.order) ? { id: c.order, name: recipeOf(c.order).name } : null,
      rewards: 0,
      ...(c.bath && { pet: c.pet.species }),
    };
    s.guestBook.push(entry);
  }
  const before = entry.visits;
  entry.visits++;
  if (care) entry.care = Math.min(entry.visits, entry.care + 1);
  entry.lastDay = dayKey();
  if (!entry.favorite && c.order && recipeOf(c.order)) {
    entry.favorite = { id: c.order, name: recipeOf(c.order).name };
  }
  const milestone = GUEST_MILESTONES.find(m => m.visits > before && m.visits <= entry.visits);
  resolveSpecialRequest(c);
  const reward = milestone?.stamps || 0;
  if (reward) s.stamps += reward;
  entry.rewards += reward;
  emit('guest', { entry, stage: guestStageOf(entry), reward, met: s.guestBook.length });
}

export const guestBook = () => G.state.guestBook || [];
// 단골이 된다: 머무는 가게에서 하트를 끝까지 다 채우고 나가는 손님. 열 명마다 감사 선물을 받는다. 구경 중인 가게에서는 세지 않는다.
export function becomeRegular(c) {
  const w = G.world, s = G.state;
  for (let i = 0; i < 3; i++) w.floats.push({ kind: 'heart', x: c.x + (i - 1) * 0.45, y: c.y - 0.6 - (i % 2) * 0.3, t: -i * 0.12 });
  if (G.visit) return;
  s.regulars = regulars() + 1;
  const gift = s.regulars % REGULAR_EVERY === 0 ? regularGift(level(), s.type) : 0;
  s.coins += gift;
  emit('regular', { n: s.regulars, gift });
}

// byHand: 플레이어가 손님을 직접 눌러서 가져다준 경우(친구가 한 서빙과 구분한다)
export function serve(c, byHand = false) {
  const s = G.state;
  if (c.state !== 'wait') return false;
  if (!(s.stock[c.order] > 0)) return fail(`${recipeOf(c.order).name} 재고가 없어요`);
  s.stock[c.order]--;
  G.world.floats.push({ kind: 'heart', x: c.x, y: c.y - 0.6, t: 0 });
  if (c.kind === 'togo') {
    // 포장 손님은 두 그릇까지 봉지에 담아 바로 값을 내고 나간다.
    c.n = s.stock[c.order] > 0 ? 2 : 1;
    s.stock[c.order] -= c.n - 1;
    pay(c);
    completeGuest(c);
    c.bag = true;
    leave(c);
    scene('togo', c, Math.max(0.3, Math.min(1.4, (c.path.length - 1.5) / WALK_SPEED))); // 받은 코인이 사라지고 봉지를 들고 걸어가는 모습. 문 앞에 섰던 손님은 나가기 전에 찍는다
  } else if (s.type === 'clothes') gotClothes(c);
  else {
    c.state = 'eat';
    c.t = SHOP_TYPES[s.type].eat;
    if (s.type === 'cafe') startTreat(c); else startMeal(c);
  }
  if (byHand) bump('serve', 1);
  emit('serve');
  return true;
}

// 앉은 자리에서 테이블 쪽을 본다.
export function faceTable(c) {
  if (c.seat.tx !== c.seat.x) c.dir = c.seat.tx > c.seat.x ? 1 : -1;
  c.up = c.seat.ty < c.seat.y;
}

function updateCustomers(dt) {
  const w = G.world, s = G.state, self = isSelf(), own = { cafe: updateCafe, clothes: updateClothes }[s.type]; // own: 그 가게 손님만 하는 일. 하지 않은 일은 아래에서 한다
  if (self) lineUp();
  for (const c of w.customers) {
    if (c.pc) { updatePc(c, dt); continue; }
    if (c.bath) { updateBath(c, dt); continue; }
    if (self && updateShopper(c, dt)) continue;
    if (own?.(c, dt)) continue;
    if (c.state === 'in') {
      if (stepAlong(c, WALK_SPEED, dt)) {
        c.state = self ? 'pick' : c.kind === 'eomuk' ? 'nibble' : 'wait';
        c.t = 0;
        faceTable(c);
      }
    } else if (c.state === 'wait') {
      c.t += dt;
      // 없는 메뉴를 기다리다가, 있는 메뉴로 마음을 바꾼다.
      if (c.t > 6 && !(s.stock[c.order] > 0)) {
        const have = inStock();
        if (have.length) c.order = have[rand(have.length)].id;
      }
      // 끝내 못 받으면 시무룩하게 나간다.
      if (c.t > patience()) { c.sad = true; emit('miss'); leave(c); }
    } else if (c.state === 'eat') {
      c.t -= dt;
      if (updateMeal(c, dt) || c.t > 0) continue; // 먹다가 부탁한다(care.js)
      pay(c);
      // 한 그릇 더 먹는 분식 손님은 쉬었다가 한 번 더 시킨다.
      if (c.round < c.rounds) { c.state = 'rest'; c.t = STAY_REST; continue; }
      completeGuest(c);
      leave(c);
    } else if (c.state === 'rest') {
      if ((c.t -= dt) <= 0) Object.assign(c, { round: c.round + 1, order: pickOrder(c.kind), state: 'wait', t: 0 });
    } else if (c.state === 'ask' || c.state === 'nibble') {
      updateCare(c, dt);
    } else if (c.state === 'pose') {
      if ((c.t -= dt) <= 0) leave(c);
    } else if (c.state === 'out') {
      if (stepAlong(c, WALK_SPEED, dt)) c.state = 'gone';
    }
  }
  w.customers = w.customers.filter(c => c.state !== 'gone');
}
// 손님이 기다려 주는 시간. '친구' 단계 이상인 동물 친구 한 마리마다 15%씩 길어지고, 카페에 커피 로스터가 있으면 더 길어진다.
export const patience = () => PATIENCE * (1 + 0.15 * G.state.pets.filter(p => isHere(p) && bondOf(p.love) >= 1).length) * (G.state.type === 'cafe' && stationOf('aroma') ? AROMA_CALM : 1);
export const patienceLeft = c => 1 - c.t / patience();
// 친구가 챙길 손님: 시킨 것의 재고가 있는 손님, 편의점에서는 계산을 기다리는 손님
const wantsHelp = c => c.state === 'pay' || (c.state === 'wait' && G.state.stock[c.order] > 0);

// ───── 동물 친구 ─────
// 친밀도 단계(data.js의 BONDS)마다 생기는 일: 1 손님을 반기고 손님이 더 기다려 줌, 2 선물을 물어 옴, 3 신나는 시간 두 배, 4 서빙이 빨라짐
export const TREAT_TIME = 1.3; // 간식을 받아서 다 먹는 데 걸리는 시간(초)

function updatePet(p, dt) {
  const w = G.world, s = G.state, { bath } = SHOP_TYPES[s.type];
  // 목욕탕에서 씻는 동안에는 욕조 안에 있다(bath.js가 움직인다). 씻기는 일이 없어졌으면 가게로 돌아온다.
  if (p.state === 'bath') { if (!beingWashed(p.id)) Object.assign(p, nearestFree(Math.round(p.x), Math.round(p.y)), { state: 'idle', path: [], t: 1 }); return; }
  const bond = bondOf(petById(p.id).love);
  for (const k of ['boost', 'petCd', 'joy', 'wag', 'spin']) p[k] = Math.max(0, p[k] - dt);
  const speed = PET_SPEED * (p.boost > 0 ? 1.6 : 1) * (bond >= 4 ? 1.15 : 1);
  // 물어 온 선물은 받아 갈 때까지 머리 위에 떠 있다. 구경 중인 가게에서는 생기지 않는다.
  if (!G.visit && !p.gift && bond >= 2 && (p.giftT -= dt) <= 0) {
    p.gift = 5 + rand(6) + level();
    p.giftT = 240 + Math.random() * 180;
  }
  if (playing(p)) { updatePlay(p, dt); return; }
  // 간식을 다 먹으면 기뻐한다. 좋아하는 간식이면 제자리에서 돌고 한 번 더 운다. 먹는 동안에는 서빙 중이 아니면 제자리에 있는다.
  if (p.eat && (p.eat.t -= dt) <= 0) {
    const { fav } = p.eat;
    p.eat = null;
    rejoice(p, fav ? 3 : 2);
    if (fav) p.spin = 0.8;
    for (let i = 0; i <= (fav ? 1 : 0); i++) w.floats.push({ kind: 'heart', x: p.x + i * 0.5, y: p.y - 0.4 - i * 0.3, t: -i * 0.15 });
    emit('cheer', { pet: petById(p.id), fav });
  }
  if (p.eat && p.state !== 'serve' && p.state !== 'errand') return;
  if (p.state === 'lap') { updateLap(p, dt); return; } // 카페 손님이 불러서 가거나 곁에 있다(cafe.js)
  if (p.state === 'runway') { updateRunway(p, dt); return; } // 옷가게에서 패션쇼를 하고 있다(clothes.js)
  if (p.state === 'errand') { (SHOP_TYPES[s.type].pc ? updateErrand : bath ? runBath : runCare)(p, speed, dt); return; }
  if (p.state === 'serve') {
    const c = w.customers.find(c => c.id === p.target);
    const stillWanted = c && wantsHelp(c);
    if (stillWanted && !stepAlong(p, speed, dt)) return;
    if (stillWanted) (c.state === 'pay' ? checkout : serve)(c);
    if (c) c.claim = null;
    Object.assign(p, { state: 'idle', t: stillWanted ? 1 : 0.5, path: [], target: null });
    return;
  }
  // 편의점: 진열대 옆까지 가서 창고의 물건을 채운다.
  if (p.state === 'fill') {
    if (!stepAlong(p, speed, dt)) return;
    restock(p.fill);
    Object.assign(p, { state: 'idle', t: 0.8, path: [], fill: null });
    return;
  }

  // 손님이 기다리면 하던 일을 멈추고 서빙하러(편의점에서는 계산하러) 간다. (1.2초는 직접 누를 틈)
  // 다른 친구가 맡은 손님(claim)은 건너뛴다.
  p.think -= dt;
  if (p.think <= 0) {
    p.think = 0.3;
    if (SHOP_TYPES[s.type].pc && takeErrand(p)) return;
    const grid = blockGrid();
    const beside = (tx, ty) => (x, y) => !grid[y * cols() + x] && Math.abs(x - tx) + Math.abs(y - ty) === 1;
    for (const c of w.customers) {
      if (!wantsHelp(c) || (c.state === 'pay' ? c.payT : c.t) < 1.2 || c.claim != null) continue;
      const spot = c.state === 'pay' ? { x: Math.round(c.x), y: Math.round(c.y) } : c.seat;
      const path = findPath(Math.round(p.x), Math.round(p.y), beside(spot.x, spot.y), grid);
      if (path) {
        c.claim = p.id;
        Object.assign(p, { state: 'serve', target: c.id, path, act: null, meet: null });
        return;
      }
    }
    if (GUESTS[s.type] && (bath ? takeBath : takeCare)(p)) return; // 가져다줄 음식이 없으면 부탁을 들어주러 간다
    // 편의점: 계산할 손님이 없으면, 반 넘게 빈 진열대를 채우러 간다(다른 친구가 가고 있는 곳은 빼고).
    if (isSelf()) {
      const going = new Set(w.pets.map(q => q.fill));
      for (const it of s.items) {
        if (going.has(it.id) || heldOn(it) > SHELF_CAP / 2 || !canRestock(it)) continue;
        const path = findPath(Math.round(p.x), Math.round(p.y), beside(it.x, it.y), grid);
        if (path) {
          Object.assign(p, { state: 'fill', fill: it.id, path, act: null, meet: null });
          return;
        }
      }
    }
  }

  if (p.state === 'walk') {
    if (stepAlong(p, speed * 0.6, dt)) {
      const pal = p.meet != null && w.pets.find(q => q.id === p.meet);
      p.meet = null;
      if (p.goUse != null) { startUse(p); return; }
      const onBed = itemAt(p.x, p.y)?.type === 'dogbed';
      p.state = onBed ? 'nap' : 'idle';
      p.t = onBed ? 10 + Math.random() * 10 : 1 + Math.random() * 3;
      if (pal && !onBed) meet(p, pal);
    }
    return;
  }

  if (p.act) {
    if ((p.act.t -= dt) > 0) return;
    p.act = null;
    p.t = 0.6 + Math.random() * 1.5;
    return;
  }
  p.t -= dt;
  if (p.t > 0) return;
  p.state = 'idle'; // 낮잠을 자거나 가구를 쓰고 있었다면 일어난다
  // 걸어가는 대신 가끔은 배운 재주를 보여 주고, 친구 가구를 쓰러 가고, 제자리에서 딴짓을 하고, 다른 친구 곁으로 간다.
  if (showOff(p) || (Math.random() < 0.3 && goUse(p))) return;
  if (Math.random() < 0.35) {
    const [kind, min, max] = PET_ACTS[rand(PET_ACTS.length)], len = min + Math.random() * (max - min);
    p.act = { kind, t: len, len };
    return;
  }
  if (w.meetCd <= 0 && goMeet(p, speed * 0.6)) return;
  const beds = s.items.filter(i => i.type === 'dogbed');
  const goal = beds.length && Math.random() < 0.35
    ? beds[rand(beds.length)]
    : { x: rand(cols()), y: rand(s.rows) };
  const path = findPath(Math.round(p.x), Math.round(p.y), (x, y) => x === goal.x && y === goal.y);
  const onChair = pcSeats().some(seat => seat.x === goal.x && seat.y === goal.y); // PC방에서는 의자 위에 서지 않는다
  if (path && path.length && !onChair && !FURN[itemAt(goal.x, goal.y)?.type]?.block) { p.state = 'walk'; p.path = path; }
  else { p.state = 'idle'; p.t = 1; }
}

// 가만히 있는 다른 친구의 바로 옆 칸으로 걸어간다. 갈 친구나 길이 없으면 false.
function goMeet(p, speed) {
  const w = G.world, grid = blockGrid(), C = cols();
  const idle = w.pets.filter(q => q !== p && q.state === 'idle' && !q.eat && q.joy <= 0);
  if (!idle.length) return false;
  const pal = idle[rand(idle.length)];
  const path = findPath(Math.round(p.x), Math.round(p.y), (x, y) => y === pal.y && Math.abs(x - pal.x) === 1 && !grid[y * C + x], grid);
  if (!path) return false;
  w.meetCd = MEET_EVERY;
  pal.t = Math.max(pal.t, path.length / speed + 1); // 올 때까지 기다려 준다
  if (!path.length) { meet(p, pal); return true; }
  Object.assign(p, { state: 'walk', path, meet: pal.id });
  return true;
}

// 옆 칸에 나란히 선 두 친구가 마주 보고 꼬리를 흔든다. 그 사이 다른 데로 가 버렸으면 아무 일도 없다.
function meet(p, pal) {
  if (pal.state !== 'idle' || pal.eat || pal.y !== p.y || Math.abs(pal.x - p.x) !== 1) return;
  for (const [a, b] of [[p, pal], [pal, p]]) Object.assign(a, { dir: b.x > a.x ? 1 : -1, wag: 2.4, act: null, t: 2.4 + Math.random() });
  G.world.floats.push({ kind: 'heart', x: (p.x + pal.x) / 2, y: p.y - 0.5, t: 0 });
}

export function addLove(pet, n) {
  const before = bondOf(pet.love);
  pet.love += n;
  if (!G.visit && bondOf(pet.love) > before) emit('bond', { pet, stage: bondOf(pet.love) });
}

// 기뻐한다: 웃는 얼굴로 그동안 제자리에 있는다. 걷던 길은 멈추고, 서빙 중이면 하던 서빙을 마저 한다.
export function rejoice(p, secs) {
  p.joy = secs;
  p.act = null;
  if (p.state === 'walk') { p.state = 'idle'; p.path = []; p.meet = null; p.goUse = null; }
  if (p.state === 'idle') p.t = Math.max(p.t, secs);
}

// 쓰다듬기. 물어 온 선물이 있으면 받는다.
export function petPet(id) {
  const p = G.world.pets.find(p => p.id === id);
  if (!p || p.petCd > 0) return;
  const pet = petById(id);
  if (p.state === 'bath') { fail(`${josa(pet.name, '은', '는')} 지금 씻는 중이에요`); return; }
  p.petCd = 0.8;
  if (p.gift) {
    G.state.coins += p.gift;
    G.world.floats.push({ kind: 'coin', n: p.gift, x: p.x, y: p.y - 0.4, t: 0 });
    emit('gift', { pet, coins: p.gift });
    p.gift = 0;
  }
  // 신나 있는 동안 또 쓰다듬어도 친밀도는 오르지 않는다(연달아 눌러서 채우지 못하게).
  if (p.boost <= 0) addLove(pet, 1);
  p.boost = PET_BOOST_TIME * (bondOf(pet.love) >= 3 ? 2 : 1);
  const at = petSpot(p);
  if (p.state === 'nap' || p.state === 'use') { p.state = 'idle'; p.t = 1; }
  rejoice(p, 1.5);
  G.world.floats.push({ kind: 'heart', x: at.x, y: at.y - 0.4 - at.up / 16, t: 0 });
  bump('pet', 1);
  emit('pet', pet);
}

// 오늘 이 친구에게 준 간식 수
export const fedToday = pet => (pet.fed?.day === dayKey() ? pet.fed.n : 0);

// 간식을 사서 바로 준다. 친구마다 하루 TREATS_PER_DAY개까지. 좋아하는 간식이면 친밀도가 두 배로 오른다.
// 가게에 있는 친구가 간식을 받아먹고(TREAT_TIME), 다 먹으면 updatePet이 기뻐하는 모습을 보여 준다.
export function feed(petId, treatId) {
  const s = G.state, pet = petById(petId), treat = TREATS[treatId];
  const p = G.world.pets.find(p => p.id === petId);
  if (!p) return fail(`${josa(pet.name, '은', '는')} 지금 다른 가게를 맡고 있어요. 그 가게에 가서 주세요`);
  if (p.state === 'bath') return fail(`${josa(pet.name, '은', '는')} 지금 씻는 중이에요. 다 씻고 나서 주세요`);
  if (fedToday(pet) >= TREATS_PER_DAY) return fail(`${josa(pet.name, '은', '는')} 오늘 배가 불러요. 내일 또 주세요`);
  if (s.coins < treat.price) return fail('코인이 모자라요');
  s.coins -= treat.price;
  pet.fed = { day: dayKey(), n: fedToday(pet) + 1 };
  const fav = PETS[pet.species].fav === treatId;
  emit('feed', { pet, fav }); // 단계가 오르면 그 소식이 뒤이어 나온다
  addLove(pet, treat.love * (fav ? 2 : 1));
  p.boost = PET_BOOST_TIME * (bondOf(pet.love) >= 3 ? 2 : 1);
  p.eat = { icon: treat.icon, t: TREAT_TIME, fav };
  p.act = null;
  if (p.state === 'nap' || p.state === 'use') { p.state = 'idle'; p.t = 1; }
  bump('treat', 1);
  return true;
}

// 다음 친구를 데려오는 조건. 더 데려올 수 없으면 null.
export const adoptSlot = () => PET_SLOTS[G.state.pets.length] || null;

export function adopt(species, name) {
  const s = G.state, slot = adoptSlot();
  name = name.trim().slice(0, PET_NAME_MAX);
  if (!slot) return fail('친구는 지금이 가장 많아요');
  if (bestLevel() < slot.lv) return fail(`레벨 ${slot.lv}부터 데려올 수 있어요`);
  if (!name) return fail('친구 이름을 지어 주세요');
  if (s.coins < slot.price) return fail('코인이 모자라요');
  s.coins -= slot.price;
  const pet = { id: s.nextPet++, species, name, love: 0, wear: {} };
  s.pets.push(pet);
  syncPets();
  emit('adopt', pet);
  return pet.id;
}

export function renamePet(id, name) {
  name = name.trim().slice(0, PET_NAME_MAX);
  if (!name) return fail('이름을 적어 주세요');
  petById(id).name = name;
  return true;
}

export function setSpecies(id, species) {
  petById(id).species = species;
  emit('wear');
}

// 옷가게에서 골라서 만든 옷들 [{ id 옷장에 넣을 이름, recipe 메뉴 id, name, left 남은 벌 수 }]. 친구 창의 옷장에 나온다. 똑같이 고른 것이 둘이면 많이 남은 쪽 하나만 준다.
export function madeClothes() {
  const shop = shopOfType('clothes'), all = (shop?.custom || []).filter(c => c.mix).map(c => ({ id: madeId(MIXES.clothes.marks(cleanMix('clothes', c.mix)).wear), recipe: c.id, name: c.name, left: shop.stock[c.id] || 0 }));
  return all.filter(o => !all.some(p => p.id === o.id && (p.left > o.left || (p.left === o.left && p.recipe < o.recipe))));
}
const MAX_MADE = 12; // 옷장에 넣어 두는 내가 만든 옷의 수. 넘치면 아무도 안 입은 가장 오래된 것부터 뺀다(백업 코드가 길어지지 않게)
// 내가 만든 옷 한 벌을 옷가게에서 꺼내 옷장에 넣는다.
function takeMade(id) {
  const s = G.state, found = madeClothes().find(o => o.id === id && o.left > 0), mine = s.closet.filter(x => wearOf(x).made);
  if (!found) return fail('재봉틀로 이 옷을 만들어 두면 입힐 수 있어요');
  shopOfType('clothes').stock[found.recipe]--;
  if (mine.length >= MAX_MADE) { const old = mine.find(x => !s.pets.some(p => p.wear.body === x)); s.closet = s.closet.filter(x => x !== old); }
  s.closet.push(id);
  return true;
}
function buyWear(id) {
  const s = G.state, item = wearOf(id);
  if (item.stamps) return fail('도장 가게에서 받을 수 있어요');
  if (!onSale(item)) return fail('지금은 팔지 않는 계절 한정 옷이에요');
  if (s.coins < item.price) return fail('코인이 모자라요');
  s.coins -= item.price;
  s.closet.push(id);
  return true;
}
// 옷을 입히거나 벗긴다. 없는 옷은 사서 입힌다. 산 옷은 모든 친구가 같이 입을 수 있다.
export function wear(petId, itemId) {
  const pet = petById(petId), item = wearOf(itemId);
  if (!G.state.closet.includes(itemId) && !(item.made ? takeMade : buyWear)(itemId)) return false;
  if (pet.wear[item.slot] === itemId) delete pet.wear[item.slot];
  else pet.wear[item.slot] = itemId;
  emit('wear');
  return true;
}

// ───── 요리 ─────

export function startCook(stoveId, recipeId) {
  const s = G.state, st = itemById(stoveId), r = recipeOf(recipeId);
  if (!st || st.cook) return fail(`이 ${josa(furnOf('stove').name, '은', '는')} 이미 만드는 중이에요`);
  if (!r || (!r.custom && shopOf(r) !== s.type)) return fail('이 가게에서는 만들 수 없는 메뉴예요');
  if (r.lv > level()) return fail(`레벨 ${r.lv}에 열려요`);
  const cost = costOf(r);
  if (s.coins < cost) return fail('코인이 모자라요');
  s.coins -= cost;
  const now = Date.now();
  st.cook = { r: r.id, start: now, end: now + r.time * STOVE_SPEED[st.lv - 1] * 1000 };
  if ([0, 10, LESSON_CAFE, LESSON_WEAR].includes(s.tut)) s.tut++; // 목욕탕의 안내는 tickBath가 가게 모습을 보고 넘긴다
  bump('cook', 1);
  emit('cook');
  return true;
}

export function collect(stoveId) {
  const s = G.state, st = itemById(stoveId);
  if (!st || cookState(st) !== 'done') return false;
  const r = recipeOf(st.cook.r);
  s.stock[r.id] = (s.stock[r.id] || 0) + r.n;
  s.stats.cooked++;
  st.cook = null;
  if ([1, 11, LESSON_CAFE + 1, LESSON_WEAR + 1].includes(s.tut)) s.tut++;
  G.world.floats.push({ kind: 'food', icon: r.icon, n: r.n, x: st.x, y: st.y - 0.8, t: 0 });
  emit('collect', r);
  addXp(r.xp);
  return true;
}

// ───── 나만의 메뉴 ─────

// 새로 만들거나(id 없음) 고친다. 성공하면 메뉴 id.
// mix: 골라서 만들었으면 고른 것(mix.js). 고칠 때 다시 보여 주고, 떡볶이의 매운 정도도 여기서 읽는다. 직접 그린 것이면 null.
export function saveCustom({ id, name, tier, px, mix }) {
  const s = G.state, words = SHOP_TYPES[s.type].custom, own = ownWord(s.type);
  name = name.trim().slice(0, CUSTOM_NAME_MAX);
  if (!name) return fail(`${own} 이름을 적어 주세요`);
  if (!validIcon(px) || px.join('').replace(/\./g, '').length < 12) return fail('그림을 조금 더 그려 주세요');
  if (CUSTOM_TIERS[tier].lv > level()) return fail(`${words.tiers[tier]} 등급은 레벨 ${CUSTOM_TIERS[tier].lv}부터 쓸 수 있어요`);
  let c = s.custom.find(c => c.id === id);
  if (!c) {
    if (s.custom.length >= MAX_CUSTOM) return fail(`나만의 ${josa(own, '은', '는')} ${MAX_CUSTOM}개까지 만들 수 있어요`);
    c = { id: `c${s.nextCustom++}` };
    s.custom.push(c);
  }
  Object.assign(c, { name, tier, px: [...px] });
  if (mix) c.mix = cleanMix(words.mix, mix); else delete c.mix;
  customCache = null;
  emit('custom', c.id);
  return c.id;
}

export function deleteCustom(id) {
  const s = G.state, w = G.world;
  if (stoves().some(st => st.cook?.r === id)) return fail('만드는 중인 것은 지울 수 없어요');
  if (s.type === 'clothes') sellGarment(id);
  // 이 메뉴를 받은 손님은 계산하고 나가고, 먹고 쉬거나 부탁하던 손님도 나간다. 기다리던 손님은 다른 메뉴를 고른다.
  for (const c of w.customers) {
    if (c.outfit || c.order !== id || !(served(c) || c.state === 'rest' || c.state === 'ask')) continue;
    if (served(c)) { pay(c); if (c.round >= c.rounds) completeGuest(c); }
    leave(c);
  }
  for (const it of s.items) {
    if (it.show === id) { delete it.show; delete it.tint; }
    if (it.hold?.[id]) { delete it.hold[id]; if (!Object.keys(it.hold).length) delete it.hold; }
  }
  for (const c of w.customers) {
    if (c.basket) c.basket = c.basket.filter(x => x !== id);
    if (c.food === id) pcSettle(c); // PC방에서 이것을 시킨 손님은 없던 일로 한다
  }
  s.custom = s.custom.filter(c => c.id !== id);
  delete s.stock[id];
  customCache = null;
  forgetSoap(id); // 목욕탕에서 이것을 시킨 손님은 다른 샴푸를 고른다
  if (s.type === 'clothes') forgetGarment(id);
  for (const c of w.customers) if (!c.bath && !c.outfit && c.order === id && (c.state === 'in' || c.state === 'wait')) c.order = pickOrder(c.kind);
  emit('custom', id);
  return true;
}

// ───── 꾸미기 ─────

// tab·cat·show·top: 목록에서 보고 있는 것과 내려가 있는 높이(ui-edit.js), open: 목록을 펴 두었는지, hot: 지금 손가락이 누른 가구 id(main.js), place: 놓으려고 고른 가구, floor: 칠하려고 고른 바닥,
// sel: 고른 가구 id, drag: 끌고 있는 가구 { id, x, y, ok }, pending: 구매 확정을 기다리는 것(아래 '구매 확정' 참고), undo: 되돌리는 함수들
export function enterEdit() {
  endPlay();
  G.edit = { tab: 'furn', cat: 'here', show: 'all', top: 0, open: false, hot: null, place: null, floor: null, sel: null, drag: null, pending: null, undo: [], dirty: false };
  if (SHOP_TYPES[G.state.type].pc) pcSeatSelf();
  if (G.state.tut === 3) G.state.tut = 4;
  G.world.shots = []; // 꾸미는 화면은 찍지 않는다. 그 장면이 다시 나오면 찍는다
  G.world.pour = G.world.choosing = null;
}

// 손님이 받은 것이 있으면 값을 낸다.
function payUp(c) {
  if (c.bath) settleBath(c); // 목욕탕 손님은 다 씻었으면 낸다
  else if (c.outfit) settleClothes(c); // 옷가게 손님은 받은 옷이 있으면 낸다
  else if (served(c)) { pay(c); if (c.round >= c.rounds) completeGuest(c); }
  else if (owesBill(c)) payBill(c); // 어묵 손님은 먹은 꼬치만큼 낸다
  else if (c.basket) settle(c); // 편의점 손님은 담은 것을 계산한다
  else if (c.state === 'pc_use' || c.state === 'pc_request') pcPay(c); // PC방 손님은 쓰던 만큼이 아니라 이용료를 다 낸다
}
// 손님을 모두 내보낸다. 받은 손님은 계산하고 나간다.
function sendOff() {
  const w = G.world;
  w.customers.forEach(payUp);
  w.customers = [];
  w.pcHeld = null;
  w.mess = [];
  w.pour = w.party = w.choosing = w.runway = null;
  stopSong();
  w.shots = []; // 이 가게의 장면이 다른 가게에서 찍히지 않게 한다. 그 장면이 다시 나오면 찍는다
}

// 친구들을 지금 가게의 가까운 빈 칸에 세운다.
function settlePets() {
  for (const p of G.world.pets) {
    const pos = nearestFree(Math.round(p.x), Math.round(p.y));
    Object.assign(p, { x: pos.x, y: pos.y, path: [], state: 'idle', t: 1, target: null, fill: null, goUse: null, errand: null, carry: null, host: null, on: false, sat: false });
  }
}

// 가구가 바뀐 뒤 손님을 새 배치에 맞춘다. 앉아 있던 자리가 옮겨졌으면 앉은 채로 따라가고,
// 자리가 없어졌으면 다른 빈자리로 간다. 이미 받은 손님이거나 빈자리가 없으면 값을 내고 나간다(시무룩해하지 않는다).
const SEATED = ['wait', 'eat', 'ask', 'rest', 'nibble', 'pick', 'pc_use', 'pc_request', 'with'];
function repathCustomers() {
  const grid = blockGrid(), now = new Map(seats().map(s => [s.id, s]));
  const walk = (c, x, y) => walkFrom(c, x, y, grid);
  for (const c of G.world.customers) {
    c.claim = null;
    if (c.state === 'gone') continue;
    if (c.bath) { repathBath(c); continue; }
    if (c.outfit) { repathClothes(c); continue; }
    if (c.state === 'out') { leave(c); continue; }
    if (c.state === 'pc_wait') { pcRestand(c); continue; }
    if (c.state === 'queue' || c.state === 'pay') { c.qx = c.qy = null; continue; } // 줄은 lineUp이 다시 세운다
    if (c.state !== 'in' && c.state !== 'peek' && !SEATED.includes(c.state)) continue;
    const seat = now.get(c.seat.id);
    if (seat) {
      c.seat = seat;
      if (c.stop) { repathStop(c); continue; } // 카페의 진열장 앞에 있던 손님
      if (c.state === 'in') { if ((c.path = walk(c, seat.x, seat.y))) continue; }
      else {
        Object.assign(c, { x: seat.x, y: seat.y, path: [], up: seat.ty < seat.y });
        if (seat.tx !== seat.x) c.dir = seat.tx > seat.x ? 1 : -1;
        continue;
      }
    }
    moveOver(c, grid);
  }
  for (const c of G.world.customers) if (c.pal && !c.outfit && c.state !== 'out' && c.state !== 'gone' && !facing(c)) sendPair(c); // 이제 마주 볼 수 없는 카페의 둘
  if (SHOP_TYPES[G.state.type].pc) pcSeatSelf();
}
// 카페에서 마주 앉은 둘은 한쪽이라도 자리를 잃으면 값을 내고 같이 나간다.
function sendPair(c) {
  payUp(c);
  leave(c);
  leave(c.pal);
}
// 지금 서 있는 곳에서 (x, y)까지 걷는 길. 칸 사이를 걷던 중이면 마지막 칸까지 마저 걷는다. 길이 없으면 null.
function walkFrom(c, x, y, grid) {
  const path = findPath(Math.round(c.x), Math.max(0, Math.round(c.y)), (tx, ty) => tx === x && ty === y, grid);
  return path && (path.length ? path : [{ x, y }]);
}
// 자리를 잃은 손님: 아직 못 받았으면 다른 빈자리로 옮겨 앉고, 아니면 값을 내고 나간다.
function moveOver(c, grid) {
  if (c.pc && c.state === 'in') { Object.assign(c, { state: 'pc_wait', seat: null, plan: null, planT: 0, t: 0 }); pcRestand(c); return; }
  if (c.basket) { if (nextStop(c)) return; if (c.basket.length) { Object.assign(c, { state: 'queue', t: 0, qn: G.world.nextQ++, path: [] }); return; } }
  if (c.host || c.pal) { sendPair(c.host || c); return; }
  if (c.state === 'in' || c.state === 'wait' || c.stop) {
    const taken = new Set(G.world.customers.filter(o => o !== c && !o.tried && o.seat).map(o => o.seat.id));
    for (const seat of seats()) {
      const path = (G.state.type !== 'bunsik' || seat.kind === c.seat.kind) && !taken.has(seat.id) && walkFrom(c, seat.x, seat.y, grid);
      if (!path) continue;
      c.seat = seat;
      if (c.stop) repathStop(c); else Object.assign(c, { path, state: 'in' });
      return;
    }
  }
  payUp(c);
  leave(c);
}

export function exitEdit() {
  const dirty = G.edit.dirty;
  G.edit = null;
  if (dirty) { repathCustomers(); settlePets(); }
  save();
}

// others에 있는 다른 가게로 옮긴다. 옮겼으면 true. 구경 중이거나 꾸미는 중에는 옮기지 않는다.
// 먹던 손님은 떠나는 가게의 지갑으로 계산한다. 따라다니는 친구들은 같이 오고, 점장은 맡은 가게에 남는다.
export function switchShop(type) {
  const s = G.state;
  if (G.visit || G.edit || !has(SHOP_TYPES, type) || !s.others.some(o => o.type === type)) return false;
  endPlay();
  sendOff();
  rotate(s, type);
  customCache = null;
  for (const c of s.custom) emit('custom', c.id); // 가게마다 나만의 메뉴 번호가 겹쳐서 그림을 다시 만든다
  syncPets();
  settlePets();
  emit('resize');
  save();
  // 내가 없는 동안 이 가게의 점장이 판 것을 알린다
  const sold = away[type], pet = managerOf(type);
  delete away[type];
  if (sold?.n && pet) emit('manager', { pet, n: sold.n, coins: sold.coins });
  return true;
}

// 새 가게를 열 수 없으면 그 까닭, 열 수 있으면 null. 여는 값은 앞 가게(opens.after)의 지갑에서 낸다.
export function openError(type) {
  const cfg = SHOP_TYPES[type]?.opens;
  if (!cfg || shopOfType(type)) return '열 수 없는 가게예요';
  const from = shopOfType(cfg.after);
  if (!from || levelOf(from.xp) < cfg.lv) return `${shopNo(cfg.after)}호점 레벨 ${cfg.lv}에 열려요`;
  if (from.coins < cfg.price) return `${shopNo(cfg.after)}호점의 코인이 모자라요`;
  return null;
}

// 새 가게를 열고 그 가게로 들어간다. 열었으면 true. 새 가게는 100코인으로 처음부터 키운다.
export function openShop(type, shopName) {
  if (G.visit || G.edit) return false;
  const err = openError(type);
  if (err) return fail(err);
  shopName = shopName.trim().slice(0, SHOP_NAME_MAX);
  if (!shopName) return fail('가게 이름을 지어 주세요');
  const { after, price } = SHOP_TYPES[type].opens;
  shopOfType(after).coins -= price;
  const shop = freshShop(type, shopName);
  G.state.others.push(shop);
  ownWall(G.state, shop.wall);
  return switchShop(type);
}

// 그 자리에 놓을 수 없는 까닭. self: 옮기는 중인 가구(제 자리와 겹치는 것은 괜찮다)
// 벽의 자리에 이미 걸린 것이 있으면 막지 않는다. 새로 걸면 걸려 있던 것은 보관함으로 들어간다(swapWall).
function placeError(type, x, y, self = null) {
  const f = FURN[type];
  if (!f) return '모르는 가구예요';
  if (f.wall) {
    if (y === WALL_ROW && wallSlots().some(slot => slot.x === x && slot.kind === f.wall)) return null;
    return f.wall === 'window' ? '창문 자리를 눌러 주세요' : '벽의 빈 자리를 눌러 주세요';
  }
  const find = f.under ? rugAt : itemAt;
  for (let k = 0; k < widthOf(type); k++) {
    if (!inBounds(x + k, y)) return widthOf(type) > 1 && inBounds(x, y) ? '두 칸이 필요해요. 왼쪽 칸을 눌러 주세요' : '가게 밖에는 놓을 수 없어요';
    const there = find(x + k, y);
    if (there && there !== self) return '이미 가구가 있는 칸이에요';
    if (f.block && x + k === G.state.door && y === 0) return '문 앞은 비워 둬야 해요';
  }
  return null;
}
const canPut = (type, x, y, self) => !placeError(type, x, y, self);
export const canMove = (id, x, y) => { const it = itemById(id); return !!it && canPut(it.type, x, y, it); };

// ── 놓을 자리 찾기 ──
// 손가락이 가리킨 곳(칸 단위, 소수까지)에서 가장 가까운 놓을 수 있는 칸. 한 칸 반 안에 없으면 null.
const SNAP = 1.5;
export function nearSpot(type, fx, fy, self = null) {
  let best = null, bestD = SNAP;
  for (let y = Math.floor(fy - SNAP); y <= fy + SNAP; y++) {
    for (let x = Math.floor(fx - SNAP); x <= fx + SNAP; x++) {
      const d = Math.hypot(x - fx, y - fy);
      if (d < bestD && canPut(type, x, y, self)) { best = { x, y }; bestD = d; }
    }
  }
  return best;
}
// 새로 놓을 것을 처음 보여 줄 자리. 의자는 테이블의 빈 옆자리부터, 벽 장식은 비어 있는 자리부터, 나머지는 가게 가운데에서 가까운 칸. 없으면 null.
export function suggestSpot(type) {
  const s = G.state, f = FURN[type];
  if (f.wall) {
    const slots = wallSlots().filter(k => k.kind === f.wall), slot = slots.find(k => !s.items.some(i => i.y === WALL_ROW && i.x === k.x)) || slots[0];
    return slot ? { x: slot.x, y: WALL_ROW } : null;
  }
  const mid = { x: (s.cols - widthOf(type)) / 2, y: (s.rows - 1) / 2 }, spots = [];
  for (let y = 0; y < s.rows; y++) for (let x = 0; x < s.cols; x++) if (canPut(type, x, y)) spots.push({ x, y, d: Math.hypot(x - mid.x, y - mid.y) });
  // 의자는 테이블 옆이어야 손님 자리가 되고, 손님이 앞에 앉거나 서는 가구(PC석, 옷걸이, 진열대)는 아래 칸이 비어 있어야 한다.
  const opens = p => p.y + 1 < s.rows && !FURN[itemAt(p.x, p.y + 1)?.type]?.block && (widthOf(type) < 2 || !FURN[itemAt(p.x + 1, p.y + 1)?.type]?.block);
  const beside = dirs => spots.filter(p => dirs.some(([dx, dy]) => FURN[itemAt(p.x + dx, p.y + dy)?.type]?.table));
  const good = f.sits && !SHOP_TYPES[s.type].bath ? [beside([[-1, 0], [1, 0]]), beside([[0, -1], [0, 1]])] : f.pcSeat || f.rack || f.goods || f.station ? [spots.filter(opens)] : [];
  const list = (good.find(l => l.length) || spots).sort((a, b) => a.d - b.d), now = jammed();
  // 손님이 다닐 길을 막지 않는 자리를 먼저 권한다.
  return (f.block && list.find(({ x, y }) => { s.items.push({ id: 0, type, x, y }); const ok = jammed() <= now; s.items.pop(); return ok; })) || list[0] || null;
}
// 지금 배치에서 막혀 있는 자리와 목욕탕 가구의 수. 가게를 할 수 없는 배치면 크게 친다.
const jammed = () => blockedSeats() + G.state.items.filter(it => FURN[it.type].station && !openBeside(it)).length + (layoutIssue() ? 100 : 0);
// 화살표: 그쪽으로 놓을 수 있는 다음 칸(막힌 칸은 건너뛴다). 벽 장식은 옆의 같은 자리로 간다. 없으면 null.
function nextSpot(type, x, y, dx, dy, self) {
  for (let k = 1; k <= Math.max(cols(), G.state.rows); k++) if (canPut(type, x + dx * k, y + dy * k, self)) return { x: x + dx * k, y: y + dy * k };
  return null;
}
// 고른 가구나 놓기 전의 가구를 화살표로 옮긴다. 옮겼으면 true.
export function nudge(dx, dy) {
  const e = G.edit, ghost = e.pending?.kind === 'furn' ? e.pending : null, it = ghost ? null : itemById(e.sel), at = ghost || it;
  const to = at && nextSpot(at.type, at.x, at.y, dx, dy, it);
  if (!to) return false;
  if (ghost) Object.assign(ghost, to); else { e.pending = null; moveItem(it.id, to.x, to.y, true); }
  return true;
}

// ── 되돌리기 ──
// 꾸미기를 여는 동안 한 일을 거꾸로 하는 함수를 G.edit.undo에 쌓아 둔다. 마지막 것부터 하나씩 부른다.
const UNDO_MAX = 40;
function remember(undo) {
  const list = G.edit.undo;
  list.push(undo);
  if (list.length > UNDO_MAX) list.shift();
}
const giveInv = (type, n) => { const { inv } = G.state; inv[type] = (inv[type] || 0) + n; if (inv[type] <= 0) delete inv[type]; };
export function undoEdit() {
  const e = G.edit, undo = e?.undo.at(-1);
  if (!undo || undo() === false) return false;
  e.undo.pop();
  Object.assign(e, { sel: null, pending: null, dirty: true });
  repathCustomers();
  emit('place');
  return true;
}

const stoveLimitError = type => (type === 'stove' && stoves().length >= stoveLimit(level())
  ? `${josa(furnOf('stove').name, '은', '는')} 지금 ${stoveLimit(level())}개까지 놓을 수 있어요` : null);

// 벽 자리에 걸려 있던 것을 떼어 보관한다. 떼어 낸 것을 돌려준다(없으면 null).
function swapWall(x) {
  const s = G.state, old = s.items.find(i => i.y === WALL_ROW && i.x === x);
  if (!old) return null;
  s.items = s.items.filter(i => i !== old);
  giveInv(old.type, 1);
  return old;
}
const hangBack = old => { if (old) { giveInv(old.type, -1); G.state.items.push(old); } };

function place(type, x, y) {
  const s = G.state, f = FURN[type];
  const err = placeError(type, x, y) || stoveLimitError(type);
  if (err) return fail(err);
  const paid = s.inv[type] > 0 ? 0 : f.price;
  if (!paid) giveInv(type, -1);
  else if (s.coins >= paid) s.coins -= paid;
  else return fail('코인이 모자라요');
  const old = f.wall ? swapWall(x) : null;
  const it = { id: s.nextId++, type, x, y, ...(type === 'stove' ? { lv: 1, cook: null } : {}) };
  s.items.push(it);
  remember(() => {
    if (it.cook) return fail('만드는 중인 기구는 되돌릴 수 없어요');
    unload(it);
    s.items = s.items.filter(i => i !== it);
    if (paid) s.coins += paid; else giveInv(type, 1);
    hangBack(old);
  });
  G.edit.dirty = true;
  repathCustomers();
  emit('place');
  return true;
}

// step: 화살표로 옮긴 것. 같은 가구를 화살표로 이어서 옮긴 것은 한 번에 되돌린다.
export function moveItem(id, x, y, step = false) {
  const it = itemById(id);
  if (!it) return false;
  if (it.x === x && it.y === y) return false;
  const err = placeError(it.type, x, y, it);
  if (err) return fail(err);
  const from = { x: it.x, y: it.y }, old = FURN[it.type].wall ? swapWall(x) : null;
  it.x = x; it.y = y;
  if (!step || old || G.edit.undo.at(-1)?.step !== id) {
    const undo = () => { Object.assign(it, from); hangBack(old); };
    if (step) undo.step = id;
    remember(undo);
  }
  G.edit.dirty = true;
  repathCustomers();
  emit('place');
  return true;
}

export function storeItem(id) {
  const s = G.state, it = itemById(id);
  if (!it) return false;
  if (it.type === 'stove' || FURN[it.type].fixed) return fail(`${josa(furnOf(it.type).name, '은', '는')} 옮기기만 할 수 있어요`);
  unload(it);
  s.items = s.items.filter(i => i !== it);
  giveInv(it.type, 1);
  remember(() => { giveInv(it.type, -1); s.items.push(it); });
  G.edit.sel = null;
  G.edit.dirty = true;
  repathCustomers();
  return true;
}

// ───── 되팔기 ─────
// 코인으로 산 가구와 옷은 산 값의 절반(data.js의 sellPrice)에 판다. 받은 코인은 지금 가게의 지갑에 들어간다.
// 요리 기구와 도장으로 받은 것은 팔 수 없다. 가구는 꾸미기에서 올려 두고(pending) 판매 확정을 눌러야 팔린다.

// target: { id } 놓여 있는 가구, { type } 보관해 둔 가구 하나
const sellType = target => target.type ?? itemById(target.id).type;
export const furnSellPrice = type => (type === 'stove' ? 0 : sellPrice(FURN[type]));
export function askSell(target) {
  const type = sellType(target);
  if (!furnSellPrice(type)) return fail('이건 팔 수 없어요');
  if (target.type && !(G.state.inv[type] > 0)) return fail('보관해 둔 것이 없어요');
  G.edit.pending = { kind: 'sell', ...target };
  return true;
}

function sellFurn(target) {
  const s = G.state, e = G.edit, type = sellType(target), coins = furnSellPrice(type);
  const it = target.id != null ? itemById(target.id) : null;
  if (it) {
    unload(it);
    s.items = s.items.filter(i => i !== it);
    e.sel = null;
    e.dirty = true;
  } else {
    giveInv(type, -1);
    if (!s.inv[type] && e.place === type) e.place = null; // 다 팔았으면 놓기도 그만둔다
  }
  s.coins += coins;
  remember(() => {
    if (s.coins < coins) return fail('코인이 모자라서 되돌릴 수 없어요');
    s.coins -= coins;
    if (it) s.items.push(it); else giveInv(type, 1);
  });
  if (it) repathCustomers();
  emit('sell', { name: furnOf(type).name, coins });
  return true;
}

// 옷장에 있는 옷을 판다. 입고 있던 친구는 모두 벗는다.
export function sellWear(itemId) {
  const s = G.state, item = wearOf(itemId), coins = sellPrice(item);
  if (!s.closet.includes(itemId) || !coins) return fail('이 옷은 팔 수 없어요');
  s.closet = s.closet.filter(id => id !== itemId);
  for (const pet of s.pets) if (pet.wear[item.slot] === itemId) delete pet.wear[item.slot];
  s.coins += coins;
  emit('wear');
  emit('sell', { name: item.name, coins });
  return true;
}

export const upgradeCost = st => STOVE_UPGRADE_COST[st.lv - 1] ?? null;
const upgradeError = st => (upgradeCost(st) == null ? '더 강화할 수 없어요' : G.state.coins < upgradeCost(st) ? '코인이 모자라요' : null);
function upgradeStove(id) {
  const st = itemById(id), err = upgradeError(st);
  if (err) return fail(err);
  const paid = upgradeCost(st);
  G.state.coins -= paid;
  st.lv++;
  remember(() => { st.lv--; G.state.coins += paid; });
  emit('place');
  return true;
}

// 칸 번호들을 한 번에 칠한다. 값은 칸마다 낸다.
function paintFloor(tiles, id) {
  const s = G.state, paid = FLOORS[id].price * tiles.length;
  if (s.coins < paid) return fail('코인이 모자라요');
  const before = tiles.map(i => s.floor[i]);
  s.coins -= paid;
  for (const i of tiles) s.floor[i] = id;
  remember(() => { tiles.forEach((i, k) => { s.floor[i] = before[k]; }); s.coins += paid; });
  return true;
}

function setWall(id) {
  const s = G.state, w = WALLS[id], before = s.wall, bought = !s.walls.includes(id);
  if (before === id) return true;
  if (bought) {
    if (s.coins < w.price) return fail('코인이 모자라요');
    s.coins -= w.price;
    s.walls.push(id);
    emit('place');
  }
  s.wall = id;
  remember(() => {
    s.wall = before;
    if (bought) { s.walls = s.walls.filter(x => x !== id); s.coins += w.price; }
  });
  return true;
}

// 벽 액자의 사진. 작게 줄인 PNG를 글(data URL)로 저장한다. null이면 기본 그림.
// 백업 코드로도 들어오는 값이라, 화면에 그대로 넣어도 되는 글자만 받는다.
export const validPhoto = v => typeof v === 'string' && v.length <= PHOTO_MAX_CHARS && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v);
export function setPhoto(photo) {
  if (photo !== null && !validPhoto(photo)) return fail('이 사진은 쓸 수 없어요');
  G.state.photo = photo;
  save();
  return true;
}

// 넓히기. 위·아래는 줄 수(EXPANSIONS), 왼쪽·오른쪽은 칸 수(WIDENINGS)가 늘어난다.
// 위나 왼쪽으로 넓히면 새 칸이 앞에 끼어들므로, 있던 가구와 문을 한 칸씩 밀어 제자리를 지킨다.
const tall = dir => dir === 'up' || dir === 'down';
export const expandCfg = dir => (tall(dir) ? EXPANSIONS[G.state.rows] : WIDENINGS[G.state.cols]) || null;
function expandError(dir) {
  const cfg = expandCfg(dir);
  if (!cfg) return tall(dir) ? '위아래로는 더 넓힐 수 없어요' : '옆으로는 더 넓힐 수 없어요';
  if (level() < cfg.lv) return `레벨 ${cfg.lv}부터 넓힐 수 있어요`;
  return G.state.coins < cfg.price ? '코인이 모자라요' : null;
}
function expand(dir) {
  const s = G.state, err = expandError(dir);
  if (err) return fail(err);
  s.coins -= expandCfg(dir).price;
  const C = s.cols, dx = dir === 'left' ? 1 : 0, dy = dir === 'up' ? 1 : 0;
  // 새 칸에는 바로 옆 칸의 바닥을 이어서 깐다.
  if (tall(dir)) {
    const row = dy ? s.floor.slice(0, C) : s.floor.slice(-C);
    s.floor = dy ? [...row, ...s.floor] : [...s.floor, ...row];
    s.rows++;
  } else {
    const floor = [];
    for (let y = 0; y < s.rows; y++) {
      const row = s.floor.slice(y * C, (y + 1) * C);
      floor.push(...(dx ? [row[0], ...row] : [...row, row[C - 1]]));
    }
    s.floor = floor;
    s.cols++;
    s.door += dx;
  }
  for (const it of s.items) { it.x += dx; if (it.y !== WALL_ROW) it.y += dy; }
  G.edit.undo = []; // 칸 자리가 바뀌어서 앞의 일은 되돌리지 않는다
  for (const c of G.world.customers) {
    c.x += dx; c.y += dy; c.path = [];
    if (c.seat) {
      c.seat.x += dx; c.seat.y += dy; c.seat.tx += dx; c.seat.ty += dy;
    }
    if (c.pet) Object.assign(c.pet, { x: c.pet.x + dx, y: c.pet.y + dy, path: [] });
  }
  for (const p of G.world.pets) Object.assign(p, { x: Math.round(p.x) + dx, y: Math.round(p.y) + dy, path: [], state: 'idle', target: null, host: null, on: false, sat: false });
  G.edit.dirty = true; // 손님이 있는 동안에도 자리와 길을 다시 잡는다
  repathCustomers();
  emit('place');
  emit('resize');
  return true;
}

// ───── 테마 완성 ─────

// 그 가게에 놓인 그 테마의 가구가 몇 가지인지, 완성한 테마들(data.js의 THEME_NEED)
export const themeCount = (theme, s = G.state) => new Set(s.items.filter(i => FURN[i.type].theme === theme).map(i => i.type)).size;
export const doneThemes = (s = G.state) => Object.keys(THEMES).filter(theme => themeCount(theme, s) >= THEME_NEED);
// 처음 완성한 테마의 도장을 준다. 되돌리기로 도장만 챙기지 못하게 꾸미기를 닫은 뒤에 본다(tick).
function claimThemes() {
  const s = G.state;
  for (const theme of doneThemes()) {
    if (s.themes.includes(theme)) continue;
    s.themes.push(theme);
    s.stamps += THEME_STAMPS;
    emit('theme', theme);
  }
}

// ───── 구매 확정 ─────

// 꾸미기에서 돈이 드는 일은 바로 하지 않고 G.edit.pending에 올려 둔다. 화면이 그 모습을 미리 보여 주고,
// 플레이어가 구매 확정을 눌러야 confirmPending()이 실제로 산다. 돈이 안 드는 일(보관한 가구, 무료 바닥, 가진 벽지)은 바로 한다.
// pending: {kind:'furn', type, x, y} | {kind:'floor', id, tiles:[칸 번호]} | {kind:'wall', id} | {kind:'expand'} | {kind:'upgrade', id}

// 가구를 놓아 볼 자리에 올려 둔다. 보관해 둔 것이 있으면 그것을 꺼내고(값 0), 없으면 산다.
export function askPlace(type, x, y) {
  const s = G.state, f = FURN[type];
  const err = placeError(type, x, y) || stoveLimitError(type) || (s.inv[type] > 0 ? null
    : f.fixed ? '이건 살 수 없어요'
      : f.stamps ? '도장 가게에서 받을 수 있어요'
        : !onSale(f) ? '지금은 팔지 않는 계절 한정 가구예요'
          : s.coins < f.price ? '코인이 모자라요' : null);
  if (err) return fail(err);
  G.edit.pending = { kind: 'furn', type, x, y };
  return true;
}

// 칠할 칸을 하나씩 모은다. 모은 칸 값이 가진 코인을 넘으면 더 모으지 않는다.
export function askPaint(x, y, id) {
  const s = G.state, e = G.edit, f = FLOORS[id], i = y * cols() + x;
  if (!inBounds(x, y) || s.floor[i] === id) return false;
  if (!f.price) return paintFloor([i], id);
  const p = e.pending?.kind === 'floor' && e.pending.id === id ? e.pending : { kind: 'floor', id, tiles: [] };
  if (p.tiles.includes(i)) return false;
  if ((p.tiles.length + 1) * f.price > s.coins) return fail('코인이 모자라요');
  p.tiles.push(i);
  e.pending = p;
  return true;
}

// 가게 바닥을 모두 그 바닥으로 바꾼다(이미 그 바닥인 칸은 빼고).
export function askPaintAll(id) {
  const s = G.state, tiles = s.floor.flatMap((f, i) => (f === id ? [] : i)), { price } = FLOORS[id];
  if (!tiles.length) return fail('이미 모두 이 바닥이에요');
  if (!price) return paintFloor(tiles, id);
  if (tiles.length * price > s.coins) return fail('코인이 모자라요');
  G.edit.pending = { kind: 'floor', id, tiles };
  return true;
}

export function askWall(id) {
  const s = G.state;
  G.edit.pending = null;
  if (s.walls.includes(id)) return setWall(id);
  if (s.coins < WALLS[id].price) return fail('코인이 모자라요');
  G.edit.pending = { kind: 'wall', id };
  return true;
}

export function askExpand(dir) {
  const err = expandError(dir);
  if (err) return fail(err);
  G.edit.pending = { kind: 'expand', dir };
  return true;
}

export function askUpgrade(id) {
  const err = upgradeError(itemById(id));
  if (err) return fail(err);
  G.edit.pending = { kind: 'upgrade', id };
  return true;
}

// 올려 둔 것의 이름과 값(cost 낼 코인, gain 받을 코인). 없으면 null.
export function pendingInfo() {
  const p = G.edit?.pending;
  if (!p) return null;
  switch (p.kind) {
    case 'furn': return { name: furnOf(p.type).name, cost: G.state.inv[p.type] > 0 ? 0 : furnOf(p.type).price };
    case 'floor': return { name: `${FLOORS[p.id].name} ${p.tiles.length}칸`, cost: FLOORS[p.id].price * p.tiles.length };
    case 'wall': return { name: WALLS[p.id].name, cost: WALLS[p.id].price };
    case 'expand': return { name: `${EXPAND_DIRS[p.dir]} 한 줄 넓히기`, cost: expandCfg(p.dir).price };
    case 'sell': {
      const type = sellType(p), again = onSale(FURN[type]) ? '' : ' (지금은 다시 살 수 없어요)';
      return { name: `${furnOf(type).name} 팔기${again}`, gain: furnSellPrice(type) };
    }
    default: return { name: `${furnOf('stove').name} ${itemById(p.id).lv + 1}단계로 강화`, cost: upgradeCost(itemById(p.id)) };
  }
}

export function confirmPending() {
  const p = G.edit.pending;
  G.edit.pending = null;
  switch (p.kind) {
    case 'furn': return place(p.type, p.x, p.y);
    case 'floor':
      if (!paintFloor(p.tiles, p.id)) return false;
      emit('place');
      return true;
    case 'wall': return setWall(p.id);
    case 'expand': return expand(p.dir);
    case 'sell': return sellFurn(p);
    default: return upgradeStove(p.id);
  }
}

// ───── 점장 ─────
// 친구를 한 가게의 점장으로 두면(pet.post = 가게 종류) 그 친구는 그 가게에만 있다.
// 내가 다른 가게에 있는 동안, 게임이 켜져 있으면 점장이 그 가게에 진열된 것을 천천히 판다. 판 돈은 그 가게 지갑에 쌓인다.
// 경험치와 오늘의 주문은 직접 장사할 때만 오른다. 요리를 꺼내거나 새로 올리지는 않는다.
const away = {}; // 가게 종류 → { t: 다음에 팔 때까지 남은 시간(초), n: 내가 없는 동안 판 수, coins: 번 코인 }. 저장하지 않는다.
export const managerOf = type => G.state.pets.find(p => p.post === type) || null;
// 내가 없는 동안 그 가게의 점장이 판 것 { n, coins }. 판 것이 없으면 null.
export const awaySales = type => (away[type]?.n ? away[type] : null);
// 목욕탕의 물건은 값이 비싸서 절반의 빠르기로 판다.
const managerPace = (shop, pet) => paceOf(shop) * (SHOP_TYPES[shop.type].bath ? 2 : 1) / MANAGER_RATE[bondOf(pet.love)];
// 진열된 물건의 값. 나만의 메뉴는 그 가게의 것에서 찾는다.
const priceIn = (shop, id) => (RECIPE[id] || tierIn(shop.type, shop.custom.find(c => c.id === id)?.tier))?.price;

function runManagers(dt) {
  for (const shop of G.state.others) {
    const pet = has(SHOP_TYPES, shop.type) && managerOf(shop.type);
    if (!pet) continue;
    const a = (away[shop.type] ||= { t: managerPace(shop, pet), n: 0, coins: 0 });
    if ((a.t -= dt) > 0) continue;
    a.t = managerPace(shop, pet);
    if (SHOP_TYPES[shop.type].pc) {
      const seat = seatsOf(shop)[0];
      if (!seat) continue;
      // 만들어 둔 음식을 먼저 팔고, 없으면 간식이나 음료를 가져다준다.
      const dishes = Object.keys(shop.stock).filter(id => shop.stock[id] > 0 && priceIn(shop, id) > 0), dish = dishes[rand(dishes.length)];
      const requestKind = !dish && ['snack', 'drink'].find(kind => shop.pcStock?.[kind] > 0 && shop.items.some(it => FURN[it.type]?.pcService === kind));
      if (dish) shop.stock[dish]--;
      if (requestKind) shop.pcStock[requestKind]--;
      const base = PC_BASE_PRICE + PC_SEATS[seat.kind].price, served = dish || requestKind;
      const price = base + (served ? PC_REQUEST_BONUS + Math.max(1, Math.round(base * 0.25)) : 0) + (dish ? priceIn(shop, dish) : 0);
      shop.coins += price;
      shop.stats.sold++;
      shop.stats.earned += price;
      if (served) {
        shop.stats.requests++;
        shop.stats.happy++;
      }
      a.n++;
      a.coins += price;
      continue;
    }
    // 창고(stock)에 있는 것을 판다. 편의점은 창고가 비었으면 진열대에 놓인 것(hold)을 판다.
    const sellable = pile => Object.keys(pile).filter(id => pile[id] > 0 && priceIn(shop, id) > 0);
    let pile = shop.stock, have = sellable(pile);
    const shelf = have.length ? null : shop.items.find(i => i.hold && sellable(i.hold).length);
    if (shelf) { pile = shelf.hold; have = sellable(pile); }
    if (!have.length || !seatsOf(shop).length) continue; // 팔 것이 없거나 손님 자리가 없으면 못 판다
    const id = have[rand(have.length)], price = priceIn(shop, id);
    pile[id]--;
    if (shelf) {
      if (!pile[id]) delete pile[id];
      if (!Object.keys(pile).length) delete shelf.hold;
    }
    shop.coins += price;
    shop.stats.sold++;
    a.n++;
    a.coins += price;
  }
}

// 친구를 가게의 점장으로 두거나(type), 다시 데리고 다닌다(type이 null). 바꿨으면 true.
// 가게마다 점장은 한 마리이고, 데리고 다니는 친구가 적어도 한 마리는 남아야 한다.
export function setPost(petId, type) {
  const s = G.state, pet = petById(petId);
  if (G.visit || G.edit || !pet) return false;
  if (type) {
    if (!shopOfType(type)) return fail('아직 없는 가게예요');
    if (s.pets.some(p => p !== pet && p.post === type)) return fail('그 가게에는 이미 점장이 있어요');
    if (!s.pets.some(p => p !== pet && !p.post)) return fail('데리고 다닐 친구가 한 마리는 있어야 해요');
    pet.post = type;
  } else {
    delete pet.post;
  }
  for (const c of G.world.customers) if (c.claim === petId) c.claim = null;
  syncPets();
  return true;
}

// ───── 시간 ─────

// 장사는 게임 화면이 켜져 있는 동안에만 한다. 화면을 끄면 이 함수가 불리지 않아서 손님도 판매도 멈춘다.
// (요리는 끝나는 시각을 적어 두므로 꺼 둔 동안에도 익는다)
export function tick(dt) {
  const w = G.world;
  w.time += dt;
  for (const f of w.floats) f.t += dt;
  for (const f of w.shots) f.t += dt;
  w.floats = w.floats.filter(f => f.t < 1.2);
  if (G.state.started && !G.visit) runManagers(dt);
  if (!G.state.started) return;
  w.spawnT -= dt;
  if (w.spawnT <= 0) {
    w.spawnT = spawnInterval() * (0.7 + Math.random() * 0.6);
    trySpawn();
  }
  updateCustomers(dt);
  if (SHOP_TYPES[G.state.type].pc) tickPc(dt);
  if (SHOP_TYPES[G.state.type].bath) tickBath(dt); else if (G.state.type === 'cafe') tickCafe(dt); else if (G.state.type === 'clothes') tickClothes(dt); else if (GUESTS[G.state.type]) tickCare(dt);
  w.meetCd -= dt;
  w.showCd -= dt;
  for (const p of w.pets) updatePet(p, dt);
  if (!G.edit && !G.visit && (w.themeT -= dt) <= 0) { w.themeT = 1; claimThemes(); }
}
