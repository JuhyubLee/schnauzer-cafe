// 옷가게(3호점, 2.7.0)의 옷 그림: 손님 열두 명이 산 옷을 모양 그대로 입은 모습, 강아지 옷, 옷걸이에 걸린 옷, 옷을 입힌 마네킹. sprites.js가 atlas에 넣는다.
// 옷 한 벌(it)은 { shape 모양(data.js의 GARMENTS), tint 색(TINTS의 이름), pattern 무늬, print 가슴의 그림 }이다. 직접 그린 옷(dye)은 tint 대신 color(#rrggbb)를 적는다.
// 글자: v V 옷과 그늘, d D 둘째 색(한복 치마, 원피스 허리), i 고름과 대님, f 가슴의 그림, F 무늬, 1 2 E 모자와 그늘과 띠, S 양말, Q W 손수건·에코백과 그늘. 나머지는 손님 그림과 같다.
import { TINTS, HANBOK_SKIRT, GOWN_LOOKS } from './data.js';
import { PEOPLE, LEGS, SIDE_BODY, backHead, darker, raised, viewOf } from './sprites-people.js';

const EMPTY = '................';
const WHITE = '#fff7ea', RED = '#e2432c', NAVY = '#4f6296';
const colorsOf = ({ tint, color }) => (tint ? TINTS[tint].slice(1) : [color, darker(color)]);
const skirtOf = it => TINTS[it.shape === 'hanbok' ? HANBOK_SKIRT[it.tint] : it.tint === 'cream' ? 'pink' : 'cream'].slice(1); // 한복의 치마, 원피스의 허리
const ribbonOf = it => (it.tint === 'red' || HANBOK_SKIRT[it.tint] === 'red' ? NAVY : RED);

// 윗옷 다섯 줄(어깨, 가슴, 가운데, 손, 밑단)과, 긴 옷이면 다리를 덮는 줄(low). feet: 그 아래에 보이는 것(skirt 치마 다리, hem 고무신 코, flat 신발)
// 꼬마는 윗몸이 한 줄 짧아서 가운데 줄을 뺀다.
const SHAPES = {
  tee: {
    front: ['....vvvssvvv....', '...vvvvvvvvvv...', '...svvvvvvvvs...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    back: ['....vvvvvvvv....', '...vvvvvvvvvv...', '...svvvvvvvvs...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    side: ['.....vvvvvv.....', '....vvvVVvvv....', '....vvvssvvv....', '....vvvssvvv....', '.....VVVVVV.....'],
  },
  vest: { // 니트 조끼: 흰 셔츠의 소매와 깃, 꽈배기 무늬, 고무단
    front: ['....vvwwwwvv....', '...wvVvwwvVvw...', '...wvVvvvvVvw...', '...svVvvvvVvs...', '....VvVvVvVv....'],
    back: ['....vvvwwvvv....', '...wvvvvvvvvw...', '...wvvvvvvvvw...', '...svvvvvvvvs...', '....VvVvVvVv....'],
    side: ['.....vvvvww.....', '....vVvwwvVv....', '....vVvwwvVv....', '....vVvssvVv....', '.....VvVvVv.....'],
  },
  coat: { // 무릎까지 오는 코트: 깃, 단추, 허리띠
    front: ['....VVwwwwVV....', '...vvVVwwVVvv...', '...vvvVVVVvvv...', '...vvvvvyvvvv...', '...sVVVVVVVVs...'],
    back: ['....VVVVVVVV....', '...vvvvvvvvvv...', '...vvvvvvvvvv...', '...vvvvvvvvvv...', '...sVVVVVVVVs...'],
    side: ['.....VVVVww.....', '....vvvVVvVV....', '....vvvVVvvy....', '....vvvVVvvv....', '....VVVssVVV....'],
    low: { front: ['....vvvvvyvv....', '....vvvvvVvv....'], back: ['....vvvvvvvv....', '....vvvVVvvv....'], side: ['....vvvvvvvv....', '....vvvvvvvv....'] },
  },
  dress: { // 봉긋한 소매, 허리 리본, 퍼지는 치마
    front: ['....vvssssvv....', '..vvvvvvvvvvvv..', '...svvvvvvvvs...', '...sdddddddds...', '....vvvvvvvv....'],
    back: ['....vvvssvvv....', '..vvvvvvvvvvvv..', '...svvvvvvvvs...', '...sdddDDddds...', '....vvvddvvv....'],
    side: ['.....vvvvss.....', '....vvVVvvvv....', '.....vvssvvv....', '.....ddssddd....', '....vvvvvvvv....'],
    low: { front: ['...vvVvvvvVvv...', '..vvVvvvvvvVvv..'], back: ['...vvVvvvvVvv...', '..vvVvvvvvvVvv..'], side: ['...vvVvvvvVvv...', '..vvVvvvvvvVvv..'] }, feet: 'skirt',
  },
  chima: { // 치마 한복: 흰 동정, 고름, 바닥까지 퍼지는 치마
    front: ['....vvwsswvv....', '..vvvvvwwvvvvv..', '..vvvvviivvvvv..', '..wwdddiidddww..', '...ddDdiddDdd...'],
    back: ['....vvwwwwvv....', '..vvvvvvvvvvvv..', '..vvvvvvvvvvvv..', '..wwddddddddww..', '...ddDddddDdd...'],
    side: ['.....vvvvws.....', '....vvVVvvvv....', '...vvVVVVviv....', '....ddwwddid....', '...ddDddddDdd...'],
    low: { front: ['..dddDddddDddd..', '.dddDddddddDddd.', '.DDDDDDDDDDDDDD.'], back: ['..dddDddddDddd..', '.dddDddddddDddd.', '.DDDDDDDDDDDDDD.'], side: ['..dddDddddDddd..', '.dddDddddddDddd.', '.DDDDDDDDDDDDDD.'] }, feet: 'hem',
  },
  baji: { // 바지 한복: 저고리와 통 넓은 바지, 대님
    front: ['....vvwsswvv....', '..vvvvvwwvvvvv..', '..vvvvviivvvvv..', '..wwvvviivvvww..', '....VVViVVVV....'],
    back: ['....vvwwwwvv....', '..vvvvvvvvvvvv..', '..vvvvvvvvvvvv..', '..wwvvvvvvvvww..', '....VVVVVVVV....'],
    side: ['.....vvvvws.....', '....vvVVvvvv....', '...vvVVVVviv....', '....vvwwvviv....', '.....VVVVVV.....'],
    low: { front: ['...dddddddddd...', '...dddd..dddd...', '....iii..iii....'], back: ['...dddddddddd...', '...dddd..dddd...', '....iii..iii....'], side: ['....dddddddd....', '....ddd..ddd....', '....iii..iii....'] }, feet: 'flat',
  },
  overall: { // 멜빵바지: 흰 티 위에 가슴판과 멜빵
    front: ['....vwwsswwv....', '...wvwwwwwwvw...', '...wvvvvvvvvw...', '...svvvyyvvvs...', '....vvvvvvvv....'],
    back: ['....wvwwwwvw....', '...wwvwwwwvww...', '...wwvvvvvvww...', '...svvvvvvvvs...', '....vvvvvvvv....'],
    side: ['.....wvvwww.....', '....wwvwwvww....', '....vvvwwvvv....', '....vvvssvvv....', '.....vvvvvv.....'],
  },
};
// 산 모자. 위의 네 줄에 쓰고, 밀짚모자(straw)는 한 줄 내려 쓴다. 야구 모자(cap)만 세 줄이다.
const HATS = {
  cap: { at: 1, front: ['.....111111.....', '....11111111....', '...2222222222...'], side: ['.....111111.....', '....11111111....', '...11111122222..'] },
  beret: { at: 0, front: ['......1111......', '....11111111....', '...1111111112...', '...2222222222...'], side: ['......1111......', '....11111111....', '...1111111111...', '...2222222222...'] },
  straw: { at: 1, front: ['.....111111.....', '....11111111....', '....EEEEEEEE....', '.11111111111111.'], side: ['.....111111.....', '....11111111....', '....EEEEEEEE....', '.11111111111111.'] },
};
const BARE = { front: '...hhsssssshh...', back: '...hhhhhhhhhh...', side: '...hhhhhhhsss...' }; // 쓰고 있던 모자를 벗으면 보이는 머리카락
// 직접 그린 옷: 지금 입은 윗옷의 무늬와 덧옷(그 사람만의 색)을 그 옷의 색으로 덮는다. 긴 머리는 그대로 둔다.
const plain = body => body.map(r => r.replace(/[xzq]/g, 'v').replace(/[XZ]/g, 'V'));

// 무늬: 옷감(v)의 칸 가운데 어디를 무늬 색(F)으로 바꾸는지
const PATTERNS = { stripe: (x, y) => y % 2 === 1, dot: (x, y) => (x + 2 * y) % 4 === 0, check: (x, y) => ((x >> 1) + y) % 2 === 0 };
const patterned = (rows, kind) => (PATTERNS[kind] ? rows.map((r, y) => [...r].map((ch, x) => (ch === 'v' && PATTERNS[kind](x, y) ? 'F' : ch)).join('')) : [...rows]); // 언제나 새 배열을 준다(이 위에 더 그린다)
const patternColor = tint => (tint === 'cream' ? TINTS.pink[1] : WHITE);
// 가슴의 그림(4×3)과, 강아지 옷의 작은 그림(3×2)
const PRINTS = { heart: ['f..f', 'ffff', '.ff.'], star: ['.ff.', 'ffff', 'f..f'], paw: ['f..f', '.ff.', 'ffff'], flower: ['.ff.', 'fyyf', '.ff.'] };
const SMALL = { heart: ['f.f', '.f.'], star: ['.f.', 'fff'], paw: ['f.f', 'fff'], flower: ['fyf', '.f.'] };
const printColor = (print, tint) => ({
  heart: tint === 'red' ? WHITE : RED, star: tint === 'yellow' ? RED : '#ffd34d', paw: ['brown', 'navy', 'black'].includes(tint) ? WHITE : '#6b4329', flower: tint === 'cream' ? TINTS.pink[2] : WHITE,
}[print]);
// rows의 y번 줄 x번 칸부터 chars를 덧그린다('.'은 그대로 둔다)
const lay = (rows, y, x, chars) => { if (rows[y]) rows[y] = [...rows[y]].map((ch, i) => { const over = chars[i - x]; return over && over !== '.' ? over : ch; }).join(''); };

// 옷 한 벌의 색
function palOf(it) {
  const [v, V] = colorsOf(it), [d, D] = it.tint ? skirtOf(it) : [v, V];
  return { v, V, d, D, i: ribbonOf(it), y: it.tint === 'yellow' ? '#a87a10' : '#ffd34d', F: patternColor(it.tint), ...(it.print && { f: printColor(it.print, it.tint) }) };
}

// look번 손님이 산 옷을 입고 pose를 한 그림 { rows, pal }. 자세는 sprites-people.js와 같고, 앞을 보고 두 팔을 든 'cheer'가 더 있다.
// it: 산 옷, hat·shoes: 거울 앞에서 더 권한 모자(옷과 같은 모양)와 구두(색 이름), hole: 옷에 난 구멍, patch: 덧댄 하트
export function dressed(look, pose, { it, hat, shoes, hole, patch }) {
  const p = PEOPLE[look], [view, move] = viewOf(pose), kid = p.legs === 'kid', at = view === 'side' ? 'side' : 'front';
  const own = view === 'side' ? p.sideBody || SIDE_BODY : view === 'back' ? p.back || p.body : p.body;
  const shape = SHAPES[it?.shape === 'hanbok' ? (GOWN_LOOKS.includes(look) ? 'chima' : 'baji') : it?.shape], cap = it?.shape === 'cap' ? it : hat;
  const pal = { J: darker(p.pal.j), ...p.pal }, head = [...(view === 'side' ? p.side : view === 'back' ? backHead(p) : p.head)];
  let body = [...own];
  if (cap) {
    const art = HATS[cap.shape];
    if (p.hat) head[4] = BARE[view];
    art[at].forEach((r, y) => { head[art.at + y] = r; });
    [pal[1], pal[2]] = colorsOf(cap);
    pal.E = RED;
    if (cap.shape === 'cap' && view === 'front') lay(head, 2, 7, 'ww');
  }
  const kind = kid ? 'kid' : shape?.feet === 'skirt' ? 'skirt' : ['jeans', 'overall'].includes(it?.shape) ? 'pants' : p.legs || 'pants';
  let legs = [...LEGS[kind][view === 'side' ? pose : move === 'cheer' ? 'a' : move]];
  const tall = legs.length;
  if (it?.shape === 'jeans' || it?.shape === 'overall') [pal.j, pal.J] = colorsOf(it);
  if (it?.shape === 'dye') { body = plain(body); [pal.v, pal.V] = colorsOf(it); }
  if (shape) {
    Object.assign(pal, palOf(it));
    body = patterned(kid ? shape[view].filter((_, y) => y !== 2) : shape[view], it.pattern);
    if (it.print && view === 'front') PRINTS[it.print].forEach((r, y) => lay(body, (kid ? 0 : 1) + y, 6, r));
    // 긴 머리는 옷 위로 내려온다
    own.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'h' || ch === 'H') lay(body, y, x, ch); }));
    if (shape.low) {
      const low = patterned(kid ? shape.low[view].slice(1) : shape.low[view], it.pattern);
      low.forEach((r, y) => { legs[y] = r; });
      if (shape.feet === 'hem') legs[low.length] = '....KK....KK....';
      if (shape.feet === 'flat') legs[low.length] = '....KKK..KKK....';
      while (legs.length < tall) legs.push(EMPTY);
      legs = [...legs.slice(0, tall - 1), EMPTY];
      if (shape.feet === 'hem') pal.K = '#e07a78'; // 꽃신
    }
  }
  // 신발 바로 위: 청바지는 밑단을 접고, 양말은 바지 아래로 보인다(맨다리면 다리 전체)
  const cuff = it?.shape === 'jeans' ? 'w' : it?.shape === 'socks' ? 'S' : null;
  if (cuff) {
    for (let y = 1; y < legs.length; y++) for (let x = 0; x < 16; x++) {
      if (cuff === 'S' && legs[y][x] === 's') lay(legs, y, x, 'S');
      else if (legs[y][x] === 'K' && legs[y - 1][x] === 'j') lay(legs, y - 1, x, cuff);
    }
    if (cuff === 'S') [pal.S] = colorsOf(it);
  }
  if (shoes) [pal.K] = colorsOf({ tint: shoes });
  let rows = [...head, ...body, ...legs];
  if (move === 'cheer') rows = raised(rows, { tee: 's', dress: 's', vest: 'w', overall: 'w' }[it?.shape]); // 짧은 소매는 맨팔, 속에 입은 흰 셔츠는 흰 소매
  const neck = head.length;
  if (it?.shape === 'hanky' || it?.shape === 'tote') [pal.Q, pal.W] = colorsOf(it);
  if (it?.shape === 'hanky') {
    if (view === 'side') { lay(rows, neck, 5, 'QQQQQQ'); lay(rows, neck + 1, 9, 'QQQ'); }
    else { lay(rows, neck, 4, 'QQQQQQQQ'); if (view === 'back') lay(rows, neck + 1, 6, 'QWWQ'); else { lay(rows, neck + 1, 5, 'QwQQwQ'); lay(rows, neck + 2, 7, 'QQ'); } }
  }
  if (it?.shape === 'tote') { // 어깨에 멘 에코백
    const [strap, x] = view === 'side' ? [[7, 7], 5] : view === 'back' ? [[4, 3], 1] : [[11, 12], 11];
    strap.forEach((sx, y) => lay(rows, neck + y, sx, 'b'));
    ['bQQb', 'QQQQ', 'QnnQ', 'WWWW'].forEach((r, y) => lay(rows, neck + 2 + y, x, r));
  }
  if (view === 'front') {
    if (hole) ['ees', 'ese', '.ee'].forEach((r, y) => lay(rows, neck + 1 + y, 8, r));
    if (patch) ['wrwrw', 'wrrrw', 'wwrww'].forEach((r, y) => lay(rows, neck + 1 + y, 7, r));
  }
  return { rows, pal };
}

// ───── 강아지 옷 ─────

// 동물 그림(16×11)의 맨 아래 다섯 줄, 몸 안쪽만 칠한다. 모자와 손수건은 우리 친구의 것(wear_hat_cap, wear_neck_scarf)을 물들여 쓴다(sprites.js).
const PET_SHAPES = {
  tee: ['..vvvv..........', '.vvvvv..........', '.vvvvvv.........', '.vvvvvv.........', '.VVVVVVVV.......'],
  vest: ['..vVvV..........', '.vVvVv..........', '.vVvVvV.........', '.vVvVvV.........', '.VvVvVvVv.......'],
  dress: ['..vvvv..........', '.vvvvv..........', '.dddddd.........', '.vvVvvV.........', '.vVvvVvvV.......'],
  coat: ['..vvvV..........', '.vvvvV..........', '.vvvvyV.........', '.VVVVVV.........', '.vvvvyvvv.......'],
  hanbok: ['..vvvw..........', '.vvvvi..........', '.dddddi.........', '.dDddDd.........', '.dDddDddD.......'],
  overall: ['..wvww..........', '.wwvww..........', '.vvvvyv.........', '.vvvvvv.........', '.vvvvvvvv.......'],
};
export const petDress = it => {
  let rows = patterned(PET_SHAPES[it.shape], it.pattern);
  if (it.print) SMALL[it.print].forEach((r, y) => lay(rows, 2 + y, 2, r));
  // 털과 같은 색의 옷도 보이게, 앞 끝과 밑단을 진한 색(E)으로 두른다.
  rows = rows.map((r, y) => [...r].map((ch, x) => (ch !== '.' && (y === rows.length - 1 || r[x + 1] === '.') ? 'E' : ch)).join(''));
  return { rows: [...Array(6).fill(EMPTY), ...rows], pal: { ...palOf(it), E: darker(colorsOf(it)[1]) } };
};

// ───── 옷걸이와 마네킹 ─────

// 옷걸이 빈 틀. 만들어 둔 옷이 네 벌까지 걸리고(HANG_AT), 모자·양말·손수건·에코백은 아래 선반에 세 개까지 놓인다(FOLD_AT).
export const RACK = [
  EMPTY, '.GGGGGGGGGGGGGG.', ...Array(9).fill('.G............G.'), '.GGGGGGGGGGGGGG.', '.G............G.', '.G............G.', '.GGGGGGGGGGGGGG.', '.K............K.', EMPTY,
];
const HANG_AT = [2, 5, 8, 11], FOLD_AT = [2, 6, 10];
const HANG = { // 1 2 옷과 그늘, 3 4 치마나 허리, 5 고름
  tee: ['1w1', '111', '111', '222'], vest: ['1.1', '121', '121', '222'], dress: ['1.1', '111', '333', '111', '121', '111', '222'], coat: ['2w2', '121', '121', '222', '121', '121', '222'],
  hanbok: ['1w1', '151', '333', '343', '333', '343', '444'], jeans: ['222', '111', '1.1', '1.1', '1.1', 'w.w'], overall: ['1.1', '111', '111', '1.1', '1.1', '1.1'],
};
const FOLD = { cap: ['.11.', '1112'], socks: ['1.1.', '1111'], hanky: ['1111', '1w1w'], tote: ['b..b', '1n11'] };
export const folds = shape => !!FOLD[shape];
const inks = it => { const [a, b] = colorsOf(it), [c, d] = it.tint ? skirtOf(it) : [a, b]; return { 1: a, 2: b, 3: c, 4: d, 5: ribbonOf(it) }; };
// 옷걸이 그림 위에 덧그릴 것들 [{ rows, pal, x, y }]. 걸 옷이 없는 자리에는 빈 옷걸이가 걸린다.
export const rackParts = (hung, folded) => [
  ...HANG_AT.map((x, i) => ({ rows: hung[i] ? ['.l.', ...(HANG[hung[i].shape] || HANG.tee)] : ['.l.', '.l.', 'l.l'], pal: hung[i] && inks(hung[i]), x, y: 2 })),
  ...folded.slice(0, FOLD_AT.length).map((it, i) => ({ rows: FOLD[it.shape], pal: inks(it), x: FOLD_AT[i], y: 12 })),
];

// 옷을 입힌 마네킹: 몸통(sprites.js의 mannequin)의 어깨(7번 줄)에 손님이 입은 옷의 윗몸을 맞춘다. 손과 신발과 머리카락은 뺀다.
const LONG = { dress: 7, coat: 7, hanbok: 8 }; // 다리까지 덮는 옷의 줄 수
// 몸통에 그 소품만 얹는 것들 [[줄, 칸, 그림]]: 양말은 가슴에 한 켤레를 걸어 둔다.
const ON_DOLL = {
  hanky: [[7, 4, 'QQQQQQQQ'], [8, 5, 'QwQQwQ'], [9, 7, 'QQ']],
  tote: [[7, 11, 'b'], [8, 12, 'b'], [9, 11, 'bQQb'], [10, 11, 'QQQQ'], [11, 11, 'QnnQ'], [12, 11, 'WWWW']],
  socks: [[8, 4, 'ww..ww'], [9, 4, 'QQ..QQ'], [10, 4, 'QQ..QQ'], [11, 4, 'QQQ.QQQ']],
};
export function onMannequin(body, it) {
  const { rows, pal } = dressed(3, 'a', { it }), out = [...body];
  if (ON_DOLL[it.shape]) {
    for (const [y, x, r] of ON_DOLL[it.shape]) lay(out, y, x, r);
    [pal.Q, pal.W] = colorsOf(it);
  } else if (it.shape !== 'cap') for (let y = 0; y < (LONG[it.shape] || 5); y++) {
    const r = [...rows[10 + y]].map((ch, x) => (ch === 's' ? (x > 4 && x < 11 && y < 2 ? 'o' : '.') : /[hHxjJK]/.test(ch) ? '.' : ch));
    out[7 + y] = [...(y < 5 ? body[7 + y] : EMPTY)].map((ch, x) => (r[x] !== '.' ? r[x] : ch)).join('');
  }
  if (it.shape === 'cap') HATS.cap.front.forEach((r, y) => lay(out, y, 0, r));
  if (it.shape === 'jeans') ['...vvvvvvvvvv...', '...vvvv..vvvv...', '...vvvv..vvvv...', '...wwww..wwww...'].forEach((r, y) => { out[11 + y] = r; });
  return { rows: out, pal: { ...pal, ...(it.shape === 'jeans' && { v: pal.j, V: pal.J }), o: '#eed9b6', O: '#c9a67c' } };
}
