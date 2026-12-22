// 게임 상태와 규칙. 화면(DOM, canvas)은 모른다. 바뀐 일은 on()으로 알린다.
import {
  RECIPE, CUSTOM_TIERS, MAX_CUSTOM, CUSTOM_NAME_MAX, FURN, FLOORS, WALLS,
  PETS, PET_SLOTS, PET_NAME_MAX, WEAR, START_ROWS, START_COLS, START_DOOR, EXPANSIONS, WIDENINGS, EXPAND_DIRS,
  STOVE_SPEED, STOVE_UPGRADE_COST, PHOTO_MAX_CHARS, TREATS, TREATS_PER_DAY, SHOP_TYPES, FIRST_SHOP, SHOP_RECIPES, SHOP_NAME_MAX,
  MANAGER_RATE, SHOW_EVERY, STAY_REST, REGULAR_EVERY, DISPLAY_PULL, DISPLAY_BONUS, FIT_TIME, POSE_TIME,
  SHELF_CAP, PICK_TIME, EMPTY_WAIT, QUEUE_MAX, PC_USE_TIME, PC_REQUEST_DELAY, PC_REQUEST_TIME, PC_REQUEST_BONUS, PC_BASE_PRICE, PC_REQUESTS, PC_PURPOSES, PC_PURPOSE_TIME, PC_SEAT_XP, PC_REQUEST_XP, pcSeatPrice, pcSeatMatch, PC_REQUEST_STATIONS, PC_STOCK_MAX, PC_ORDER_N, PC_ORDER_COST,
  GUEST_BOOK_MAX, GUEST_NAMES, GUEST_MILESTONES,
  levelOf, stoveLimit, onSale, bondOf, dayKey, shopOf, furnIn, stayRounds, regularGift, sellPrice, basketStops, bundleBonus, keepOf, widthOf,
} from './data.js';
import { CUSTOMER_LOOKS, validIcon, mainColor } from './sprites.js';
import { mirror } from './device.js';
import { bump } from './daily.js';
import { playing, updatePlay, endPlay, showOff, goUse, startUse, petSpot } from './play.js';
import { through } from './bytes.js';

// 가게 크기는 저장에 있다: state.rows(세로 줄 수), state.cols(가로 칸 수). 칸 번호는 y * cols + x.
// 문은 윗벽의 state.door 칸 위에 있고, 그 아래 칸 (door, 0)은 손님이 드나드는 길이다.
const cols = () => G.state.cols;
const SAVE_KEY = 'schnauzer-cafe-v1';
const PATIENCE = 40; // 손님이 기다려 주는 시간(초)
const EAT_TIME = 5;
const WALK_SPEED = 2.2; // 칸/초
export const PET_SPEED = 2.8;
const PET_BOOST_TIME = 20;
// 동물 친구가 가만히 있을 때 가끔 하는 짓 [이름, 가장 짧게, 가장 길게(초)]. 그림은 render.js의 PET_POSES.
const PET_ACTS = [['sit', 3, 6], ['stretch', 1.8, 1.8], ['scratch', 1.6, 2.4]];
const MEET_EVERY = 25; // 친구끼리 곁에 가서 마주 보는 일 사이의 간격(초)
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// state: 저장되는 것. world: 화면에 돌아다니는 것(저장 안 함). edit: 꾸미기 중일 때만 있음.
// visit: 친구 가게를 구경하는 중일 때만 있음. 그동안 state는 친구 가게(임시)이고 내 가게는 home에 있다.
export const G = { state: null, world: null, edit: null, visit: null, home: null };

const listeners = {};
export const on = (evt, fn) => { (listeners[evt] ||= []).push(fn); };
export const emit = (evt, data) => { for (const fn of listeners[evt] || []) fn(data); };
const fail = msg => { emit('toast', msg); return false; };
const rand = n => Math.floor(Math.random() * n);

// 새 가게 하나의 값(아래 SHOP_FIELDS): 만드는 기구 하나, 화분, 손님 자리(테이블 두 벌이나 옷걸이 둘), 100코인.
// 진열하는 가게(옷가게)에는 마네킹도 하나 놓는다.
function freshShop(type, shopName) {
  let id = 1;
  const it = (kind, x, y, extra) => ({ id: id++, type: kind, x, y, ...extra });
  return {
    type, shopName,
    coins: 100, xp: 0, rows: START_ROWS, cols: START_COLS, door: START_DOOR,
    items: [
      ...(SHOP_TYPES[type].pc
        ? [it('pcdesk', 1, 0), it('plant', 0, 0), it('pcseat', 2, 2), it('pcseat', 5, 2), it('pcseat', 3, 4), it('pcshelf', 7, 1)]
        : [
          it('stove', 1, 0, { lv: 1, cook: null }), it('plant', 0, 0),
          ...(SHOP_TYPES[type].self
            ? [it('counter', 4, 0), it('gshelf', 1, 2), it('fridge', 7, 2)]
            : SHOP_TYPES[type].stand
              ? [it('rack', 2, 2), it('rack', 5, 4)]
              : [it('table', 2, 2), it('stool', 1, 2), it('stool', 3, 2), it('table', 5, 4), it('stool', 4, 4), it('stool', 6, 4)])
        ]),
      ...(SHOP_TYPES[type].display ? [it('mannequin', 7, 1)] : []),
    ],
    nextId: id,
    floor: Array(START_ROWS * START_COLS).fill('wood'),
    wall: 'cream', stock: {}, ...(SHOP_TYPES[type].pc ? { pcStock: { snack: 3, drink: 0 } } : {}),
    custom: [], nextCustom: 1,
    guestBook: [],
    photo: null,
    share: false, // 가게 모습을 서버에 올려 최신 모습을 보여 줄지. 가게 번호(sid)와 열쇠(skey)는 visit.js가 처음 쓸 때 채운다
    stats: { sold: 0, cooked: 0, earned: 0, requests: 0, happy: 0 },
    tut: SHOP_TYPES[type].pc ? 20 : SHOP_TYPES[type].self ? 10 : 4, // 가게마다 첫 안내 흐름이 다르다.
  };
}

function freshState() {
  return {
    v: 1, started: false, ...freshShop(FIRST_SHOP, ''), tut: 0,
    walls: ['cream'], inv: {},
    pets: [], nextPet: 1, closet: [],
    notes: [],
    sound: true, music: true, dim: true,
    song: 'auto', // 배경 노래(data.js의 SONG_CHOICES)
    stamps: 0, daily: null, weekly: null, // 도장 수와 오늘·이번 주의 주문(daily.js)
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
    name: typeof g.name === 'string' && g.name ? g.name : GUEST_NAMES[(id - 1) % GUEST_NAMES.length],
    look: Number.isInteger(g.look) && g.look >= 0 && g.look < CUSTOMER_LOOKS ? g.look : 0,
    visits,
    care,
    lastDay: typeof g.lastDay === 'string' ? g.lastDay : '',
    favorite: g.favorite && typeof g.favorite === 'object' ? { ...g.favorite } : null,
    rewards: Number.isInteger(g.rewards) && g.rewards >= 0 ? g.rewards : 0,
  };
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
  s.guestBook = Array.isArray(s.guestBook)
    ? s.guestBook.map((g, i) => normalizeGuest(g, i + 1)).filter(Boolean).slice(0, GUEST_BOOK_MAX)
    : [];
  s.music ??= true;
  s.dim ??= true;
  s.photo ??= null;
  s.cols ??= START_COLS;
  s.door ??= START_DOOR;
  s.share ??= false;
  s.stamps ??= 0;
  s.daily ??= null;
  s.weekly ??= null;
  s.song ??= 'auto';
  s.type ??= FIRST_SHOP;
  s.others = Array.isArray(s.others) ? s.others.filter(o => o && typeof o === 'object') : [];
  for (const shop of [s, ...s.others]) {
    if (!SHOP_TYPES[shop.type]) continue;
    shop.stats ??= {};
    shop.stats.sold = Number.isInteger(shop.stats.sold) && shop.stats.sold >= 0 ? shop.stats.sold : 0;
    shop.stats.cooked = Number.isInteger(shop.stats.cooked) && shop.stats.cooked >= 0 ? shop.stats.cooked : 0;
    shop.stats.earned = Number.isInteger(shop.stats.earned) && shop.stats.earned >= 0 ? shop.stats.earned : 0;
    shop.stats.requests = Number.isInteger(shop.stats.requests) && shop.stats.requests >= 0 ? shop.stats.requests : 0;
    shop.stats.happy = Number.isInteger(shop.stats.happy) && shop.stats.happy >= 0 ? shop.stats.happy : 0;
    shop.guestBook = Array.isArray(shop.guestBook)
      ? shop.guestBook.map((g, i) => normalizeGuest(g, i + 1)).filter(Boolean).slice(0, GUEST_BOOK_MAX)
      : [];
    if (!SHOP_TYPES[shop.type]?.pc) continue;
    shop.pcStock ??= {};
    for (const kind of ['snack', 'drink']) shop.pcStock[kind] = Number.isInteger(shop.pcStock[kind]) && shop.pcStock[kind] >= 0 ? Math.min(shop.pcStock[kind], PC_STOCK_MAX) : 0;
  }
  // 점장으로 가 있던 가게가 저장에 없으면 데려온다
  for (const p of s.pets) if (p.post !== undefined && p.post !== s.type && !s.others.some(o => o.type === p.post)) delete p.post;
  delete s.lastSeen; // 자리를 비운 동안 팔던 때 쓰던 값
  return s;
}

function freshWorld() {
  G.world = { customers: [], nextCid: 1, nextQ: 1, spawnT: 2, time: 0, floats: [], pets: [], meetCd: MEET_EVERY / 2, showCd: SHOW_EVERY / 2, play: null, pcPending: null };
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
    };
  });
}

// ───── 가게 여러 개 ─────
// G.state의 맨 위에는 지금 연 가게의 값이 있고, 다른 가게는 state.others에 { type, shopName, coins, … } 모양으로 있다.
// 아래가 가게마다 따로 있는 값이다. 나머지(친구, 옷장, 도장, 보관함, 설정)는 모든 가게가 같이 쓴다.
const SHOP_FIELDS = [
  'type', 'shopName', 'coins', 'xp', 'rows', 'cols', 'door', 'items', 'nextId', 'floor', 'wall', 'stock',
    'custom', 'nextCustom', 'guestBook', 'photo', 'stats', 'tut', 'share', 'sid', 'skey', 'regulars', 'pcStock',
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
      && (i.show === undefined || (FURN[i.type].show === true && recipe(i.show)))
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
    && Array.isArray(s.closet) && s.closet.every(id => has(WEAR, id))
    && int(s.stamps) && s.stamps >= 0 && (s.daily === null || obj(s.daily)) && (s.weekly === null || obj(s.weekly))
    && Array.isArray(s.pets) && s.pets.length >= 1 && s.pets.length <= PET_SLOTS.length && s.pets.every(p => obj(p)
      && int(p.id) && has(PETS, p.species) && typeof p.name === 'string' && int(p.love) && obj(p.wear)
      && (p.post === undefined || typeof p.post === 'string') && (p.tricks === undefined || (obj(p.tricks) && Object.values(p.tricks).every(n => int(n) && n >= 0)))
      && Object.entries(p.wear).every(([slot, id]) => has(WEAR, id) && WEAR[id].slot === slot));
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
const spawnInterval = () => paceOf(G.state) * rounds();

// 메뉴: 기본 메뉴와 나만의 메뉴를 같은 모양으로 다룬다.
let customCache = null; // 나만의 메뉴 id → 메뉴. 고칠 때마다 비운다.
function customRecipes() {
  // 진열하는 가게(옷가게)에서 직접 그린 것은 입을 수 있는 옷이다. 그림에 가장 많이 쓴 색이 윗옷 색이 된다.
  const wearable = SHOP_TYPES[G.state.type].display;
  customCache ||= new Map(G.state.custom.map(c => {
    const color = wearable && mainColor(c.px);
    return [c.id, { ...CUSTOM_TIERS[c.tier], id: c.id, name: c.name, icon: `custom_${c.id}`, custom: true, ...(wearable && { worn: { top: [color, color] } }) }];
  }));
  return customCache;
}
export const recipeOf = id => RECIPE[id] || customRecipes().get(id);
export const allRecipes = () => [...SHOP_RECIPES[G.state.type], ...customRecipes().values()];
const inStock = () => allRecipes().filter(r => G.state.stock[r.id] > 0);

// 진열: 진열하는 가게(옷가게)에서 마네킹(show인 가구)에 걸어 둔 것(item.show)은 손님이 더 자주 찾고 값을 더 받는다.
export const displayed = id => !!SHOP_TYPES[G.state.type].display && G.state.items.some(i => i.show === id);
export const priceOf = r => (displayed(r.id) ? Math.round(r.price * DISPLAY_BONUS) : r.price);
// 마네킹에 하나를 걸거나(recipeId) 내린다(null). 바꿨으면 true.
export function setShow(itemId, recipeId) {
  const it = itemById(itemId);
  if (G.visit || !it || !FURN[it.type].show || !SHOP_TYPES[G.state.type].display) return false;
  if (recipeId == null) delete it.show;
  else {
    const r = recipeOf(recipeId);
    if (!r || (!r.custom && shopOf(r) !== G.state.type) || r.lv > level()) return fail('아직 걸 수 없어요');
    it.show = recipeId;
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
  if (issue) return `${issue}. 꾸미기에서 동선을 확인해 주세요`;
  switch (s.tut) {
    case 0: return '화구를 눌러 첫 메뉴를 만들어 보세요';
    case 1: return '요리가 끝나면 화구를 눌러 꺼내요';
    case 2: return `손님을 누르면 바로 서빙! 기다리면 ${josa(s.pets[0].name, '이', '가')} 가져다줘요`;
    case 3: return '번 돈으로 꾸미기에서 가게를 꾸며 보세요';
    case 10: return '발주대를 눌러 팔 물건을 주문해 보세요';
    case 11: return '물건이 도착하면 발주대를 눌러 창고에 넣어요';
    case 12: return '진열대와 냉장고를 누르면 창고의 물건을 채워요';
    case 13: return `계산대 앞에 온 손님을 누르면 계산! 기다리면 ${josa(s.pets[0].name, '이', '가')} 해 줘요`;
    case 20: return G.world.pcPending != null ? '노란 테두리의 빈 PC석을 눌러 주세요' : '기다리는 손님을 누른 뒤 빈 PC석을 눌러 자리를 정해 주세요';
    case 21: return '손님 머리 위에 요청이 뜨면 노란 테두리의 가구를 눌러 해결해 주세요';
    case 22: return '손님이 나가면 이용료를 받아요. PC석을 더 놓아 보세요';
    default: return '';
  }
}

// 지금 가게가 lv 레벨이 되면 새로 열리는 것들
export function unlocksAt(lv) {
  const type = G.state.type, here = x => shopOf(x) === type, maker = furnOf('stove'), out = [];
  const words = SHOP_TYPES[type].custom;
  for (const r of SHOP_RECIPES[type]) if (r.lv === lv) out.push({ icon: r.icon, text: `새 ${words.item}: ${r.name}` });
  for (const f of Object.values(FURN)) if (here(f) && f.lv === lv && lv > 1 && !f.season) out.push({ icon: f.sprite, text: `새 가구: ${f.name}` });
  for (const f of Object.values(FLOORS)) if (here(f) && f.lv === lv && lv > 1) out.push({ text: `새 바닥: ${f.name}` });
  for (const w of Object.values(WALLS)) if (here(w) && w.lv === lv && lv > 1) out.push({ text: `새 벽지: ${w.name}` });
  // 만드는 일이 없는 가게(PC방)에는 나만의 메뉴와 만드는 기구가 없다.
  if (SHOP_TYPES[type].maker) {
    for (const [id, t] of Object.entries(CUSTOM_TIERS)) if (t.lv === lv && lv > 1) out.push({ text: `나만의 ${words.item}: ${words.tiers[id]} 등급` });
    if (stoveLimit(lv) > stoveLimit(lv - 1)) out.push({ icon: maker.sprite, text: `${josa(maker.name, '을', '를')} ${stoveLimit(lv)}개까지 놓을 수 있어요` });
  }
  // 새 친구는 가장 높은 가게 레벨로 열린다. 다른 가게가 이미 넘은 레벨이면 새 소식이 아니다.
  const otherBest = Math.max(0, ...myShops().filter(shop => shop !== G.state).map(shop => levelOf(shop.xp)));
  if (lv > otherBest && PET_SLOTS.some((slot, i) => i > 0 && slot.lv === lv)) out.push({ text: '새 동물 친구를 데려올 수 있어요' });
  if (EXPANSIONS[G.state.rows]?.lv === lv) out.push({ text: '가게를 위아래로 한 줄 넓힐 수 있어요' });
  if (WIDENINGS[G.state.cols]?.lv === lv) out.push({ text: '가게를 옆으로 한 줄 넓힐 수 있어요' });
  for (const [next, shop] of Object.entries(SHOP_TYPES)) {
    if (shop.opens?.after === type && shop.opens.lv === lv && !shopOfType(next)) {
      out.push({ icon: shop.icon, text: `${shopNo(next)}호점 ${josa(shop.name, '을', '를')} 열 수 있어요. 문을 눌러 골목으로 나가 보세요` });
    }
  }
  return out;
}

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

export function nearestFree(x, y) {
  const grid = blockGrid(), C = cols();
  let best = null, bestD = Infinity;
  for (let ty = 0; ty < G.state.rows; ty++) {
    for (let tx = 0; tx < C; tx++) {
      const d = Math.abs(tx - x) + Math.abs(ty - y);
      if (!grid[ty * C + tx] && d < bestD) { best = { x: tx, y: ty }; bestD = d; }
    }
  }
  return best || { x, y };
}

// 손님 자리. 음식을 파는 가게는 테이블 옆에 붙은 스툴이고, 서서 고르는 가게(stand)는 옷걸이 옆의 빈 칸이다(옷걸이마다 한 명).
// 직접 고르는 가게(self)에서는 진열대·냉장고(goods인 가구) 옆의 빈 칸이고, 계산대 앞에 줄 서는 칸은 비워 둔다.
// { id, x, y: 손님이 있는 칸, tx, ty: 테이블이나 옷걸이가 있는 칸, stand: 서 있는 자리인지 }
const STAND_DIRS = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // 앞(아래), 옆, 뒤 순서로 빈 칸을 찾는다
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
  for (const st of s.items) {
    if (st.type !== 'stool') continue;
    const d = DIRS.find(([dx, dy]) => FURN[at(st.x + dx, st.y + dy)?.type]?.table);
    if (d) out.push({ id: st.id, x: st.x, y: st.y, tx: st.x + d[0], ty: st.y + d[1] });
  }
  return out;
}
const seats = () => seatsOf(G.state);
export const pcSeats = () => SHOP_TYPES[G.state.type].pc ? seatsOf(G.state) : [];
export const seatCount = () => seats().length;

export function layoutIssue(s = G.state) {
  const cfg = SHOP_TYPES[s.type];
  if (cfg.self && !queueCells(s).length) return '계산대 앞 줄이 막혀서 손님이 못 와요';
  if (cfg.pc && !s.items.some(it => FURN[it.type]?.pcDesk)) return '관리 데스크가 없어서 요청을 처리할 수 없어요';
  const seats = seatsOf(s);
  if (!seats.length) return `${cfg.name} 손님 자리가 하나도 없어요`;
  if (s === G.state) {
    const reachable = seats.some(seat => findPath(s.door, 0, (x, y) => x === seat.x && y === seat.y));
    if (!reachable) return '손님이 자리까지 갈 길이 막혀 있어요';
  }
  return '';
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

function addXp(n) {
  if (G.visit) return; // 구경 중인 가게는 자라지 않는다
  const s = G.state, before = level();
  s.xp += n;
  const after = level();
  for (let lv = before + 1; lv <= after; lv++) {
    const reward = 50 * lv;
    s.coins += reward;
    emit('levelup', { lv, reward, unlocks: unlocksAt(lv) });
  }
}

// ───── 손님 ─────

function pickOrder() {
  const open = allRecipes().filter(r => r.lv <= level());
  // 진열해 둔 것이 있으면 절반은 그 가운데서 고른다.
  const shown = open.filter(r => displayed(r.id));
  if (shown.length && Math.random() < DISPLAY_PULL) return shown[rand(shown.length)].id;
  const have = inStock();
  const pool = have.length && Math.random() < 0.8 ? have : open;
  return pool[rand(pool.length)].id;
}
// 단골 손님이 다시 왔을 때만 생기는 부탁. 화면에만 있는 값이라 저장하지 않는다.
// 부탁을 못 들어도 손님은 평소처럼 끝까지 이용하고, 성공했을 때만 작은 보너스를 한 번 준다.
const SPECIAL_REQUEST_BONUS = 5;
function returningRequest(entry) {
  const favorite = entry?.favorite?.id && allRecipes().find(r => r.id === entry.favorite.id);
  if (favorite) return { kind: 'favorite', target: favorite.id, icon: favorite.icon, label: `${josa(favorite.name, '을', '를')} 찾고 있어요` };
  if (SHOP_TYPES[G.state.type].pc) return { kind: 'seat', icon: 'heart', label: '좋은 자리에 앉고 싶어요' };
  if (SHOP_TYPES[G.state.type].self) return { kind: 'checkout', icon: 'coin', label: '계산을 부탁했어요' };
  if (SHOP_TYPES[G.state.type].stand) return { kind: 'fit', icon: 'star', label: '입어 볼 옷을 찾고 있어요' };
  return { kind: 'care', icon: 'heart', label: '잘 챙겨 달라고 했어요' };
}
function attachReturning(c, entry) {
  if (!entry || G.visit) return;
  const request = returningRequest(entry);
  Object.assign(c, { guestId: entry.id, guestName: entry.name, returning: true, specialRequest: request });
  emit('specialRequest', { request, incoming: true, guest: entry.name });
  // 음식·카페·옷가게는 부탁한 단골 메뉴를 바로 주문한다. 재고가 없으면 기존처럼 다른 메뉴로 바뀐다.
  if (request.kind === 'favorite' && !isSelf()) c.order = request.target;
}

function specialRequestFulfilled(c) {
  const request = c.specialRequest;
  if (!request) return false;
  if (request.kind === 'favorite') return c.specialMatched || c.order === request.target;
  if (request.kind === 'seat') return c.seatMatch === 2;
  if (request.kind === 'fit') return !!c.worn;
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
  emit('specialRequest', { bonus: SPECIAL_REQUEST_BONUS, request: c.specialRequest });
}

function trySpawn() {
  const w = G.world, door = G.state.door, self = isSelf(), pc = SHOP_TYPES[G.state.type].pc;
  if (self && !queueCells(G.state).length) return; // 계산할 곳이 없으면 손님이 오지 않는다
  if (pc) {
    if (!G.edit && !G.visit && w.customers.some(c => c.pc && c.state === 'pc_wait')) return;
    const taken = new Set(w.customers.filter(c => c.seat && c.state !== 'out' && c.state !== 'gone').map(c => c.seat.id));
    const free = seats().filter(seat => !taken.has(seat.id));
    if (!free.length) return;
    const c = {
      id: w.nextCid++, look: rand(CUSTOMER_LOOKS), x: door, y: 0, path: [],
      state: 'pc_wait', pc: true, t: 0, dir: 1, up: false, walk: 0, claim: null,
      purpose: PC_PURPOSES[rand(PC_PURPOSES.length)], goal: null, seat: null,
      satisfaction: 0, requests: 0, maxRequests: 2,
    };
    const returning = G.state.guestBook?.length && Math.random() < 0.2
      ? G.state.guestBook[rand(G.state.guestBook.length)] : null;
    if (returning) {
      c.look = returning.look;
      attachReturning(c, returning);
    }
    w.customers.push(c);
    // 꾸미거나 구경하는 동안에는 앉혀 줄 사람이 없으므로 빈 자리로 자동 안내한다.
    if ((G.edit || G.visit) && !assignPcCustomer(c, free[rand(free.length)])) {
      w.customers.pop();
      return;
    }
    greet();
    emit('enter');
    return;
  }
  // 입어 보러 간 손님, 계산하러 줄을 선 손님(tried)은 옷걸이나 진열대 앞을 비운 것이다.
  const taken = new Set(w.customers.filter(c => !c.tried).map(c => c.seat.id));
  let free = seats().filter(s => !taken.has(s.id));
  // 직접 고르는 가게의 손님은 물건이 놓인 진열대부터 찾는다. 다 비어 있으면 빈 진열대 앞에서 기다려 본다.
  if (self && free.some(s => heldOn(itemById(s.id)) > 0)) free = free.filter(s => heldOn(itemById(s.id)) > 0);
  const grid = blockGrid();
  while (free.length) {
    const seat = free.splice(rand(free.length), 1)[0];
    const path = findPath(door, 0, (x, y) => x === seat.x && y === seat.y, grid);
    if (!path) continue;
    const returning = G.state.guestBook?.length && Math.random() < 0.2
      ? G.state.guestBook[rand(G.state.guestBook.length)] : null;
    const c = {
      id: w.nextCid++, look: returning?.look ?? rand(CUSTOMER_LOOKS), seat, order: self ? null : pickOrder(),
      x: door, y: -1, path: [{ x: door, y: 0 }, ...path],
      state: 'in', t: 0, dir: 1, up: false, walk: 0, claim: null,
      round: 1, rounds: self ? 1 : rounds(), // 몇 번째 주문인지, 모두 몇 번 시킬지
      // 직접 고르는 가게: 담은 것, 들른 진열대, 들를 곳 수
      ...(self && { basket: [], seen: [seat.id], stops: rounds() }),
    };
    if (returning) attachReturning(c, returning);
    w.customers.push(c);
    greet();
    emit('enter');
    return;
  }
}

// '친구' 단계부터는 들어오는 손님을 반긴다: 꼬리를 흔들고, 가만히 있었다면 문 쪽을 본다.
function greet() {
  for (const p of G.world.pets) {
    if (bondOf(petById(p.id).love) < 1 || ['nap', 'use', 'play'].includes(p.state) || p.eat) continue;
    p.wag = 1.6;
    if (p.state === 'idle') {
      p.dir = G.state.door >= p.x ? 1 : -1;
      p.t = Math.max(p.t, 1.2);
    }
  }
}

function leave(c) {
  const door = G.state.door;
  const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === door && y === 0);
  if (!path) { c.state = 'gone'; return; }
  c.path = [...path, { x: door, y: -1 }];
  c.state = 'out';
}

// 받았지만 아직 값을 안 낸 손님(먹는 중, 입어 보러 가는 중, 입어 보는 중)
const served = c => c.state === 'eat' || c.state === 'try' || c.state === 'fit';

// 값을 받는다. 진열해 둔 것은 더 받고, 입어 보고 사는 손님(worn)은 꼭 팁을 준다.
function pay(c) {
  const s = G.state, price = priceOf(recipeOf(c.order));
  const tip = c.worn || Math.random() < Math.min(0.6, charm() * 0.03) ? Math.max(1, Math.round(price * 0.25)) : 0;
  s.coins += price + tip;
  s.stats.sold++;
  s.stats.earned += price + tip;
  bump('sell', 1);
  bump('earn', price + tip);
  // 서빙 안내는 세 그릇 팔 때까지 보여 준다. (친구가 먼저 서빙해도 읽을 시간이 있게)
  if (s.tut === 2 && s.stats.sold >= 3) s.tut = 3;
  G.world.floats.push({ kind: 'coin', n: price + tip, x: c.x, y: c.y, t: 0 });
  if (c.specialRequest?.kind === 'favorite' && c.order === c.specialRequest.target) c.specialMatched = true;
  emit('sale');
  addXp(1);
}

// 입을 수 있는 옷을 받은 손님은 빈 탈의실(fit인 가구)이 있으면 값을 내기 전에 그 앞(아래) 칸으로 가서 입어 본다. 갔으면 true.
function goTry(c) {
  if (!recipeOf(c.order).worn) return false;
  const grid = blockGrid(), busy = new Set(G.world.customers.map(o => o.room));
  for (const room of G.state.items) {
    const fx = room.x, fy = room.y + 1;
    if (!FURN[room.type].fit || busy.has(room.id) || !inBounds(fx, fy) || grid[fy * cols() + fx]) continue;
    const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === fx && y === fy, grid);
    if (!path) continue;
    Object.assign(c, { state: 'try', path, room: room.id, tried: true });
    return true;
  }
  return false;
}

function guestStageOf(entry) {
  if (!entry) return null;
  let stage = null;
  for (const milestone of GUEST_MILESTONES) if (entry.visits >= milestone.visits) stage = milestone;
  return stage?.name || null;
}

function completeGuest(c, care = true) {
  if (G.visit || c.guestDone) return;
  c.guestDone = true;
  const s = G.state;
  let entry = c.guestId && s.guestBook.find(g => g.id === c.guestId);
  if (!entry) {
    if (s.guestBook.length >= GUEST_BOOK_MAX) return;
    const id = Math.max(0, ...s.guestBook.map(g => g.id)) + 1;
    entry = {
      id,
      name: GUEST_NAMES[(id - 1) % GUEST_NAMES.length],
      look: Number.isInteger(c.look) ? c.look : 0,
      visits: 0,
      care: 0,
      lastDay: '',
      favorite: c.order && recipeOf(c.order) ? { id: c.order, name: recipeOf(c.order).name } : null,
      rewards: 0,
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
  emit('guest', { entry, returning: !!c.returning, stage: guestStageOf(entry), reward });
}

export const guestStage = entry => {
  const g = typeof entry === 'number' ? G.state.guestBook?.find(x => x.id === entry) : entry;
  return guestStageOf(g);
};
export const guestBook = () => G.state.guestBook || [];
// 단골이 된다: 머무는 가게에서 시킨 것을 끝까지 다 받고 나가는 손님. 열 명마다 감사 선물을 받는다. 구경 중인 가게에서는 세지 않는다.
function becomeRegular(c) {
  const w = G.world, s = G.state;
  for (let i = 0; i < 3; i++) w.floats.push({ kind: 'heart', x: c.x + (i - 1) * 0.45, y: c.y - 0.6 - (i % 2) * 0.3, t: -i * 0.12 });
  if (G.visit) return;
  s.regulars = regulars() + 1;
  const gift = s.regulars % REGULAR_EVERY === 0 ? regularGift(level()) : 0;
  s.coins += gift;
  emit('regular', { n: s.regulars, gift });
}

// byHand: 플레이어가 손님을 직접 눌러서 가져다준 경우(친구가 한 서빙과 구분한다)
export function serve(c, byHand = false) {
  const s = G.state;
  if (c.state !== 'wait') return false;
  if (!(s.stock[c.order] > 0)) return fail(`${recipeOf(c.order).name} 재고가 없어요`);
  s.stock[c.order]--;
  c.state = 'eat';
  c.t = EAT_TIME;
  G.world.floats.push({ kind: 'heart', x: c.x, y: c.y - 0.6, t: 0 });
  if (byHand) bump('serve', 1);
  emit('serve');
  return true;
}

// PC방 프로토타입: 손님을 기다리는 목록에서 좌석으로 안내한다.
const pcCustomer = c => c?.pc === true;

export function pcSelect(c) {
  if (!SHOP_TYPES[G.state.type].pc || c?.state !== 'pc_wait') return false;
  G.world.pcPending = c.id;
  emit('pc');
  return true;
}

function assignPcCustomer(c, seat) {
  const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === seat.x && y === seat.y, blockGrid());
  if (!path) return fail('그 자리로 갈 수 없어요');
  const match = pcSeatMatch(c.purpose, seat.kind);
  Object.assign(c, {
    seat, path, state: 'in', t: 0, seatMatch: match,
    basePrice: PC_BASE_PRICE + pcSeatPrice(seat.kind),
    useT: Math.max(12, PC_USE_TIME + (PC_PURPOSE_TIME[c.purpose] || 0) + rand(8)),
    requestT: PC_REQUEST_DELAY, requests: 0, maxRequests: c.purpose === 'quick' ? 1 : 2,
    satisfaction: match === 2 ? 1 : 0,
  });
  return true;
}

export function pcAssign(seatId) {
  if (!SHOP_TYPES[G.state.type].pc) return false;
  const c = G.world.customers.find(c => c.id === G.world.pcPending && c.state === 'pc_wait');
  const seat = seats().find(seat => seat.id === seatId && !G.world.customers.some(o => o.seat?.id === seatId && o.state !== 'pc_out'));
  if (!c || !seat) return false;
  if (!assignPcCustomer(c, seat)) return false;
  G.world.pcPending = null;
  if (G.state.tut === 20) G.state.tut = 21;
  emit('pc');
  return true;
}

export function pcServe(c, byHand = false) {
  if (!SHOP_TYPES[G.state.type].pc || c?.state !== 'pc_request' || !pcCanServe(c)) return false;
  const stockKind = pcStockKind(c);
  if (stockKind) G.state.pcStock[stockKind]--;
  c.satisfaction++;
  c.requests++;
  G.state.stats.requests++;
  G.state.stats.earned += PC_REQUEST_BONUS;
  G.state.coins += PC_REQUEST_BONUS;
  bump('pcRequest', 1);
  bump('earn', PC_REQUEST_BONUS);
  addXp(PC_REQUEST_XP);
  G.world.floats.push({ kind: 'coin', n: PC_REQUEST_BONUS, x: c.x, y: c.y, t: 0 });
  c.state = 'pc_use';
  c.t = c.useT;
  c.requestT = PC_REQUEST_DELAY + rand(5);
  if (byHand) bump('serve', 1);
  if (G.state.tut === 21) G.state.tut = 22;
  emit('serve');
  return true;
}

export function pcRequestStation(c) {
  return PC_REQUEST_STATIONS[c?.request] || null;
}

export function pcRequestAt(station) {
  return G.world.customers.find(c => c.state === 'pc_request' && pcRequestStation(c) === station) || null;
}

export function pcStockKind(c) {
  return c?.request === 'snack' || c?.request === 'drink' ? c.request : null;
}

export function pcCanServe(c) {
  const kind = pcStockKind(c);
  return !kind || (G.state.pcStock?.[kind] || 0) > 0;
}

export function pcServeAt(station) {
  if (!SHOP_TYPES[G.state.type].pc) return null;
  const c = pcRequestAt(station);
  return c && pcCanServe(c) && pcServe(c) ? c : null;
}

export function pcOrder(kind) {
  if (!SHOP_TYPES[G.state.type].pc || !PC_ORDER_COST[kind]) return false;
  if (!G.state.items.some(it => FURN[it.type]?.pcService === kind)) return fail('먼저 필요한 가구를 놓아 주세요');
  const stock = G.state.pcStock[kind] || 0;
  if (stock >= PC_STOCK_MAX) return fail('재고가 가득 찼어요');
  if (G.state.coins < PC_ORDER_COST[kind]) return fail('코인이 모자라요');
  const n = Math.min(PC_ORDER_N, PC_STOCK_MAX - stock);
  G.state.coins -= PC_ORDER_COST[kind];
  G.state.pcStock[kind] = stock + n;
  emit('pcStock');
  return n;
}

function pcStationItem(station) {
  return G.state.items.find(it => station === 'desk' ? FURN[it.type]?.pcDesk : FURN[it.type]?.pcService === station);
}

function pcStationPath(p, c, grid) {
  const it = pcStationItem(pcRequestStation(c));
  if (!it) return null;
  return findPath(Math.round(p.x), Math.round(p.y), (x, y) =>
    Math.abs(x - it.x) + Math.abs(y - it.y) === 1 && !grid[y * cols() + x], grid);
}

function pcRequestOptions(c) {
  const available = new Set();
  if (G.state.items.some(it => FURN[it.type]?.pcDesk)) {
    available.add('slow');
    available.add('headset');
  }
  for (const it of G.state.items) {
    const station = FURN[it.type]?.pcService;
    if (station && (G.state.pcStock?.[station] || 0) > 0) available.add(station);
  }
  const preferred = {
    game: ['slow', 'headset', 'snack'],
    video: ['drink', 'snack', 'headset'],
    work: ['headset', 'slow', 'drink'],
    pair: ['snack', 'drink', 'headset'],
    quick: ['slow', 'drink'],
  }[c.purpose] || PC_REQUESTS;
  return preferred.filter(request => available.has(request));
}

function finishPcCustomer(c) {
  const s = G.state, base = c.basePrice || PC_BASE_PRICE;
  const happy = c.satisfaction >= 2;
  const tip = happy ? Math.max(1, Math.round(base * 0.25)) : 0;
  const price = base + tip;
  s.coins += price;
  s.stats.sold++;
  s.stats.earned += price;
  bump('pcSell', 1);
  bump('sell', 1);
  bump('earn', price);
  if (happy) {
    s.stats.happy++;
    bump('pcHappy', 1);
  }
  G.world.floats.push({ kind: 'coin', n: price, x: c.x, y: c.y, t: 0 });
  emit('sale');
  addXp(PC_SEAT_XP[c.seat.kind]);
  completeGuest(c);
  if (happy) {
    c.rounds = 2;
    becomeRegular(c);
  }
  if (s.tut === 22) s.tut = 4;
  c.state = 'pc_out';
  leave(c);
}

function updatePcCustomer(c, dt) {
  if (!pcCustomer(c)) return false;
  if (c.state === 'pc_wait') {
    c.t += dt;
    if (c.t > patience()) {
      if (G.world.pcPending === c.id) G.world.pcPending = null;
      c.sad = true; emit('miss'); leave(c);
    }
  } else if (c.state === 'in') {
    if (stepAlong(c, WALK_SPEED, dt)) {
      c.state = 'pc_use';
      c.t = c.useT || PC_USE_TIME;
      c.requestT = PC_REQUEST_DELAY;
      if (c.seat.tx !== c.seat.x) c.dir = c.seat.tx > c.seat.x ? 1 : -1;
      c.up = c.seat.ty < c.seat.y;
    }
  } else if (c.state === 'pc_use') {
    c.t -= dt;
    c.requestT -= dt;
    if (c.requestT <= 0 && c.requests < c.maxRequests) {
      const options = pcRequestOptions(c);
      if (options.length) {
        c.state = 'pc_request';
        c.t = 0;
        c.request = options[(c.id + c.requests) % options.length];
        emit('pcRequest', c);
      } else {
        c.requestT = PC_REQUEST_DELAY + rand(5);
      }
    } else if (c.t <= 0) {
      finishPcCustomer(c);
    }
  } else if (c.state === 'pc_request') {
    c.t += dt;
    if (c.t > PC_REQUEST_TIME) {
      c.requests++;
      c.state = 'pc_use';
      c.t = c.useT || PC_USE_TIME;
      c.requestT = PC_REQUEST_DELAY + rand(5);
    }
  } else if (c.state === 'pc_out' || c.state === 'out') {
    if (stepAlong(c, WALK_SPEED, dt)) c.state = 'gone';
  }
  return true;
}

function updateCustomers(dt) {
  const w = G.world, s = G.state, self = isSelf(), pc = SHOP_TYPES[s.type].pc;
  if (self) lineUp();
  for (const c of w.customers) {
    if (pc && updatePcCustomer(c, dt)) continue;
    if (self && updateShopper(c, dt)) continue;
    if (c.state === 'in') {
      if (stepAlong(c, WALK_SPEED, dt)) {
        c.state = self ? 'pick' : 'wait';
        c.t = 0;
        if (c.seat.tx !== c.seat.x) c.dir = c.seat.tx > c.seat.x ? 1 : -1;
        c.up = c.seat.ty < c.seat.y;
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
      if (c.t > 0 || goTry(c)) continue;
      pay(c);
      // 머무는 가게에서는 쉬었다가 한 번 더 시킨다. 다 시켰으면 단골이 되어 나간다.
      if (c.round < c.rounds) { c.state = 'rest'; c.t = STAY_REST; continue; }
      completeGuest(c);
      if (c.rounds > 1) becomeRegular(c);
      c.bought = !!c.seat.stand; // 서서 고르는 가게에서는 산 물건을 들고 나간다
      leave(c);
    } else if (c.state === 'rest') {
      if ((c.t -= dt) <= 0) Object.assign(c, { round: c.round + 1, order: pickOrder(), state: 'wait', t: 0 });
    } else if (c.state === 'try') {
      if (stepAlong(c, WALK_SPEED, dt)) Object.assign(c, { state: 'fit', t: FIT_TIME });
    } else if (c.state === 'fit') {
      if ((c.t -= dt) > 0) continue;
      // 산 옷을 입고 나와서 값을 내고, 잠깐 새 옷을 뽐낸 뒤(pose) 입은 채로 나간다.
      Object.assign(c, { worn: recipeOf(c.order).worn, state: 'pose', t: POSE_TIME, up: false });
      w.floats.push({ kind: 'spark', x: c.x, y: c.y - 0.5, t: 0 });
      pay(c);
      completeGuest(c);
    } else if (c.state === 'pose') {
      if ((c.t -= dt) > 0) continue;
      c.room = null;
      leave(c);
    } else if (c.state === 'out') {
      if (stepAlong(c, WALK_SPEED, dt)) c.state = 'gone';
    }
  }
  w.customers = w.customers.filter(c => c.state !== 'gone');
}
// 손님이 기다려 주는 시간. '친구' 단계 이상인 동물 친구 한 마리마다 15%씩 길어진다.
const patience = () => PATIENCE * (1 + 0.15 * G.state.pets.filter(p => isHere(p) && bondOf(p.love) >= 1).length);
export const patienceLeft = c => 1 - c.t / patience();
// 친구가 챙길 손님: 시킨 것의 재고가 있는 손님, 편의점에서는 계산을 기다리는 손님
const wantsHelp = c => c.state === 'pc_request' ? pcCanServe(c)
  : c.state === 'pay' || (c.state === 'wait' && G.state.stock[c.order] > 0);

// ───── 동물 친구 ─────
// 친밀도 단계(data.js의 BONDS)마다 생기는 일: 1 손님을 반기고 손님이 더 기다려 줌, 2 선물을 물어 옴, 3 신나는 시간 두 배, 4 서빙이 빨라짐
export const TREAT_TIME = 1.3; // 간식을 받아서 다 먹는 데 걸리는 시간(초)

function updatePet(p, dt) {
  const w = G.world, s = G.state;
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
  if (p.eat && p.state !== 'serve') return;

  if (p.state === 'pcService') {
    const c = w.customers.find(c => c.id === p.target);
    if (!c || c.state !== 'pc_request' || !pcCanServe(c)) {
      if (c) c.claim = null;
      Object.assign(p, { state: 'idle', t: 0.5, path: [], target: null });
      return;
    }
    if (!stepAlong(p, speed, dt)) return;
    pcServe(c);
    c.claim = null;
    Object.assign(p, { state: 'idle', t: 1, path: [], target: null });
    return;
  }
  if (p.state === 'serve') {
    const c = w.customers.find(c => c.id === p.target);
    const stillWanted = c && wantsHelp(c);
    if (stillWanted && !stepAlong(p, speed, dt)) return;
    if (stillWanted) (c.state === 'pc_request' ? pcServe : c.state === 'pay' ? checkout : serve)(c);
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
    const grid = blockGrid();
    const beside = (tx, ty) => (x, y) => !grid[y * cols() + x] && Math.abs(x - tx) + Math.abs(y - ty) === 1;
    for (const c of w.customers) {
      if (!wantsHelp(c) || (c.state === 'pay' ? c.payT : c.t) < 1.2 || c.claim != null) continue;
      if (c.state === 'pc_request') {
        const path = pcStationPath(p, c, grid);
        if (path) {
          c.claim = p.id;
          Object.assign(p, { state: 'pcService', target: c.id, path, act: null, meet: null });
          return;
        }
        continue;
      }
      const spot = c.state === 'pay' ? { x: Math.round(c.x), y: Math.round(c.y) } : c.seat;
      const path = findPath(Math.round(p.x), Math.round(p.y), beside(spot.x, spot.y), grid);
      if (path) {
        c.claim = p.id;
        Object.assign(p, { state: 'serve', target: c.id, path, act: null, meet: null });
        return;
      }
    }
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
  if (path && path.length && !FURN[itemAt(goal.x, goal.y)?.type]?.block) { p.state = 'walk'; p.path = path; }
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

// 옷을 입히거나 벗긴다. 없는 옷은 사서 입힌다. 산 옷은 모든 친구가 같이 입을 수 있다.
export function wear(petId, itemId) {
  const s = G.state, pet = petById(petId), item = WEAR[itemId];
  if (!s.closet.includes(itemId)) {
    if (item.stamps) return fail('도장 가게에서 받을 수 있어요');
    if (!onSale(item)) return fail('지금은 팔지 않는 계절 한정 옷이에요');
    if (s.coins < item.price) return fail('코인이 모자라요');
    s.coins -= item.price;
    s.closet.push(itemId);
  }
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
  if (s.tut === 0) s.tut = 1;
  if (s.tut === 10) s.tut = 11;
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
  if (s.tut === 1) s.tut = 2;
  if (s.tut === 11) s.tut = 12;
  G.world.floats.push({ kind: 'food', icon: r.icon, n: r.n, x: st.x, y: st.y - 0.8, t: 0 });
  emit('collect', r);
  addXp(r.xp);
  return true;
}

// ───── 나만의 메뉴 ─────

// 새로 만들거나(id 없음) 고친다. 성공하면 메뉴 id.
export function saveCustom({ id, name, tier, px }) {
  const s = G.state, words = SHOP_TYPES[s.type].custom;
  name = name.trim().slice(0, CUSTOM_NAME_MAX);
  if (!name) return fail(`${words.item} 이름을 적어 주세요`);
  if (!validIcon(px) || px.join('').replace(/\./g, '').length < 12) return fail('그림을 조금 더 그려 주세요');
  if (CUSTOM_TIERS[tier].lv > level()) return fail(`${words.tiers[tier]} 등급은 레벨 ${CUSTOM_TIERS[tier].lv}부터 쓸 수 있어요`);
  let c = s.custom.find(c => c.id === id);
  if (!c) {
    if (s.custom.length >= MAX_CUSTOM) return fail(`나만의 ${josa(words.item, '은', '는')} ${MAX_CUSTOM}개까지 만들 수 있어요`);
    c = { id: `c${s.nextCustom++}` };
    s.custom.push(c);
  }
  Object.assign(c, { name, tier, px: [...px] });
  customCache = null;
  emit('custom', c.id);
  return c.id;
}

export function deleteCustom(id) {
  const s = G.state, w = G.world;
  if (stoves().some(st => st.cook?.r === id)) return fail('만드는 중인 것은 지울 수 없어요');
  // 이 메뉴를 받은 손님은 계산하고 나가고, 먹고 쉬던 손님도 나간다. 기다리던 손님은 다른 메뉴를 고른다.
  for (const c of w.customers) {
    if (c.order !== id || !(served(c) || c.state === 'rest')) continue;
    if (served(c)) { pay(c); if (c.round >= c.rounds) completeGuest(c); }
    c.room = null;
    leave(c);
  }
  for (const it of s.items) {
    if (it.show === id) delete it.show;
    if (it.hold?.[id]) { delete it.hold[id]; if (!Object.keys(it.hold).length) delete it.hold; }
  }
  for (const c of w.customers) if (c.basket) c.basket = c.basket.filter(x => x !== id);
  s.custom = s.custom.filter(c => c.id !== id);
  delete s.stock[id];
  customCache = null;
  for (const c of w.customers) if (c.order === id && (c.state === 'in' || c.state === 'wait')) c.order = pickOrder();
  emit('custom', id);
  return true;
}

// ───── 꾸미기 ─────

function autoAssignPcWaiting() {
  const occupied = new Set(G.world.customers.filter(c => c.seat && c.state !== 'out' && c.state !== 'gone').map(c => c.seat.id));
  for (const c of G.world.customers.filter(c => c.state === 'pc_wait')) {
    const seat = seats().find(seat => !occupied.has(seat.id));
    if (!seat || !assignPcCustomer(c, seat)) continue;
    occupied.add(seat.id);
  }
}

// tab·cat·show: 목록에서 보고 있는 것(ui-edit.js), open: 목록을 펴 두었는지, place: 놓으려고 고른 가구, floor: 칠하려고 고른 바닥,
// sel: 고른 가구 id, drag: 끌고 있는 가구 { id, x, y, ok }, pending: 구매 확정을 기다리는 것(아래 '구매 확정' 참고), undo: 되돌리는 함수들
export function enterEdit() {
  endPlay();
  G.edit = { tab: 'furn', cat: 'here', show: 'all', open: true, place: null, floor: null, sel: null, drag: null, pending: null, undo: [], dirty: false };
  if (SHOP_TYPES[G.state.type].pc) autoAssignPcWaiting();
  if (G.state.tut === 3) G.state.tut = 4;
}

// 손님을 모두 내보낸다. 받은 손님은 계산하고 나간다.
function sendOff() {
  const w = G.world;
  for (const c of w.customers) {
    if (served(c)) { pay(c); if (c.round >= c.rounds) completeGuest(c); }
    else if (c.basket) settle(c); // 편의점 손님은 담은 것을 계산하고 나간다
  }
  w.customers = [];
  w.pcPending = null;
}

// 친구들을 지금 가게의 가까운 빈 칸에 세운다.
function settlePets() {
  for (const p of G.world.pets) {
    const pos = nearestFree(Math.round(p.x), Math.round(p.y));
    Object.assign(p, { x: pos.x, y: pos.y, path: [], state: 'idle', t: 1, target: null, fill: null, goUse: null });
  }
}

function repathCustomers() {
  const grid = blockGrid();
  for (const c of G.world.customers) {
    c.claim = null;
    if (c.state === 'pc_wait') { c.path = []; continue; }
    if (c.state === 'gone') continue;
    if (c.state === 'out' || c.state === 'pc_out') {
      const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === G.state.door && y === 0, grid);
      if (path) c.path = [...path, { x: G.state.door, y: -1 }];
      else c.state = 'gone';
      continue;
    }
    if (!c.seat) continue;
    if (c.pc && ['pc_use', 'pc_request'].includes(c.state)) {
      c.x = c.seat.x;
      c.y = c.seat.y;
      c.path = [];
      continue;
    }
    if (!c.pc && ['wait', 'eat', 'rest'].includes(c.state)) {
      c.x = c.seat.x;
      c.y = c.seat.y;
      c.path = [];
      continue;
    }
    if (c.state === 'pick') {
      const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === c.seat.x && y === c.seat.y, grid);
      if (path) c.path = path;
      else giveUp(c);
      continue;
    }
    if (c.state === 'queue' || c.state === 'pay') {
      if (c.qx == null || c.qy == null) continue;
      const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === c.qx && y === c.qy, grid);
      if (path) c.path = path;
      else giveUp(c);
      continue;
    }
    if (c.state === 'in') {
      const path = findPath(Math.round(c.x), Math.round(c.y), (x, y) => x === c.seat.x && y === c.seat.y, grid);
      if (path) c.path = path;
      else { c.sad = true; leave(c); }
    }
  }
  if (SHOP_TYPES[G.state.type].pc) autoAssignPcWaiting();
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
  G.state.others.push(freshShop(type, shopName));
  return switchShop(type);
}

const itemInUse = id => G.world.customers.some(c => c.seat?.id === id || c.room === id
  || (c.state === 'pc_request' && ((pcRequestStation(c) === 'desk' && FURN[itemById(id)?.type]?.pcDesk)
    || FURN[itemById(id)?.type]?.pcService === pcRequestStation(c))))
  || G.world.pets.some(p => p.fill === id);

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
export const canMove = (id, x, y) => { const it = itemById(id); return !!it && !itemInUse(id) && !placeError(it.type, x, y, it); };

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
    if (itemInUse(it.id) || it.cook) return fail('손님이나 친구가 이용 중인 가구는 되돌릴 수 없어요');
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

export function moveItem(id, x, y) {
  const it = itemById(id);
  if (!it) return false;
  if (it.x === x && it.y === y) return false;
  if (itemInUse(id)) return fail('손님이나 친구가 이용 중인 가구는 옮길 수 없어요');
  const err = placeError(it.type, x, y, it);
  if (err) return fail(err);
  const from = { x: it.x, y: it.y }, old = FURN[it.type].wall ? swapWall(x) : null;
  it.x = x; it.y = y;
  remember(() => {
    if (itemInUse(id)) return fail('손님이나 친구가 이용 중인 가구는 되돌릴 수 없어요');
    Object.assign(it, from);
    hangBack(old);
  });
  G.edit.dirty = true;
  repathCustomers();
  emit('place');
  return true;
}

export function storeItem(id) {
  const s = G.state, it = itemById(id);
  if (!it) return false;
  if (itemInUse(id)) return fail('손님이나 친구가 이용 중인 가구는 옮길 수 없어요');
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
  emit('sell', { name: furnOf(type).name, coins });
  return true;
}

// 옷장에 있는 옷을 판다. 입고 있던 친구는 모두 벗는다.
export function sellWear(itemId) {
  const s = G.state, item = WEAR[itemId], coins = sellPrice(item);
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
  if (tall(dir)) {
    const row = Array(C).fill('wood');
    s.floor = dy ? [...row, ...s.floor] : [...s.floor, ...row];
    s.rows++;
  } else {
    const floor = [];
    for (let y = 0; y < s.rows; y++) {
      const row = s.floor.slice(y * C, (y + 1) * C);
      floor.push(...(dx ? ['wood', ...row] : [...row, 'wood']));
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
  }
  for (const p of G.world.pets) Object.assign(p, { x: Math.round(p.x) + dx, y: Math.round(p.y) + dy, path: [], state: 'idle', target: null });
  G.edit.dirty = true; // 손님이 있는 동안에도 자리와 길을 다시 잡는다
  repathCustomers();
  emit('place');
  emit('resize');
  return true;
}

// ───── 구매 확정 ─────

// 꾸미기에서 돈이 드는 일은 바로 하지 않고 G.edit.pending에 올려 둔다. 화면이 그 모습을 미리 보여 주고,
// 플레이어가 구매 확정을 눌러야 confirmPending()이 실제로 산다. 돈이 안 드는 일(보관한 가구, 무료 바닥, 가진 벽지)은 바로 한다.
// pending: {kind:'furn', type, x, y} | {kind:'floor', id, tiles:[칸 번호]} | {kind:'wall', id} | {kind:'expand'} | {kind:'upgrade', id}

export function askPlace(type, x, y) {
  const s = G.state;
  if (s.inv[type] > 0) return place(type, x, y);
  const err = placeError(type, x, y) || stoveLimitError(type)
    || (FURN[type].fixed ? '이건 살 수 없어요' : null)
    || (FURN[type].stamps ? '도장 가게에서 받을 수 있어요' : null)
    || (!onSale(FURN[type]) ? '지금은 팔지 않는 계절 한정 가구예요' : null)
    || (s.coins < FURN[type].price ? '코인이 모자라요' : null);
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
    case 'furn': return { name: furnOf(p.type).name, cost: furnOf(p.type).price };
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
const managerPace = (shop, pet) => paceOf(shop) / MANAGER_RATE[bondOf(pet.love)];
// 진열된 물건의 값. 나만의 메뉴는 그 가게의 것에서 찾는다.
const priceIn = (shop, id) => (RECIPE[id] || CUSTOM_TIERS[shop.custom.find(c => c.id === id)?.tier])?.price;

function runManagers(dt) {
  for (const shop of G.state.others) {
    const pet = has(SHOP_TYPES, shop.type) && managerOf(shop.type);
    if (!pet) continue;
    const a = (away[shop.type] ||= { t: managerPace(shop, pet), n: 0, coins: 0 });
    if ((a.t -= dt) > 0) continue;
    a.t = managerPace(shop, pet);
    if (SHOP_TYPES[shop.type].pc) {
      const desk = shop.items.find(it => FURN[it.type]?.pcDesk);
      const seat = seatsOf(shop)[0];
      if (!seat || !desk) continue;
      const requestKind = ['snack', 'drink'].find(kind => shop.pcStock?.[kind] > 0 && shop.items.some(it => FURN[it.type]?.pcService === kind));
      if (requestKind) shop.pcStock[requestKind]--;
      const base = PC_BASE_PRICE + pcSeatPrice(seat.kind);
      const tip = requestKind ? Math.max(1, Math.round(base * 0.25)) : 0;
      const price = base + (requestKind ? PC_REQUEST_BONUS : 0) + tip;
      shop.coins += price;
      shop.stats.sold++;
      shop.stats.earned += price;
      if (requestKind) {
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
  w.floats = w.floats.filter(f => f.t < 1.2);
  if (G.state.started && !G.visit) runManagers(dt);
  if (!G.state.started) return;
  w.spawnT -= dt;
  if (w.spawnT <= 0) {
    w.spawnT = spawnInterval() * (0.7 + Math.random() * 0.6);
    trySpawn();
  }
  updateCustomers(dt);
  w.meetCd -= dt;
  w.showCd -= dt;
  for (const p of w.pets) updatePet(p, dt);
}
