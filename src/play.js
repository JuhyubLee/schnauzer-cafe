// 동물 친구와 놀기: 공 던지기, 낚싯대, 재주 가르치기. 그리고 친구가 스스로 하는 일: 재주 보여 주기, 가구 쓰기.
// 노는 동안의 모습은 G.world.play에 있고 저장하지 않는다. 노는 친구(play.pet)만 서빙을 쉬고, 가게는 그대로 돌아간다.
//   { kind: 'ball' | 'wand' | 'train', pet: 친구 id, home: 공을 물어 올 칸, toy: 던진 공이나 드리운 낚싯대, trick, phase, t }
import {
  G, emit, save, petById, itemById, findPath, nearestFree, blockGrid, stepAlong, addLove, rejoice, josa, PET_SPEED,
} from './game.js';
import {
  FURN, PETS, TRICKS, PLAY_LOVE, PLAYS_PER_DAY, TRAINS_PER_DAY, SHOW_EVERY, SHOW_CALM, MEAL_LOVE, bondOf, dayKey, widthOf,
} from './data.js';
import { bump } from './daily.js';

const THROW_TIME = 0.55; // 공이 날아가는 시간(초)
const STALK_TIME = 0.6; // 고양이가 노리는 시간(초)
const POUNCE_TIME = 0.45; // 덮치는 시간(초)
const CUE_TIME = 1.2; // 느낌표가 떠 있는 시간(초)
export const TRICK_TIME = 1.8; // 재주 하나를 보여 주는 시간(초)

const rand = n => Math.floor(Math.random() * n);
const fail = msg => { emit('toast', msg); return false; };
const body = id => G.world.pets.find(p => p.id === id);
const today = v => (v?.day === dayKey() ? v.n : 0);
export const playedToday = pet => today(pet.play);
export const trainedToday = pet => today(pet.train);
export const learned = (pet, trick) => (pet.tricks?.[trick] || 0) >= TRICKS[trick].need;
const learnedAll = pet => Object.keys(TRICKS).filter(id => learned(pet, id));
export const toyOf = pet => (PETS[pet.species].cat ? 'wand' : 'ball');
export const playing = p => G.world.play?.pet === p.id;

// 놀기 시작. kind가 'train'이면 trick을 가르친다. 시작했으면 true.
export function startPlay(petId, kind, trick = null) {
  const pet = petById(petId), p = body(petId), w = G.world;
  if (G.visit || G.edit) return false;
  if (!p) return fail(`${josa(pet.name, '은', '는')} 지금 다른 가게를 맡고 있어요`);
  if (p.state === 'bath') return fail(`${josa(pet.name, '은', '는')} 지금 씻는 중이에요`);
  if (kind === 'train') {
    if (bondOf(pet.love) < TRICKS[trick].bond) return fail('조금 더 친해지면 가르칠 수 있어요');
    if (trainedToday(pet) >= TRAINS_PER_DAY) return fail(`${josa(pet.name, '은', '는')} 오늘 연습을 많이 했어요. 내일 또 해요`);
  }
  for (const c of w.customers) if (c.claim === petId) c.claim = null; // 챙기러 가던 손님은 다른 친구에게 맡긴다
  const home = nearestFree(Math.floor((G.state.cols - 1) / 2), G.state.rows - 1);
  w.play = { kind, pet: petId, trick, home, toy: null, phase: 'wait', t: 1 + Math.random(), done: 0 };
  Object.assign(p, { state: 'play', target: null, fill: null, goUse: null, errand: null, carry: null, act: null, meet: null, eat: null, host: null, on: false, sat: false, path: findPath(Math.round(p.x), Math.round(p.y), (x, y) => x === home.x && y === home.y) || [] });
  emit('play', { step: 'start' });
  return true;
}

export function endPlay() {
  const play = G.world.play;
  if (!play) return;
  G.world.play = null;
  const p = body(play.pet);
  if (p) Object.assign(p, { state: 'idle', path: [], act: null, t: 1 });
  save();
}

// 노는 동안 위쪽에 띄우는 안내
export function playHint() {
  const { kind, pet: id, trick, toy } = G.world.play, pet = petById(id);
  if (kind === 'train') return `느낌표가 뜨면 바로 눌러요 · ${TRICKS[trick].name} ${pet.tricks?.[trick] || 0}/${TRICKS[trick].need}`;
  const left = PLAYS_PER_DAY - playedToday(pet);
  const more = left > 0 ? ` · 오늘 친밀도 ${left}번 더` : '';
  if (kind === 'wand') return `바닥을 누르면 그곳에 낚싯대를 흔들어요${more}`;
  return toy ? `${josa(pet.name, '이', '가')} 공을 쫓아가요!` : `바닥을 누르면 공을 던져요${more}`;
}

// 노는 동안 가게 바닥을 누른 곳. 가구가 있는 칸이면 친구가 갈 수 있는 가장 가까운 칸으로 한다.
export function playAt(x, y) {
  const play = G.world.play, p = body(play.pet);
  if (play.kind === 'train') return cueTap(play, p);
  if (play.toy) return false;
  const grid = blockGrid(), C = G.state.cols, from = [Math.round(p.x), Math.round(p.y)];
  const cells = [];
  for (let ty = 0; ty < G.state.rows; ty++) for (let tx = 0; tx < C; tx++) if (!grid[ty * C + tx]) cells.push({ x: tx, y: ty, d: Math.hypot(tx - x, ty - y) });
  cells.sort((a, b) => a.d - b.d);
  for (const cell of cells) {
    const path = findPath(...from, (tx, ty) => tx === cell.x && ty === cell.y, grid);
    if (!path) continue;
    play.toy = play.kind === 'ball'
      ? { state: 'air', t: 0, from: { x: play.home.x, y: G.state.rows }, x: cell.x, y: cell.y }
      : { state: 'stalk', t: STALK_TIME, x: cell.x, y: cell.y };
    if (Math.abs(cell.x - p.x) > 0.1) p.dir = cell.x > p.x ? 1 : -1;
    p.path = path;
    p.joy = 0;
    emit('play', { step: 'throw' });
    return true;
  }
  return false;
}

// 놀이 한 판을 마쳤다. 하루 몇 번까지는 친밀도가 오른다.
function finishRound(p) {
  const pet = petById(p.id), n = playedToday(pet), counts = n < PLAYS_PER_DAY;
  G.world.play.toy = null;
  G.world.play.done++;
  G.world.floats.push({ kind: 'heart', x: p.x, y: p.y - 0.4, t: 0 });
  rejoice(p, 1.2);
  p.boost = Math.max(p.boost, 10);
  if (counts) {
    pet.play = { day: dayKey(), n: n + 1 };
    addLove(pet, PLAY_LOVE);
  }
  emit('play', { step: 'done', pet, last: counts && n + 1 === PLAYS_PER_DAY });
}

// ── 재주 가르치기: 잠깐 기다리면(wait) 느낌표가 뜨고(cue), 그때 누르면 친구가 재주를 해낸다(show) ──
function cueTap(play, p) {
  if (play.phase === 'show' || p.path.length) return false;
  if (play.phase === 'wait') {
    play.t = 1 + Math.random() * 1.2;
    emit('play', { step: 'early' });
    return false;
  }
  const pet = petById(p.id), { trick } = play;
  pet.tricks = { ...pet.tricks, [trick]: (pet.tricks?.[trick] || 0) + 1 };
  pet.train = { day: dayKey(), n: trainedToday(pet) + 1 };
  play.phase = 'show';
  play.t = TRICK_TIME;
  doTrick(p, trick);
  emit('play', { step: 'good', pet, trick, learned: learned(pet, trick) });
  return true;
}

function doTrick(p, trick) {
  p.act = { kind: 'trick', trick, t: TRICK_TIME, len: TRICK_TIME };
  if (trick === 'spin') p.spin = 1.2;
  G.world.floats.push({ kind: 'heart', x: p.x, y: p.y - 0.4, t: 0 });
}

// 배운 재주를 지금 해 보인다(친구 창의 '해 보기').
export function performTrick(petId, trick) {
  const p = body(petId);
  if (!p || G.edit || G.visit || p.state === 'bath' || !learned(petById(petId), trick)) return false;
  if (!['serve', 'errand', 'fill'].includes(p.state)) Object.assign(p, { state: 'idle', path: [], goUse: null, host: null, on: false, sat: false, t: 1 });
  doTrick(p, trick);
  emit('play', { step: 'show' });
  return true;
}

// 노는 친구를 dt만큼 움직인다(game.js의 updatePet이 부른다).
export function updatePlay(p, dt) {
  const play = G.world.play, { toy } = play, run = PET_SPEED * 1.7;
  if (p.act && (p.act.t -= dt) <= 0) p.act = null;
  if (play.kind === 'train') {
    if (!stepAlong(p, run, dt)) return;
    if ((play.t -= dt) > 0) return;
    if (play.phase === 'wait') { play.phase = 'cue'; play.t = CUE_TIME; emit('play', { step: 'cue' }); return; }
    if (play.phase === 'cue') emit('play', { step: 'late' });
    const pet = petById(p.id);
    if (play.phase === 'show' && (learned(pet, play.trick) || trainedToday(pet) >= TRAINS_PER_DAY)) { endPlay(); return; }
    play.phase = 'wait';
    play.t = 0.8 + Math.random() * 1.6;
    return;
  }
  if (!toy) {
    if (play.kind === 'ball' || p.path.length) stepAlong(p, run, dt);
    if (!p.path.length) p.wag = Math.max(p.wag, 0.3); // 다음 차례를 기다리며 꼬리를 흔든다
    return;
  }
  if (play.kind === 'ball') {
    if (toy.state === 'air' && (toy.t += dt) >= THROW_TIME) { toy.state = 'ground'; emit('play', { step: 'land' }); }
    if (!stepAlong(p, run, dt) || toy.state === 'air') return;
    if (toy.state === 'ground') {
      toy.state = 'mouth';
      const { home } = play;
      p.path = findPath(Math.round(p.x), Math.round(p.y), (x, y) => x === home.x && y === home.y) || [];
      emit('play', { step: 'catch' });
      return;
    }
    finishRound(p);
    return;
  }
  // 낚싯대: 몸을 낮춰 노리다가(stalk) 달려가서(dash) 덮친다(pounce)
  if (toy.state === 'stalk') { if ((toy.t -= dt) <= 0) toy.state = 'dash'; return; }
  if (toy.state === 'dash') {
    if (stepAlong(p, run * 1.25, dt)) { toy.state = 'pounce'; toy.t = POUNCE_TIME; emit('play', { step: 'catch' }); }
    return;
  }
  if ((toy.t -= dt) <= 0) finishRound(p);
}
// 공이 날아간 정도(0~1)와 고양이가 덮치는 정도(0~1). 그림에 쓴다.
export const throwRatio = toy => Math.min(1, toy.t / THROW_TIME);
export const pounceRatio = toy => 1 - Math.max(0, toy.t) / POUNCE_TIME;

// ───── 친구가 스스로 하는 일 ─────

// 가게에 있는 손님에게 배운 재주를 보여 준다. 기다리던 손님은 조금 더 기다려 주고, 재주 값을 받는다. 보여 줬으면 true.
const WATCHING = ['wait', 'rest', 'eat', 'pick', 'queue', 'pay', 'pc_wait', 'pc_use', 'bath'];
const IMPATIENT = ['wait', 'queue', 'pay', 'pc_wait'];
export function showOff(p) {
  const w = G.world, s = G.state, pet = petById(p.id), tricks = learnedAll(pet);
  if (G.visit || w.showCd > 0 || !tricks.length) return false;
  const crowd = w.customers.filter(c => WATCHING.includes(c.state) && c.friend == null);
  if (!crowd.length) return false;
  w.showCd = SHOW_EVERY;
  doTrick(p, tricks[rand(tricks.length)]);
  const near = crowd[0];
  if (Math.abs(near.x - p.x) > 0.1) p.dir = near.x > p.x ? 1 : -1;
  for (const c of crowd) {
    if (IMPATIENT.includes(c.state)) c.t = Math.max(0, c.t - SHOW_CALM);
    w.floats.push({ kind: 'heart', x: c.x, y: c.y - 0.6, t: -0.3 });
  }
  const coins = 1 + tricks.length;
  s.coins += coins;
  s.stats.earned += coins;
  bump('earn', coins);
  w.floats.push({ kind: 'coin', n: coins, x: p.x, y: p.y - 0.8, t: -0.6 });
  emit('sale');
  return true;
}

// 친구가 쓰는 가구(FURN의 use)로 간다. 갔으면 true. 그 앞(밥그릇은 그 칸)에 닿으면 startUse가 이어받는다.
const suits = (pet, f) => f.use && (!f.who || (f.who === 'cat') === !!PETS[pet.species].cat);
export function goUse(p) {
  const w = G.world, pet = petById(p.id);
  const free = G.state.items.filter(i => suits(pet, FURN[i.type]) && !w.pets.some(q => q !== p && ((q.state === 'use' && q.use === i.id) || q.goUse === i.id)));
  if (!free.length) return false;
  const it = free[rand(free.length)], f = FURN[it.type], grid = blockGrid(), C = G.state.cols;
  const beside = (x, y) => !grid[y * C + x] && ((x >= it.x && x < it.x + widthOf(it.type) && Math.abs(y - it.y) === 1) || (y === it.y && (x === it.x - 1 || x === it.x + widthOf(it.type))));
  const path = findPath(Math.round(p.x), Math.round(p.y), f.block ? beside : (x, y) => x === it.x && y === it.y, grid);
  if (!path) return false;
  Object.assign(p, { state: 'walk', path, goUse: it.id });
  return true;
}
export function startUse(p) {
  const it = itemById(p.goUse), f = it && FURN[it.type];
  p.goUse = null;
  if (!f) return;
  const long = f.use === 'in' || f.use === 'top';
  Object.assign(p, { state: 'use', use: it.id, t: long ? 10 + Math.random() * 10 : 4 + Math.random() * 3 });
  if (it.x !== Math.round(p.x)) p.dir = it.x > p.x ? 1 : -1;
  const pet = petById(p.id);
  if (f.use === 'eat' && !G.visit && pet.meal !== dayKey()) {
    pet.meal = dayKey();
    addLove(pet, MEAL_LOVE);
    G.world.floats.push({ kind: 'heart', x: p.x, y: p.y - 0.4, t: -0.5 });
  }
}

// 친구가 그려지는 곳(칸). 개집 안이나 캣타워 위, 카페 손님의 무릎에 있으면 서 있는 칸과 다르다. using: 쓰고 있는 가구, up: 바닥에서 올라간 높이(px)
export function petSpot(p) {
  const host = p.sat && p.on && G.world.customers.find(c => c.id === p.host);
  if (host) return { x: host.x, y: host.y, up: 4, using: null };
  const it = p.state === 'use' && itemById(p.use), use = it && FURN[it.type].use;
  if (!use) return { x: p.x, y: p.y, up: 0, using: null };
  if (use === 'in') return { x: it.x, y: it.y, up: 0, using: it };
  if (use === 'top') return { x: it.x - 0.1, y: it.y, up: 15, using: it };
  if (use === 'swim') return { x: it.x + 0.5, y: it.y, up: 3, using: it };
  return { x: p.x, y: p.y, up: 0, using: it };
}
// 장난감 상자를 가게에서 누르면 같이 놀 친구: 지금 가게에 있는(씻고 있지 않은) 첫 친구
export const playmate = () => G.world.pets.find(p => p.state !== 'bath')?.id ?? null;
