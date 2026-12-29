// 나만의 ○○ 만들기: 고르기만 하면 16×16 그림과 이름이 나온다.
// PC방의 라면(기본 라면은 sprites.js가 이것으로 그린다)과 분식의 떡볶이가 쓴다. 고르는 화면은 ui-menu.js.
// 글자는 나만의 메뉴에 쓸 수 있는 색(sprites.js의 ICON_COLORS)만 쓴다. 고른 결과가 그대로 저장에 들어가기 때문이다.
// 저장에는 고른 것(mix)도 { 묶음의 key: 고른 것의 이름 } 모양으로 남는다. 여러 개 고르는 묶음(max)은 이름의 배열이다.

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

// 종류 → { word 부르는 말, groups 고르는 것들, start 처음 고른 것, note 고르는 화면에 적는 글, rows(mix) 그림, title(mix) 이름, marks(mix) 메뉴에 붙는 표시 }
export const MIXES = { ramen, tteok };
// 저장에서 읽은 것을 쓸 수 있게 다듬는다. 모르는 것은 빼고, 안 고른 묶음은 처음 고른 것으로 채운다.
export function cleanMix(kind, mix) {
  const { groups, start } = MIXES[kind];
  return Object.fromEntries(groups.map(({ key, options, max }) => {
    const v = mix?.[key];
    return [key, max ? (Array.isArray(v) ? v.filter(id => Object.hasOwn(options, id)).slice(0, max) : [...start[key]]) : Object.hasOwn(options, v) ? v : start[key]];
  }));
}
