// 오늘의 주문과 도장. 날마다 주문 세 가지가 오고, 하나 끝낼 때마다 도장 1개, 그날 것을 다 끝내면 1개 더 받는다.
// 도장은 도장 가게에서만 쓴다. 거기 물건(data.js에서 stamps가 붙은 옷과 가구)은 코인으로는 살 수 없다.
import { G, emit, bestLevel } from './game.js';
import { DAILY, DAILY_COUNT, WEEKLY, WEEKLY_COUNT, FURN, WEAR, TOP_LEVEL, FIRST_SHOP, dayKey } from './data.js';

// 날짜 글에서 그날의 주문 종류를 고른다. 같은 날에는 언제 열어도 같은 주문이 나온다.
function kindsFor(day, type) {
  let seed = 0;
  for (const ch of `${day}:${type}`) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const specific = Object.keys(DAILY).filter(kind => DAILY[kind].shop === type);
  const common = Object.keys(DAILY).filter(kind => !DAILY[kind].shop);
  const kinds = specific.length >= DAILY_COUNT ? specific : [...common, ...specific];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds.slice(0, DAILY_COUNT);
}

// 오늘의 주문 { day, goals: [{ kind, need, n }] }. 날짜가 바뀌었으면 새로 만든다. 목표 수는 만들 때의 레벨로 정해진다.
// 구경 중에도 내 가게(G.home)의 주문을 본다.
function makeGoals(day, type, lv, source = []) {
  const oldGoals = source.filter(goal => DAILY[goal.kind] && (!DAILY[goal.kind].shop || DAILY[goal.kind].shop === type));
  const generated = kindsFor(day, type);
  const kinds = [...oldGoals.map(goal => goal.kind), ...generated.filter(kind => !oldGoals.some(goal => goal.kind === kind))].slice(0, DAILY_COUNT);
  return kinds.map(kind => {
    const previous = oldGoals.find(goal => goal.kind === kind);
    return {
      kind,
      need: previous?.need ?? Math.round(DAILY[kind].base + DAILY[kind].perLv * lv),
      n: Number.isInteger(previous?.n) && previous.n >= 0 ? previous.n : 0,
    };
  });
}

// 오늘의 주문을 가게별로 따로 보관한다. 예전 앱이 읽는 s.daily.goals에는 분식용 목표만 남겨,
// 새 PC방 목표가 예전 앱에서 낯선 종류로 읽히지 않게 한다.
export function daily() {
  const s = G.home || G.state, day = dayKey(), type = s.type;
  const lv = Math.min(bestLevel(s), TOP_LEVEL);
  if (s.daily?.day !== day) {
    s.daily = { day, goals: makeGoals(day, FIRST_SHOP, lv), shops: {} };
  } else if (!s.daily.shops || typeof s.daily.shops !== 'object') {
    const legacy = Array.isArray(s.daily.goals) ? s.daily.goals : [];
    s.daily = { day, goals: makeGoals(day, FIRST_SHOP, lv, legacy), shops: {} };
  } else if (!Array.isArray(s.daily.goals)) {
    s.daily.goals = makeGoals(day, FIRST_SHOP, lv);
  }
  if (type === FIRST_SHOP) {
    // 분식 목표는 예전 앱도 읽는 s.daily.goals를 계속 원본으로 쓴다.
    s.daily.shops[type] = { shop: type, goals: s.daily.goals };
    return s.daily.shops[type];
  }
  if (!s.daily.shops[type] || !Array.isArray(s.daily.shops[type].goals)) {
    s.daily.shops[type] = { shop: type, goals: makeGoals(day, type, lv) };
  }
  return s.daily.shops[type];
}

export const goalText = goal => DAILY[goal.kind].text(goal.need);
export const goalDone = goal => goal.n >= goal.need;
export const weekKey = (d = new Date()) => {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const monday = new Date(date);
  monday.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return dayKey(monday);
};
export function weekly() {
  const s = G.home || G.state, week = weekKey();
  const kinds = Object.keys(WEEKLY).slice(0, WEEKLY_COUNT);
  const old = s.weekly?.week === week && Array.isArray(s.weekly.goals) ? s.weekly.goals : [];
  if (old.length !== kinds.length || kinds.some(kind => !old.some(goal => goal.kind === kind))) {
    s.weekly = {
      week,
      goals: kinds.map(kind => {
        const previous = old.find(goal => goal.kind === kind);
        return { kind, need: WEEKLY[kind].need, n: Number.isInteger(previous?.n) ? Math.min(previous.n, WEEKLY[kind].need) : 0 };
      }),
    };
  }
  return s.weekly;
}
export const weeklyText = goal => WEEKLY[goal.kind].text(goal.need);
export const weeklyDone = goal => goal.n >= goal.need;

// 게임에서 일이 일어날 때마다 부른다(game.js). 그 종류의 주문이 있으면 채우고, 다 채웠으면 도장을 준다.
// 구경 중이거나 아직 가게를 열지 않았으면 세지 않는다.
export function bump(kind, n = 1) {
  const s = G.state;
  if (G.visit || !s.started) return;

  const d = daily(), goal = d.goals.find(g => g.kind === kind);
  if (goal && !goalDone(goal)) {
    goal.n = Math.min(goal.need, goal.n + n);
    if (goalDone(goal)) {
      const all = d.goals.every(goalDone);
      s.stamps += all ? 2 : 1;
      emit('daily', { goal, all });
    }
  }

  const w = weekly(), weeklyGoal = w.goals.find(g => g.kind === kind);
  if (weeklyGoal && !weeklyDone(weeklyGoal)) {
    weeklyGoal.n = Math.min(weeklyGoal.need, weeklyGoal.n + n);
    if (weeklyDone(weeklyGoal)) {
      s.stamps++;
      emit('weekly', { goal: weeklyGoal });
    }
  }
}

// 도장 가게에 있는 것들: [{ id, name, cost, kind: 'wear' | 'furn', owned }]
export function stampShop() {
  const s = G.state;
  return [
    ...Object.entries(WEAR).filter(([, w]) => w.stamps).map(([id, w]) =>
      ({ id, name: w.name, cost: w.stamps, kind: 'wear', owned: s.closet.includes(id) })),
    ...Object.entries(FURN).filter(([, f]) => f.stamps).map(([id, f]) =>
      ({ id, name: f.name, cost: f.stamps, kind: 'furn', owned: false })),
  ];
}

// 도장으로 받는다. 옷은 옷장에, 가구는 보관함에 들어간다(꾸미기에서 꺼내 놓는다). 받았으면 true.
export function buyWithStamps(id) {
  const s = G.state, item = stampShop().find(i => i.id === id);
  if (!item || item.owned) return false;
  if (s.stamps < item.cost) { emit('toast', '도장이 모자라요'); return false; }
  s.stamps -= item.cost;
  if (item.kind === 'wear') s.closet.push(id);
  else s.inv[id] = (s.inv[id] || 0) + 1;
  return true;
}
