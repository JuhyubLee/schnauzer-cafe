// 나만의 ○○ 만들기: 고르기만 하면 16×16 그림과 이름이 나온다.
// PC방의 라면(기본 라면은 sprites.js가 이것으로 그린다)과 분식의 떡볶이, 목욕탕의 샴푸, 카페의 음료, 옷가게의 옷이 쓴다. 고르는 화면은 ui-menu.js.
// 글자는 나만의 메뉴에 쓸 수 있는 색(sprites.js의 ICON_COLORS)만 쓴다. 고른 결과가 그대로 저장에 들어가기 때문이다.
// 저장에는 고른 것(mix)도 { 묶음의 key: 고른 것의 이름 } 모양으로 남는다. 여러 개 고르는 묶음(max)은 이름의 배열이다.
import { CUSTOM_NAME_MAX, WEAR } from './data.js';

// 얹는 것. rows: 그릇 위에 얹는 그림. one: 이름을 줄일 때 쓰는 한 글자
const ALL_TOPS = {
  egg: { name: '계란', one: '계', rows: ['.www.', 'wyyww', 'wyyww', '.www.'] },
  cheese: { name: '치즈', one: '치', rows: ['.yyyy', 'yyyyy', 'yyyyo', '.yooo'] },
  dumpling: { name: '만두', one: '만', rows: ['.www.', 'wcwcw', 'wwwww', '.lll.'] },
  ricecake: { name: '떡', one: '떡', rows: ['ww...', 'wwwww', 'll.ww', '...ll'] },
  sausage: { name: '소시지', one: '소', rows: ['..pp.', 'pppRp', 'pRppp', '.pp..'] },
  kimchi: { name: '김치', one: '김', rows: ['.ooR.', 'oRcoR', 'Rocoo', '.RoR.'] },
  leek: { name: '대파', one: '파', rows: ['n..n.', '.nN.n', 'nN.nN', '.n.n.'] },
  shrimp: { name: '새우', one: '새', rows: ['.ooo.', 'oaaoo', 'a..ao', '..Rr.'] },
  fishcake: { name: '어묵', one: '어', rows: ['aaaa.', 'abbaa', 'aabba', '.aaaa'] },
  noodle: { name: '라면', one: '라', rows: ['yy.yy', 'yayay', '.yyay', 'yy.yy'] },
};
const topsOf = ids => Object.fromEntries(ids.map(id => [id, ALL_TOPS[id]]));
const MAX_TOPS = 3;
// 토핑 개수에 따라 놓는 자리 [가로, 세로]
const SPOTS = [[], [[5, 3]], [[2, 3], [9, 3]], [[2, 3], [9, 3], [5, 5]]];
const fill = (rows, colors) => rows.map(r => [...r].map(ch => colors[ch] ?? ch));
const lay = (rows, x0, y0, art) => art.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') rows[y0 + y][x0 + x] = ch; }));
const layTops = (rows, tops) => { tops.forEach((id, i) => lay(rows, ...SPOTS[tops.length][i], ALL_TOPS[id].rows)); return rows.map(r => r.join('')); };
// 이름: 하나면 '계란 ○○', 둘이면 '계란 치즈 ○', 셋이면 '계치만 ○○'. 이름은 열 글자(CUSTOM_NAME_MAX)까지다.
const nameWith = (tops, base, short) => (tops.length === 3 ? `${tops.map(id => ALL_TOPS[id].one).join('')} ${base}`
  : `${tops.map(id => ALL_TOPS[id].name).join(' ')} ${tops.length === 2 ? short : base}`);

// ───── 라면 ─────

// name: 고르는 단추의 이름, base: 라면 이름의 뒷부분, short: 토핑이 둘일 때 쓰는 짧은 뒷부분, soup·noodle: 국물과 면의 색
const SOUPS = {
  red: { name: '얼큰', base: '라면', short: '라면', soup: 'r', noodle: 'y' },
  white: { name: '사골', base: '사골 라면', short: '사골', soup: 'c', noodle: 'a' },
  black: { name: '짜장', base: '짜장 라면', short: '짜장', soup: 'B', noodle: 'b' },
  rose: { name: '로제', base: '로제 라면', short: '로제', soup: 'p', noodle: 'c' },
};
// 1 국물, 3 면. 나머지는 노란 냄비(위에서 비스듬히 본 모습이라 국물이 넓게 보인다)
const POT = [
  '................',
  '................',
  '....aaaaaaaa....',
  '..aa11111111aa..',
  '.a111111111111a.',
  '.a133113311331a.',
  '.a311331133113a.',
  '.aa1133113311aa.',
  '.yyaa111111aayy.',
  '.yyyyaaaaaayyyy.',
  '..yyyyyyyyyyyy..',
  '..yyyyyyyyyyyy..',
  '...aayyyyyyaa...',
  '.....aaaaaa.....',
  '................',
  '................',
];
const ramen = {
  word: '라면',
  groups: [{ key: 'soup', name: '국물', options: SOUPS }, { key: 'tops', name: '토핑', options: topsOf(['egg', 'cheese', 'dumpling', 'ricecake', 'sausage', 'kimchi', 'leek', 'shrimp']), max: MAX_TOPS }],
  start: { soup: 'red', tops: ['egg'] },
  rows: ({ soup, tops }) => layTops(fill(POT, { 1: SOUPS[soup].soup, 3: SOUPS[soup].noodle }), tops),
  // 짜장에 계란과 치즈를 얹으면 PC방의 그 메뉴다.
  title({ soup, tops }) {
    const { base, short } = SOUPS[soup];
    if (soup === 'black' && tops.length === 2 && tops.includes('egg') && tops.includes('cheese')) return '짜계치';
    if (!tops.length) return soup === 'red' ? '얼큰 라면' : base;
    return nameWith(tops, base, short);
  },
};

// ───── 떡볶이 ─────

// color·cake: 소스와 떡의 색, base·short: 이름의 뒷부분, fire·fireShort: 아주 맵게 만들었을 때의 뒷부분
const SAUCES = {
  red: { name: '고추장', base: '떡볶이', short: '떡볶이', fire: '불떡볶이', fireShort: '불떡', color: 'r', cake: 'w' },
  rose: { name: '로제', base: '로제 떡볶이', short: '로제', fire: '불로제', fireShort: '불로제', color: 'p', cake: 'w' },
  black: { name: '짜장', base: '짜장 떡볶이', short: '짜장', fire: '불짜장', fireShort: '불짜장', color: 'B', cake: 'w' },
  cream: { name: '크림', base: '크림 떡볶이', short: '크림', fire: '불크림', fireShort: '불크림', color: 'c', cake: 'a' },
};
// hot: 매운 정도(메뉴의 hot과 같다). 1부터는 손님이 불을 뿜는다
const HEATS = { mild: { name: '순한 맛', hot: 0 }, hot: { name: '매운맛', hot: 1 }, fire: { name: '불맛', hot: 2 } };
// 1 소스, 2 떡. 나머지는 화구에 올린 넓은 팬
const PAN = [
  '................',
  '................',
  '...gggggggggg...',
  '..g1111111111g..',
  '.g122112211221g.',
  '.g112211221121g.',
  '.g121122112211g.',
  '.gg1122112211gg.',
  '..gggggggggggg..',
  'g.gKKKKKKKKKKg.g',
  '.gg.KKKKKKKK.gg.',
  '...bbbbbbbbbb...',
  '...BBBBBBBBBB...',
  '................',
  '................',
  '................',
];
const CHILI = ['.n', 'r.', 'R.']; // 매운 정도만큼 팬 옆에 놓이는 고추
const tteok = {
  word: '떡볶이',
  groups: [
    { key: 'sauce', name: '소스', options: SAUCES }, { key: 'heat', name: '맵기', options: HEATS },
    { key: 'tops', name: '토핑', options: topsOf(['egg', 'cheese', 'dumpling', 'fishcake', 'sausage', 'noodle', 'leek', 'shrimp']), max: MAX_TOPS },
  ],
  start: { sauce: 'red', heat: 'hot', tops: ['egg'] },
  note: '매운맛과 불맛은 손님이 먹다가 불을 뿜어요.',
  rows({ sauce, heat, tops }) {
    const rows = fill(PAN, { 1: SAUCES[sauce].color, 2: SAUCES[sauce].cake });
    for (let i = 0; i < HEATS[heat].hot; i++) lay(rows, 11 + i * 3, 13, CHILI);
    return layTops(rows, tops);
  },
  title({ sauce, heat, tops }) {
    const s = SAUCES[sauce], [base, short] = heat === 'fire' ? [s.fire, s.fireShort] : [s.base, s.short];
    if (tops.length) return nameWith(tops, base, short);
    return heat === 'fire' ? base : `${heat === 'mild' ? '순한' : '매콤'} ${base}`;
  },
  // 메뉴에 붙는 표시(data.js의 RECIPES와 같다)
  marks: ({ heat }) => ({ hot: HEATS[heat].hot, pan: true, steam: true }),
};

// ───── 샴푸 ─────

// 병(또는 비누)의 모양. 1 샴푸 색, 2 그늘, 3 빛나는 곳. at: 가운데 그림을 붙이는 자리 [가로, 세로], word: 이름의 끝에 붙는 말
const BOTTLES = {
  round: { name: '둥근 병', word: '샴푸', at: [5, 7], rows: [
    '................', '.....gggggg.....', '....gg.gg.......', '.......gg.......', '.....111111.....', '....11111111....', '...1311111112...', '...1311111112...',
    '...1111111112...', '...1111111112...', '...1111111112...', '...1111111112...', '....11111112....', '.....222222.....', '................', '................'] },
  long: { name: '긴 병', word: '샴푸', at: [5, 8], rows: [
    '................', '.......gg.......', '......gggg......', '......gggg......', '......1111......', '.....111111.....', '....13111112....', '....13111112....',
    '....11111112....', '....11111112....', '....11111112....', '....11111112....', '....11111112....', '....22222222....', '................', '................'] },
  bar: { name: '비누', word: '비누', at: [5, 7], rows: [
    '................', '................', '.........uu.....', '....uu..u..u....', '...u..u..uu.....', '....uu..........', '...1111111111...', '..133111111111..',
    '..131111111112..', '..111111111112..', '..111111111112..', '..111111111122..', '...2222222222...', '................', '................', '................'] },
};
// 병에 붙이는 그림
const DECOS = {
  heart: { name: '하트', rows: ['rr.rr', 'rrrrr', 'rrrrr', '.rrr.', '..r..'] }, star: { name: '별', rows: ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'] },
  flower: { name: '꽃', rows: ['.w.w.', 'wwyww', '.yyy.', 'wwyww', '.w.w.'] }, paw: { name: '발바닥', rows: ['.b.b.', 'b.b.b', '.bbb.', 'bbbbb', '.b.b.'] },
  drop: { name: '물방울', rows: ['..u..', '.uuu.', 'uuuuu', 'uwuuu', '.uuu.'] }, duck: { name: '오리', rows: ['.yy..', 'yyyo.', '.yy..', 'yyyyy', '.yyy.'] },
};
// 병 그림. colors: 1, 2, 3을 칠할 글자, over: 그림에 이 글자가 있으면 SWAP으로 바꾼다. 목욕탕의 기본 샴푸(sprites-bath.js)도 이것으로 그린다.
export function bottle(shape, deco, colors, over = '') {
  const { rows, at } = BOTTLES[shape], out = fill(rows, colors);
  if (deco) lay(out, ...at, DECOS[deco].rows.map(r => (SWAP[over] ? r.replaceAll(over, SWAP[over]) : r)));
  return out.map(r => r.join(''));
}
// 병의 색과 같은 색이 든 그림은 안 보여서, 그 색만 이 색으로 바꿔 그린다.
const SWAP = { r: 'w', y: 'w', u: 'w', b: 'c', w: 'u', o: 'w' };
// 향: color·shade는 샴푸의 색과 그늘, foam은 그 샴푸로 나는 거품의 색(sprites-bath.js의 FOAMS). rows는 고르는 단추의 방울 그림
const scent = (name, color, shade, foam) => ({ name, color, shade, foam, rows: ['..1..', '.111.', '13111', '11112', '.122.'].map(r => r.replace(/1/g, color).replace(/2/g, shade).replace(/3/g, 'w')) });
const SCENTS = {
  berry: scent('딸기', 'p', 'r', 'pink'), lemon: scent('레몬', 'y', 'o', 'lemon'), tea: scent('녹차', 'n', 'N', 'mint'), sea: scent('바다', 'u', 'g', 'sky'),
  peach: scent('복숭아', 'a', 'o', 'peach'), milk: scent('우유', 'w', 'l', 'white'), choco: scent('초코', 'b', 'B', 'choco'), apple: scent('사과', 'r', 'R', 'pink'),
};
const shampoo = {
  word: '샴푸',
  groups: [{ key: 'bottle', name: '병', options: BOTTLES }, { key: 'scent', name: '향', options: SCENTS, cards: true }, { key: 'deco', name: '그림', options: DECOS, cards: true }],
  start: { bottle: 'round', scent: 'berry', deco: 'duck' },
  note: '고른 향의 색으로 거품이 나요.',
  rows: ({ bottle: shape, scent: id, deco }) => bottle(shape, deco, { 1: SCENTS[id].color, 2: SCENTS[id].shade, 3: 'w' }, SCENTS[id].color),
  title: ({ bottle: shape, scent: id, deco }) => `${SCENTS[id].name} ${DECOS[deco].name} ${BOTTLES[shape].word}`,
  marks: ({ scent: id }) => ({ foam: SCENTS[id].foam }),
};

// ───── 음료 ─────

const BARE = '................';
// 1 음료, 2 위에 뜬 거품이나 우유. rim: 잔의 맨 윗줄(얹는 것이 이 위에 놓인다), mid: 가운데 칸, whip·straw·pearl: 크림과 빨대와 펄의 자리 [가로, 세로, 그림]
const CUPS = {
  mug: {
    name: '머그잔', rim: 5, mid: 6.5, hot: true, whip: [2, 3, ['...ww....', '.wwwwwww.']], straw: [8, 1, ['..o', '.o.', '.o.', '.o.', 'o..']], pearl: [3, 6, ['B.B.B.B']],
    rows: [BARE, BARE, BARE, BARE, BARE, '..wwwwwwwwww....', '..w22222222www..', '..w12121212w.w..', '..wwwwwwwwww.w..', '..wwwwwwwwwwww..', '..wwwwwwwwww....', '..wwwwwwwwww....', '...llllllll.....', BARE, BARE, BARE],
  },
  glass: {
    name: '유리컵', rim: 4, mid: 7.5, whip: [4, 1, ['...ww...', '..wwww..', '.wwwwww.']], straw: [9, 0, ['..o', '.o.', '.o.', '.o.', 'o..']], pearl: [5, 9, ['B.B.B.', '.B.B..', 'B.B.B.']],
    rows: [BARE, BARE, BARE, BARE, '...l22222222l...', '...l22222222l...', '...l21212121l...', '...l11111111l...', '....l111111l....', '....l111111l....', '....l111111l....', '....l111111l....', '.....llllll.....', BARE, BARE, BARE],
  },
  togo: {
    name: '종이컵', rim: 4, mid: 7.5, whip: [4, 1, ['...ww...', '.wwwwww.']], straw: [8, 0, ['.o', '.o', '.o']], pearl: [6, 8, ['B.B', '.B.']],
    rows: [BARE, BARE, BARE, '....wwwwwwww....', '...wwwwwwwwww...', '...1111111111...', '...1111111111...', '....11222211....', '....12222221....', '....12222221....', '....11222211....', '.....111111.....', '.....111111.....', BARE, BARE, BARE],
  },
};
// plain: 아무것도 안 얹었을 때의 이름, tail: 얹은 것 뒤에 붙는 말, short: 두 가지를 얹었을 때 붙는 말, color·milk: 음료와 거품의 색. rows는 고르는 단추의 그림
const drinkOf = (name, plain, tail, short, color, milk) => ({ name, plain, tail, short, color, milk, rows: ['22222', '12121', '11111', '.111.', '.111.'].map(r => r.replace(/1/g, color).replace(/2/g, milk)) });
const DRINKS = {
  coffee: drinkOf('커피', '포근한 라테', '라테', '라테', 'b', 'c'), berry: drinkOf('딸기', '딸기 라테', '딸기 라테', '딸기', 'r', 'p'), matcha: drinkOf('말차', '말차 라테', '말차 라테', '말차', 'N', 'n'),
  choco: drinkOf('초코', '초코 라테', '초코 라테', '초코', 'B', 'b'), lemon: drinkOf('레몬', '상큼 레몬에이드', '레몬에이드', '레몬', 'y', 'w'), soda: drinkOf('소다', '하늘 소다', '하늘 소다', '소다', 'u', 'w'),
  peach: drinkOf('복숭아', '복숭아 티', '복숭아 티', '복숭아', 'a', 'c'), milk: drinkOf('우유', '따뜻한 우유', '우유', '우유', 'c', 'w'),
};
// 얹는 것. big: 잔 위에 올려놓는 그림(sink: 잔 속으로 잠기는 줄 수), say: 이름에 넣는 말(안 적으면 name, 빨대는 빈 글). rows는 고르는 단추의 그림
const DRINK_TOPS = {
  whip: { name: '크림', rows: ['..w..', '.www.', '.wwl.', 'wwwww', 'wwwll'] },
  strawberry: { name: '딸기', big: ['..n.', '.rrr', '.ryr', '..r.'], sink: 0, rows: ['..n..', '.nnn.', 'rryrr', 'ryrry', '.rrr.'] },
  cookie: { name: '쿠키', big: ['.bb.', 'bBbb', '.bb.'], sink: 0, rows: ['.bbb.', 'bBbbb', 'bbbBb', 'bBbbb', '.bbb.'] },
  puppy: { name: '강아지', say: '멍멍', big: ['a.....a', 'aaaaaaa', 'aKaaaKa', 'aaaKaaa', '.aaaaa.'], sink: 1, rows: ['a...a', 'aaaaa', 'KaaaK', 'aaKaa', '.aaa.'] },
  pearl: { name: '펄', rows: ['BB...', 'Bb.BB', '...Bb', 'BB...', 'Bb.B.'] },
  straw: { name: '빨대', say: '', rows: ['...oo', '..o..', '..o..', '.o...', '.o...'] },
};
const drink = {
  word: '음료',
  groups: [{ key: 'cup', name: '컵', options: CUPS }, { key: 'drink', name: '음료', options: DRINKS, cards: true }, { key: 'tops', name: '얹을 것', options: DRINK_TOPS, max: 2 }],
  start: { cup: 'mug', drink: 'coffee', tops: ['puppy'] },
  rows({ cup, drink: id, tops }) {
    const { rows, rim, mid, ...at } = CUPS[cup], out = fill(rows, { 1: DRINKS[id].color, 2: DRINKS[id].milk });
    for (const top of ['pearl', 'whip', 'straw']) if (tops.includes(top)) lay(out, ...at[top]);
    const big = tops.filter(top => DRINK_TOPS[top].big);
    big.forEach((top, i) => {
      const { big: art, sink } = DRINK_TOPS[top], w = art[0].length, x = big.length === 1 ? Math.round(mid + 0.5 - w / 2) : i ? Math.round(mid + 5.5 - w) : Math.round(mid - 4.5); // 둘이면 왼쪽과 오른쪽에 나눠 놓는다
      lay(out, x, rim + sink - art.length, art);
    });
    return out.map(r => r.join(''));
  },
  // 컵은 이름에 안 들어간다. 딸기 라테에 딸기를 얹었으면 딸기를 두 번 부르지 않는다.
  title({ drink: id, tops }) {
    const { name, plain, tail, short } = DRINKS[id], said = tops.map(top => DRINK_TOPS[top].say ?? DRINK_TOPS[top].name).filter(say => say && say !== name);
    const base = id === 'coffee' && tops.includes('strawberry') ? '카페라테' : said.length === 2 ? short : tail; // 커피에 딸기를 얹은 것은 딸기 라테가 아니다
    return !said.length ? plain : `${said.join(' ')} ${base}`;
  },
  marks: ({ cup }) => ({ drink: true, steam: !!CUPS[cup].hot }),
};

// ───── 옷 ─────

// 1 옷, 2 그늘, 3 속에 입은 흰 티와 깃, 4 단추. at: 그림을 붙이는 자리 [가로, 세로], word: 이름의 끝에 붙는 말
const CUTS = {
  tee: { name: '티셔츠', at: [6, 6], rows: [BARE, BARE, '....11....11....', '..111113311111..', '.11111111111111.', '.11111111111111.', '..11.111111.11..', '.....111111.....', '.....111111.....', '.....111111.....', '.....111111.....', '.....222222.....', BARE, BARE, BARE, BARE] },
  vest: { name: '조끼', at: [6, 6], rows: [BARE, BARE, '...111....111...', '...1111..1111...', '...1121111211...', '....12111121....', '....12111121....', '....12111121....', '....12111121....', '....12111121....', '....12121212....', '....21212121....', BARE, BARE, BARE, BARE] },
  dress: { name: '원피스', at: [6, 7], rows: [BARE, '.....1....1.....', '.....11..11.....', '....11111111....', '.....111111.....', '.....333333.....', '.....111111.....', '....11111111....', '....11111111....', '...1111111111...', '...1111111111...', '..111111111111..', '..222222222222..', BARE, BARE, BARE] },
  coat: { name: '코트', at: [6, 5], rows: [BARE, '.....123321.....', '...1112222111...', '..111112211111..', '..112111111211..', '..112111111211..', '..112111111211..', '..112222222211..', '..112114111211..', '..112111111211..', '....11111111....', '....11141111....', '....22222222....', BARE, BARE, BARE] },
  overall: { name: '멜빵바지', at: [6, 5], rows: [BARE, '....11....11....', '....11....11....', '....11....11....', '....11111111....', '....11111111....', '....11111111....', '....11111111....', '....11111111....', '....111..111....', '....111..111....', '....111..111....', '....222..222....', BARE, BARE, BARE] },
};
// color·shade: 그림에 쓰는 글자, say: 이름에 넣는 말. rows는 고르는 단추의 옷감 그림(저장하지 않아서 그늘 fold에는 모든 색을 쓸 수 있다). 이름은 data.js의 TINTS와 같다
const cloth = (name, say, color, shade, fold = shade) => ({ name, say, color, shade, rows: ['11111', '11111', '11112', '11112', '12222'].map(r => r.replace(/1/g, color).replace(/2/g, fold)) });
const CLOTHS = {
  orange: cloth('주황', '주황', 'o', 'b', 'O'), red: cloth('빨강', '빨간', 'r', 'R'), yellow: cloth('노랑', '노란', 'y', 'a', 'Y'), green: cloth('초록', '초록', 'n', 'N'),
  sky: cloth('하늘', '하늘', 'u', 'g', 'U'), pink: cloth('분홍', '분홍', 'p', 'r', 'P'), cream: cloth('하양', '하얀', 'w', 'l'), brown: cloth('갈색', '갈색', 'b', 'B'),
};
// on(x, y): 그 칸이 무늬인지
const PATTERNS = {
  none: { name: '민무늬' }, stripe: { name: '줄무늬', on: (x, y) => y % 2 === 0 }, dot: { name: '물방울', on: (x, y) => (x + 2 * y) % 4 === 0 }, check: { name: '체크', on: (x, y) => ((x >> 1) + (y >> 1)) % 2 === 0 },
};
// rows: 가슴에 붙는 그림(4×3), card: 고르는 단추에 쓰는 큰 그림. clash: 그림이 안 보이는 옷의 색. 그 옷에서는 swap의 [글자, 대신 칠할 글자]로 바꿔 그린다
const PRINTS = {
  none: { name: '없음', rows: ['.', '.', '.'] }, heart: { name: '하트', rows: ['r..r', 'rrrr', '.rr.'], clash: 'red', swap: ['r', 'w'] }, star: { name: '별', rows: ['.yy.', 'yyyy', 'y..y'], clash: 'yellow', swap: ['y', 'r'] },
  paw: { name: '발바닥', rows: ['B..B', '.BB.', 'BBBB'], card: ['...bb.bb...', '...bb.bb...', 'bb.......bb', 'bb..bbb..bb', '...bbbbb...', '..bbbbbbb..', '..bbbbbbb..', '...bb.bb...'], clash: 'brown', swap: ['B', 'w'] }, flower: { name: '꽃', rows: ['.ww.', 'wyyw', '.ww.'], clash: 'cream', swap: ['w', 'p'] },
};
const CUT_ICON = Object.fromEntries(Object.entries(CUTS).map(([id, { rows }]) => [id, rows.filter(r => r !== BARE).map(r => r.slice(1, 15).replace(/1/g, 'c').replace(/2/g, 'C').replace(/3/g, 'w').replace(/4/g, 'y'))]));
const clothes = {
  word: '옷',
  groups: [
    { key: 'pattern', name: '무늬', options: PATTERNS }, { key: 'shape', name: '모양', options: Object.fromEntries(Object.entries(CUTS).map(([id, { name }]) => [id, { name, rows: CUT_ICON[id] }])), cards: true },
    // 가슴에 붙는 그림은 작아서, 고르는 단추에는 큰 그림(발바닥이 아니면 샴푸의 것)을 쓴다
    { key: 'color', name: '색', options: CLOTHS, cards: true }, { key: 'print', name: '그림', options: Object.fromEntries(Object.entries(PRINTS).map(([id, { name, rows, card }]) => [id, { name, rows: card || DECOS[id]?.rows || rows }])), cards: true },
  ],
  start: { shape: 'overall', color: 'sky', pattern: 'none', print: 'paw' },
  note: '손님도 우리 친구도 만든 모양 그대로 입어요.',
  rows({ shape, color, pattern, print }) {
    const { rows, at } = CUTS[shape], { color: a, shade: b } = CLOTHS[color], { on } = PATTERNS[pattern], { rows: art, clash, swap } = PRINTS[print], mark = color === 'cream' ? 'p' : 'w';
    const out = rows.map((r, y) => [...r].map((ch, x) => (ch === '1' ? (on?.(x, y) ? mark : a) : ch === '2' ? b : ch === '3' ? (color === 'cream' ? 'l' : 'w') : ch === '4' ? 'y' : ch)));
    lay(out, ...at, clash === color ? art.map(r => r.replaceAll(...swap)) : art);
    return out.map(r => r.join(''));
  },
  // 이름이 너무 길면 색을 뺀다: '하늘 별 멜빵바지', '발바닥 멜빵바지'
  title({ shape, color, pattern, print }) {
    const what = [print !== 'none' ? PRINTS[print].name : pattern !== 'none' ? PATTERNS[pattern].name : '', CUTS[shape].name].filter(Boolean).join(' '), full = `${CLOTHS[color].say} ${what}`;
    return full.length > CUSTOM_NAME_MAX ? what : full;
  },
  marks: ({ shape, color, pattern, print }) => ({ wear: { ...itOf(shape, color, pattern, print), tints: [color] } }),
};
const itOf = (shape, tint, pattern, print) => ({ shape, tint, pattern: pattern === 'none' ? null : pattern, print: print === 'none' ? null : print });

// 우리 친구나 손님의 강아지가 입는 만든 옷의 이름: made:모양.색.무늬.그림. 고른 것이 이름에 다 들어 있어서 그 옷을 지워도 옷장에 남는다.
export const madeId = ({ shape, tint, pattern, print }) => `made:${shape}.${tint}.${pattern || 'none'}.${print || 'none'}`;
export const madeIt = id => itOf(...id.slice('made:'.length).split('.'));
// 옷장에 있는 것의 정보(data.js의 WEAR와 같은 모양). 내가 만든 옷이면 made가 붙는다. 저장이나 초대장에서 온 모르는 이름이면 undefined
export function wearOf(id) {
  if (typeof id !== 'string') return undefined;
  if (Object.hasOwn(WEAR, id)) return WEAR[id];
  const [, shape, color, pattern, print] = /^made:(\w+)\.(\w+)\.(\w+)\.(\w+)$/.exec(id) || [];
  if (![[CUTS, shape], [CLOTHS, color], [PATTERNS, pattern], [PRINTS, print]].every(([table, key]) => Object.hasOwn(table, key ?? ''))) return undefined;
  return { name: clothes.title({ shape, color, pattern, print }), slot: 'body', made: true, late: true };
}

// 종류 → { word 부르는 말, groups 고르는 것들, start 처음 고른 것, note 고르는 화면에 적는 글, rows(mix) 그림, title(mix) 이름, marks(mix) 메뉴에 붙는 표시 }
// groups의 하나: max가 있으면 여러 개를 고르고, cards면 그림이 있는 단추로 하나를 고른다. 둘 다 아니면 글자 단추로 하나를 고른다.
export const MIXES = { ramen, tteok, shampoo, drink, clothes };
// 저장에서 읽은 것을 쓸 수 있게 다듬는다. 모르는 것은 빼고, 안 고른 묶음은 처음 고른 것으로 채운다.
export function cleanMix(kind, mix) {
  const { groups, start } = MIXES[kind];
  return Object.fromEntries(groups.map(({ key, options, max }) => {
    const v = mix?.[key];
    return [key, max ? (Array.isArray(v) ? v.filter(id => Object.hasOwn(options, id)).slice(0, max) : [...start[key]]) : Object.hasOwn(options, v) ? v : start[key]];
  }));
}
