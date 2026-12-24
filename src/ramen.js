// 라면 그림 만들기: 국물과 토핑을 고르면 16×16 그림과 이름이 나온다.
// PC방의 기본 라면(sprites.js)과 나만의 라면(ui-menu.js)이 같이 쓴다.
// 글자는 나만의 메뉴에 쓸 수 있는 색(sprites.js의 ICON_COLORS)만 쓴다. 고른 결과가 그대로 저장에 들어가기 때문이다.

export const MAX_TOPS = 3;

// name: 고르는 단추의 이름, base: 라면 이름의 뒷부분, short: 토핑이 둘일 때 쓰는 짧은 뒷부분, soup·noodle: 국물과 면의 색
export const SOUPS = {
  red: { name: '얼큰', base: '라면', short: '라면', soup: 'r', noodle: 'y' },
  white: { name: '사골', base: '사골 라면', short: '사골', soup: 'c', noodle: 'a' },
  black: { name: '짜장', base: '짜장 라면', short: '짜장', soup: 'B', noodle: 'b' },
  rose: { name: '로제', base: '로제 라면', short: '로제', soup: 'p', noodle: 'c' },
};
// rows: 그릇 위에 얹는 그림. one: 이름을 줄일 때 쓰는 한 글자
export const TOPS = {
  egg: { name: '계란', one: '계', rows: ['.www.', 'wyyww', 'wyyww', '.www.'] },
  cheese: { name: '치즈', one: '치', rows: ['.yyyy', 'yyyyy', 'yyyyo', '.yooo'] },
  dumpling: { name: '만두', one: '만', rows: ['.www.', 'wcwcw', 'wwwww', '.lll.'] },
  ricecake: { name: '떡', one: '떡', rows: ['ww...', 'wwwww', 'll.ww', '...ll'] },
  sausage: { name: '소시지', one: '소', rows: ['..pp.', 'pppRp', 'pRppp', '.pp..'] },
  kimchi: { name: '김치', one: '김', rows: ['.ooR.', 'oRcoR', 'Rocoo', '.RoR.'] },
  leek: { name: '대파', one: '파', rows: ['n..n.', '.nN.n', 'nN.nN', '.n.n.'] },
  shrimp: { name: '새우', one: '새', rows: ['.ooo.', 'oaaoo', 'a..ao', '..Rr.'] },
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
// 토핑 개수에 따라 놓는 자리 [가로, 세로]
const SPOTS = [[], [[5, 3]], [[2, 3], [9, 3]], [[2, 3], [9, 3], [5, 5]]];

const clean = mix => ({
  soup: Object.hasOwn(SOUPS, mix?.soup) ? mix.soup : 'red',
  tops: Array.isArray(mix?.tops) ? mix.tops.filter(id => Object.hasOwn(TOPS, id)).slice(0, MAX_TOPS) : [],
});
// mix: { soup: 국물, tops: [토핑, …] }. 저장에서 읽은 값도 그대로 받는다(모르는 것은 뺀다).
export function ramenRows(mix) {
  const { soup, tops } = clean(mix), { soup: s, noodle } = SOUPS[soup];
  const rows = POT.map(r => [...r].map(ch => (ch === '1' ? s : ch === '3' ? noodle : ch)));
  tops.forEach((id, i) => {
    const [x0, y0] = SPOTS[tops.length][i];
    TOPS[id].rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') rows[y0 + y][x0 + x] = ch; }));
  });
  return rows.map(r => r.join(''));
}

// 고른 것에 어울리는 이름. 짜장에 계란과 치즈를 얹으면 PC방의 그 메뉴다.
export function ramenName(mix) {
  const { soup, tops } = clean(mix), { base, short } = SOUPS[soup];
  if (soup === 'black' && tops.length === 2 && tops.includes('egg') && tops.includes('cheese')) return '짜계치';
  if (!tops.length) return soup === 'red' ? '얼큰 라면' : base;
  if (tops.length === 3) return `${tops.map(id => TOPS[id].one).join('')} ${base}`;
  return `${tops.map(id => TOPS[id].name).join(' ')} ${tops.length === 2 ? short : base}`;
}
export const cleanMix = clean;
