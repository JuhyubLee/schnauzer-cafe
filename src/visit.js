// 놀러 가기: '초대장'을 주고받아 서로의 가게를 구경한다.
// 초대장은 가게 모습만 담은 글(코드)이고, 주소 뒤에 붙여 링크로 보낸다. 서버 없이도 읽힌다.
// 코인, 재고, 의견, 액자 사진은 담지 않는다. 받은 초대장은 남이 만든 글이므로 하나하나 검사해서 쓴다.
// '최신 모습 공유'를 켠 가게는 모습을 서버에도 올려 두어서, 놀러 올 때마다 그때의 모습을 보여 줄 수 있다.
import { G, level, enterVisit, leaveVisit, save, isHere, itemAt, wallSlots, WALL_ROW, restockAll, MAX_ROWS, MAX_COLS } from './game.js';
import { putShop, getShop, deleteShop, reportShop } from './cloud.js';
import {
  CUSTOM_TIERS, MAX_CUSTOM, CUSTOM_NAME_MAX, FURN, FLOORS, WALLS, PETS, PET_SLOTS, PET_NAME_MAX,
  START_ROWS, START_COLS, START_DOOR, VISIT_GIFT, GIFTS_PER_DAY, STOVE_SPEED, SITE_URL, FIRST_SHOP,
  SHOP_TYPES, SHOP_RECIPES, SHOP_NAME_MAX, levelXp, widthOf, PC_STOCK_MAX, WEEKLY, MAX_PINNED_FRIENDS,
} from './data.js';
import { through } from './bytes.js';
import { validIcon } from './sprites.js';
import { wearOf } from './mix.js';
import { mirror } from './device.js';
import { bump } from './daily.js';

const FRIENDS_KEY = 'schnauzer-cafe-friends'; // 내 가게 저장과 따로 둔다(백업 코드에도 안 들어간다)
const MAX_FRIENDS = 12;
const MAX_CODE = 20000; // 초대장 글자 수 한도
const MAX_BYTES = 200000; // 압축을 푼 크기 한도
const has = Object.hasOwn;
const int = Number.isInteger;

// ───── 글자 ↔ 바이트 ─────

const toB64 = bytes => {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64 = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));

// ───── 초대장 만들기 ─────

// 가게의 번호(sid)와 열쇠(skey). 서버에 올린 가게 모습은 이 열쇠로만 고치거나 지울 수 있다. 가게마다 따로 있다.
// 저장(백업 코드)에 같이 들어 있어서, 기기를 옮겨도 같은 가게로 이어진다. 구경 중에는 내 가게가 G.home에 있다.
const SID = /^[a-z0-9]{6,24}$/, SKEY = /^[a-f0-9]{32}$/;
const randomKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
function mine() {
  const s = G.home || G.state;
  // 첫 가게는 서버가 생기기 전에 보낸 초대장의 번호를 그대로 쓴다. 다른 가게가 그 번호를 받으면 서버에서 서로 덮어쓰므로 새로 뽑는다.
  if (!SID.test(s.sid || '')) s.sid = s.type === FIRST_SHOP ? friends().me : randomKey().slice(0, 12);
  if (!SKEY.test(s.skey || '')) s.skey = randomKey();
  return s;
}
export const myId = () => mine().sid;
// 내 가게들(지금 연 가게와 다른 가게들) 가운데 하나의 번호인지
const isMine = sid => { const s = mine(); return [s, ...s.others].some(shop => shop.sid === sid); };

// 내 가게의 겉모습만 추린다. 구경 중에는 부르지 않는다.
// 1.9.0부터 더한 가구·바닥·벽지(like가 있는 것)는 앞에 닮은 예전 것을 적고 진짜는 뒤나 새 칸에 덧붙인다. 예전 앱은 닮은 것으로 보여 준다.
//   i의 다섯째 값: 진짜 가구, W: 진짜 벽지, F: 진짜 바닥, u: 다른 가구 아래에 깔린 러그, h: 벽에 건 것 [가구, 칸]
export function makeSnapshot() {
  const s = G.state;
  const onWall = it => !!FURN[it.type].wall, covered = it => !!FURN[it.type].under && !!itemAt(it.x, it.y);
  const hung = s.items.filter(onWall), below = s.items.filter(it => !onWall(it) && covered(it));
  const newFloor = s.floor.some(f => FLOORS[f].like);
  return {
    s: myId(),
    t: s.type, // 가게 종류. 2호점이 생기기 전의 초대장에는 없다(분식으로 읽는다)
    n: s.shopName,
    l: level(),
    r: s.rows,
    k: s.cols,
    d: s.door,
    w: WALLS[s.wall].like || s.wall,
    ...(WALLS[s.wall].like && { W: s.wall }),
    f: s.floor.map(f => FLOORS[f].like || f),
    ...(newFloor && { F: s.floor }),
    i: s.items.filter(it => !onWall(it) && !covered(it)).map(it => {
      const { like } = FURN[it.type];
      return it.type === 'stove' ? [it.type, it.x, it.y, it.lv] : like ? [like, it.x, it.y, 1, it.type] : [it.type, it.x, it.y];
    }),
    ...(below.length && { u: below.map(it => [it.type, it.x, it.y]) }),
    ...(hung.length && { h: hung.map(it => [it.type, it.x]) }),
    // 얼굴과 등은 1.3.0부터 붙는다. 그 전 초대장에는 없다.
    // 점장으로 다른 가게에 가 있는 친구는 이 가게 모습에 담지 않는다
    // 나중에 더한 종(PETS의 like가 있는 종)은 앞에 닮은 예전 종을 적고 진짜 종을 맨 뒤에 덧붙인다(예전 앱도 읽을 수 있게)
    p: s.pets.filter(isHere).map(p => {
      // 예전 앱이 모르는 옷(WEAR의 late)은 빈 칸으로 두고, 진짜 종 뒤에 { 칸: 옷 }으로 덧붙인다.
      const like = PETS[p.species].like, late = Object.fromEntries(Object.entries(p.wear).filter(([, id]) => wearOf(id).late));
      const worn = ['hat', 'neck', 'body', 'face', 'back'].map(slot => (late[slot] ? '' : p.wear[slot] || ''));
      const more = Object.keys(late).length > 0;
      return [like || p.species, p.name, ...worn, ...(like || more ? [p.species] : []), ...(more ? [late] : [])];
    }),
    c: s.custom.map(c => [c.name, c.tier, c.px.join('')]),
  };
}

// 초대장 글: 'V1.' + 압축한 것, 압축을 못 하는 브라우저면 'V0.' + 그대로
export async function encode(snap) {
  const bytes = new TextEncoder().encode(JSON.stringify(snap));
  if (typeof CompressionStream === 'undefined') return 'V0.' + toB64(bytes);
  return 'V1.' + toB64(await through(bytes, new CompressionStream('deflate-raw'), MAX_BYTES));
}

// 앱 안에서는 주소가 달라서, 초대장은 항상 웹 주소로 만든다.
export const inviteLink = code => `${SITE_URL}#visit=${code}`;

// 붙여 넣은 글이나 주소에서 초대장 부분만 찾는다.
export const codeFromText = text => (String(text).match(/V[01]\.[A-Za-z0-9_-]+/) || [null])[0];

// ───── 초대장 읽기 ─────

// 초대장 글 → 검사를 통과한 가게 모습. 읽을 수 없으면 null.
export async function decode(code) {
  try {
    if (typeof code !== 'string' || code.length > MAX_CODE || !/^V[01]\./.test(code)) return null;
    let bytes = fromB64(code.slice(3));
    if (code[1] === '1') bytes = await through(bytes, new DecompressionStream('deflate-raw'), MAX_BYTES);
    if (bytes.length > MAX_BYTES) return null;
    return sanitize(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}

// 남이 보낸 값이라 아는 것만 골라 새로 만든다. 하나라도 이상하면 null.
function sanitize(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const sid = typeof raw.s === 'string' && /^[a-z0-9]{6,24}$/.test(raw.s) ? raw.s : null;
  const name = str(raw.n, SHOP_NAME_MAX);
  if (!sid || !name) return null;
  const type = raw.t ?? FIRST_SHOP;
  if (!has(SHOP_TYPES, type)) return null;
  if (!int(raw.l) || raw.l < 1 || raw.l > 9999) return null; // 레벨에는 끝이 없다. 말이 안 되게 큰 값만 거른다
  if (!int(raw.r) || raw.r < START_ROWS || raw.r > MAX_ROWS) return null;
  // 가로 칸 수(k)와 문 자리(d)가 없는 초대장은 옆으로 넓히기가 생기기 전에 만든 것이다.
  const cols = raw.k ?? START_COLS, door = raw.d ?? START_DOOR;
  if (!int(cols) || cols < START_COLS || cols > MAX_COLS || !int(door) || door < 0 || door >= cols) return null;
  // 새 칸(W, F, u, h)에 내가 모르는 것이 있으면(더 새 버전에서 보낸 것) 그것만 빼고 읽는다.
  const wall = has(WALLS, raw.W) ? raw.W : raw.w;
  if (!has(WALLS, wall)) return null;
  const floorOk = list => Array.isArray(list) && list.length === raw.r * cols && list.every(f => has(FLOORS, f));
  const floor = floorOk(raw.F) ? raw.F : raw.f;
  if (!floorOk(floor)) return null;

  if (!Array.isArray(raw.i) || raw.i.length > raw.r * cols) return null;
  const taken = new Set(), rugs = new Set(), items = [], below = [], hung = [];
  // 가구 하나를 놓아 본다. 겹치거나 가게 밖이거나 문을 막으면 false.
  const put = (list, type, x, y, lv) => {
    const f = FURN[type], cells = f.under ? rugs : taken, w = widthOf(type);
    if (!int(x) || !int(y) || x < 0 || x + w > cols || y < 0 || y >= raw.r) return false;
    for (let k = 0; k < w; k++) if (cells.has(y * cols + x + k) || (f.block && x + k === door && y === 0)) return false;
    for (let k = 0; k < w; k++) cells.add(y * cols + x + k);
    list.push(type === 'stove' ? [type, x, y, lv] : [type, x, y]);
    return true;
  };
  for (const it of raw.i) {
    if (!Array.isArray(it)) return null;
    const [shown, x, y, lv = 1, real] = it;
    const type = has(FURN, real) ? real : shown;
    if (!has(FURN, type) || FURN[type].wall || (type === 'stove' && !(STOVE_SPEED[lv - 1] > 0))) return null;
    if (!put(items, type, x, y, lv)) return null;
  }
  const extra = v => (Array.isArray(v) ? v.slice(0, raw.r * cols).filter(e => Array.isArray(e) && has(FURN, e[0])) : []);
  for (const [type, x, y] of extra(raw.u)) if (FURN[type].under) put(below, type, x, y);
  const slots = wallSlots({ door, cols });
  for (const [type, x] of extra(raw.h)) {
    const at = slots.findIndex(slot => slot.x === x && slot.kind === FURN[type].wall);
    if (at < 0) continue;
    slots.splice(at, 1);
    hung.push([type, x]);
  }

  if (!Array.isArray(raw.p) || raw.p.length < 1 || raw.p.length > PET_SLOTS.length) return null;
  const pets = [];
  for (const p of raw.p) {
    if (!Array.isArray(p)) return null;
    // 맨 뒤(real)에 진짜 종이 덧붙어 있고 내가 아는 종이면 그것을, 아니면 앞에 적힌 종을 쓴다.
    const [shown, petName, hat, neck, body, face = '', back = '', real, late] = p;
    const species = has(PETS, real) ? real : shown;
    const worn = { hat, neck, body, face, back };
    if (late && typeof late === 'object') for (const slot of Object.keys(worn)) if (late[slot] && wearOf(late[slot])?.slot === slot) worn[slot] = late[slot];
    if (!has(PETS, species) || !str(petName, PET_NAME_MAX)) return null;
    for (const [slot, id] of Object.entries(worn)) if (id !== '' && wearOf(id)?.slot !== slot) return null;
    pets.push([species, str(petName, PET_NAME_MAX), worn.hat, worn.neck, worn.body, worn.face, worn.back]);
  }

  if (!Array.isArray(raw.c) || raw.c.length > MAX_CUSTOM) return null;
  const custom = [];
  for (const c of raw.c) {
    if (!Array.isArray(c)) return null;
    const [menu, tier, px] = c;
    const rows = typeof px === 'string' && px.length === 256 ? px.match(/.{16}/g) : null;
    if (!str(menu, CUSTOM_NAME_MAX) || !has(CUSTOM_TIERS, tier) || !validIcon(rows)) return null;
    custom.push([str(menu, CUSTOM_NAME_MAX), tier, px]);
  }
  return { s: sid, t: type, n: name, l: raw.l, r: raw.r, k: cols, d: door, w: wall, f: [...floor], i: items, u: below, h: hung, p: pets, c: custom };
}

// ───── 다녀온 가게 목록, 방문 선물 ─────

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

let cache = null;
// { me: 처음 정해진 내 가게 번호, list: [{sid, name, lv, code, got(받은 날), gift(선물 받은 날),
//   visits(방문 횟수), lastVisit(마지막 방문일), pinned(고정 여부)}], day, gifts(오늘 받은 선물 수),
//   blocked: [{sid, name}], alley: { week: 월요일 날짜, visited: [sid...] } }
export function friends() {
  if (cache) return cache;
  let f = null;
  try { f = JSON.parse(localStorage.getItem(FRIENDS_KEY)); } catch { /* 깨졌으면 새로 만든다 */ }
  cache = f && typeof f.me === 'string' && Array.isArray(f.list) ? f : { me: '', list: [], day: '', gifts: 0 };
  let changed = false;
  if (!Array.isArray(cache.blocked)) { cache.blocked = []; changed = true; }
  for (const e of cache.list) {
    if (!e || typeof e !== 'object') continue;
    if (!int(e.visits) || e.visits < 0) { e.visits = 0; changed = true; }
    if (typeof e.lastVisit !== 'string') { e.lastVisit = ''; changed = true; }
    if (typeof e.pinned !== 'boolean') { e.pinned = false; changed = true; }
  }
  const week = mondayKey();
  const visited = cache.alley?.week === week && Array.isArray(cache.alley.visited)
    ? [...new Set(cache.alley.visited.filter(sid => typeof sid === 'string'))] : [];
  if (cache.alley?.week !== week || !Array.isArray(cache.alley?.visited)
      || cache.alley.visited.length !== visited.length
      || cache.alley.visited.some((sid, i) => sid !== visited[i])) {
    cache.alley = { week, visited };
    changed = true;
  }
  if (!/^[a-z0-9]{6,24}$/.test(cache.me)) {
    cache.me = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
    changed = true;
  }
  if (changed) store();
  return cache;
}
function store() {
  const json = JSON.stringify(cache);
  try { localStorage.setItem(FRIENDS_KEY, json); } catch { /* 저장 공간이 막힌 브라우저 */ }
  mirror(FRIENDS_KEY, json);
}

function mondayKey() {
  const d = new Date();
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function alleyWeek() {
  const f = friends();
  const week = mondayKey();
  const old = f.alley;
  let visited = old?.week === week && Array.isArray(old.visited) ? old.visited : [];
  visited = [...new Set(visited.filter(sid => typeof sid === 'string'))];
  if (!old || old.week !== week || !Array.isArray(old.visited)
      || old.visited.length !== visited.length
      || old.visited.some((sid, i) => sid !== visited[i])) {
    f.alley = { week, visited };
    store();
  } else {
    f.alley = old;
  }
  return f.alley;
}

export const alleyVisitedCount = () => alleyWeek().visited.length;
export const alleyWeekDone = () => alleyVisitedCount() >= WEEKLY.alleyVisit.need;

// 받은 초대장을 목록 맨 위에 적어 둔다. 같은 가게면 새 모습으로 바꾼다. 내 가게 초대장은 적지 않는다.
export function rememberFriend(snap, code) {
  const f = friends();
  if (isMine(snap.s)) return;
  const old = f.list.find(e => e.sid === snap.s);
  const d = new Date();
  const next = {
    sid: snap.s, name: snap.n, lv: snap.l, code,
    got: `${d.getMonth() + 1}/${d.getDate()}`,
    gift: old?.gift || '', visits: old?.visits || 0,
    lastVisit: old?.lastVisit || '', pinned: old?.pinned === true,
  };
  const rest = f.list.filter(e => e.sid !== snap.s);
  const pinned = [next, ...rest].filter(e => e.pinned);
  const unpinned = [next, ...rest].filter(e => !e.pinned);
  f.list = [...pinned, ...unpinned].slice(0, MAX_FRIENDS);
  store();
}

function cleanAlley(sid) {
  const f = friends();
  const alley = alleyWeek();
  alley.visited = alley.visited.filter(id => id !== sid);
  f.alley = alley;
}

export function forgetFriend(sid) {
  const f = friends();
  f.list = f.list.filter(e => e.sid !== sid);
  cleanAlley(sid);
  store();
}

export function togglePinned(sid) {
  const f = friends();
  const entry = f.list.find(e => e.sid === sid);
  if (!entry) return null;
  if (entry.pinned === true) {
    entry.pinned = false;
    store();
    return false;
  }
  if (f.list.filter(e => e.pinned === true).length >= MAX_PINNED_FRIENDS) return null;
  entry.pinned = true;
  store();
  return true;
}

// ───── 구경하기 ─────

// 초대장의 가게 모습으로, 게임이 굴릴 수 있는 임시 가게를 만든다.
function shopFrom(snap) {
  const items = [...snap.i, ...snap.u, ...snap.h.map(([type, x]) => [type, x, WALL_ROW])];
  const custom = snap.c.map(([name, tier, px], i) => ({ id: `v${i + 1}`, name, tier, px: px.match(/.{16}/g) }));
  const stock = {};
  // 구경하는 동안 손님이 오가도록 그 가게 레벨에 맞는 메뉴를 넉넉히 채워 둔다.
  for (const r of SHOP_RECIPES[snap.t]) if (r.lv <= snap.l) stock[r.id] = 99;
  for (const c of custom) if (CUSTOM_TIERS[c.tier].lv <= snap.l) stock[c.id] = 99;
  const home = G.state;
  return {
    v: 1, started: true, type: snap.t, others: [], shopName: snap.n,
    coins: 0, xp: levelXp(snap.l), rows: snap.r, cols: snap.k, door: snap.d,
    items: items.map(([type, x, y, lv], i) => ({ id: i + 1, type, x, y, ...(type === 'stove' ? { lv, cook: null } : {}) })),
    nextId: items.length + 1,
    floor: [...snap.f], wall: snap.w, walls: [snap.w],
    inv: {}, stock,
    pets: snap.p.map(([species, name, hat, neck, body, face, back], i) => {
      const wear = {};
      for (const [slot, id] of Object.entries({ hat, neck, body, face, back })) if (id) wear[slot] = id;
      return { id: i + 1, species, name, love: 0, wear };
    }),
    nextPet: snap.p.length + 1, closet: [],
    custom, nextCustom: custom.length + 1,
    notes: [], tut: 4, sound: home.sound, music: home.music, song: home.song,
    stamps: 0, daily: null,
    stats: { sold: 0, cooked: 0, earned: 0, requests: 0, happy: 0 },
    ...(SHOP_TYPES[snap.t].pc && { pcStock: { snack: PC_STOCK_MAX, drink: PC_STOCK_MAX } }),
  };
}

export function startVisit(snap) {
  enterVisit(shopFrom(snap), { name: snap.n, sid: snap.s, mine: isMine(snap.s), snap });
  restockAll(); // 편의점이면 손님이 집어 갈 수 있게 진열대를 채워 둔다
}

// 내 가게로 돌아온다. 방문 선물을 받았으면 그 코인 수, 아니면 0.
// 선물은 가게마다 하루 한 번, 하루에 GIFTS_PER_DAY번까지. 내 가게가 아직 없으면 받지 않는다.
export function endVisit() {
  const visit = G.visit;
  if (!visit) return 0;
  leaveVisit();
  const f = friends(), day = today();
  const entry = f.list.find(e => e.sid === visit.sid);
  if (!visit.mine) {
    bump('alleyVisit', 1);
    if (entry) {
      entry.visits = (int(entry.visits) && entry.visits > 0 ? entry.visits : 0) + 1;
      entry.lastVisit = day;
    }
    const alley = alleyWeek();
    if (!alley.visited.includes(visit.sid)) alley.visited.push(visit.sid);
    f.alley = alley;
  }
  if (f.day !== day) { f.day = day; f.gifts = 0; }
  const gift = !visit.mine && G.state.started && entry && entry.gift !== day && f.gifts < GIFTS_PER_DAY;
  if (gift) {
    entry.gift = day;
    f.gifts++;
    G.state.coins += VISIT_GIFT;
    save();
  }
  store();
  return gift ? VISIT_GIFT : 0;
}

// ───── 최신 모습 공유 ─────

export const sharing = () => !!(G.home || G.state).share;

let pushed = null; // 마지막으로 서버에 보낸 모습(글). 같은 모습은 다시 보내지 않는다.
let pushing = false;

// 공유가 켜져 있고 가게 모습이 바뀌었으면 서버에 올린다.
// 돌려주는 값: 'ok', 'words'(이름에 욕설이 있어 못 올림), 'moved'(가게 번호를 새로 받음), 그 밖의 서버 답, 할 일이 없었거나 서버가 안 닿으면 null
export async function pushShop(keepalive = false) {
  const s = G.state;
  if (G.visit || G.edit || !s.started || !s.share || pushing) return null;
  const snap = makeSnapshot(), text = JSON.stringify(snap);
  if (text === pushed) return null;
  pushing = true;
  const result = await putShop(snap.s, s.skey, snap, keepalive);
  pushing = false;
  if (result === 'denied') {
    // 서버에 있는 같은 번호의 가게와 열쇠가 다르다(공유를 켜기 전의 백업으로 되돌렸을 때). 새 번호로 다시 시작한다.
    s.sid = randomKey().slice(0, 12);
    s.skey = randomKey();
    return 'moved';
  }
  if (result !== undefined) pushed = text; // 서버가 받지 않은 모습(욕설 등)도 같은 모습으로는 다시 묻지 않는다
  return result ?? null;
}

export function startSharing() {
  mine().share = true;
  pushed = null;
  return pushShop();
}

// 공유를 끄고 서버에 올려 둔 모습을 지운다. 서버에 닿지 않으면 끄지 않고 false.
export async function stopSharing() {
  const s = mine();
  const result = await deleteShop(s.sid, s.skey);
  if (result === undefined) return false;
  s.share = false;
  pushed = null;
  return true;
}

// 구경하러 갈 때: 서버에 더 새로운 모습이 있으면 그것을, 없거나 서버가 안 닿으면 가지고 있던 모습을 돌려준다.
// 운영자가 가려 둔 가게면 null.
export async function latestOf(snap) {
  const got = await getShop(snap.s);
  if (got?.hidden) return null;
  const fresh = got?.snap ? sanitize(got.snap) : null;
  return fresh && fresh.s === snap.s ? fresh : snap;
}

// ───── 차단과 신고 ─────

export const isBlocked = sid => friends().blocked.some(b => b.sid === sid);

// 차단한 가게는 다녀온 가게에서 빠지고, 초대장을 받아도 열리지 않는다.
export function block(sid, name) {
  const f = friends();
  if (!isBlocked(sid)) f.blocked.push({ sid, name });
  f.list = f.list.filter(e => e.sid !== sid);
  cleanAlley(sid);
  store();
}

export function unblock(sid) {
  const f = friends();
  f.blocked = f.blocked.filter(b => b.sid !== sid);
  store();
}

// 보고 있던 모습과 함께 신고한다. 서버가 받았으면 true.
export async function report(snap, reason) {
  return (await reportShop(snap.s, reason, myId(), snap)) === 'ok';
}
