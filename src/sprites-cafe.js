// 2호점 카페(2.6.0)의 그림: 가구, 손님이 쓰는 것, 말풍선, 그리고 위에서 본 라테 잔. sprites.js가 읽어서 등록한다. 글자와 색의 짝은 sprites.js의 PAL을 따른다.
import { pic, icon } from './sprites-furn.js';

const ART = [];
const add = (name, lines, opts = {}, size) => ART.push([name, pic(lines, size), opts]);
const small = (name, lines, opts = {}) => ART.push([name, pic(lines, { w: lines[0].length + 2 }), opts]); // 둘레 한 칸만 남긴 작은 그림
const addIcon = (name, lines, opts = {}) => ART.push([name, icon(lines), opts]);
const x = (ch, n) => ch.repeat(n);

// ───── 가구 ─────

// 안락의자: 손님을 그린 뒤 팔걸이(ARM_ROWS의 줄, 양쪽 ARM_W칸)만 다시 그려서 폭 안긴 모습이 된다
add('armchair', [
  '...MMMMMMMM...',
  '..MmmmmmmmmM..',
  '.MmmwwmmmmmmM.',
  '.MmmmmmmmmmmM.',
  '.MmmmmmmmmmmM.',
  '.MmmmmmmmmmmM.',
  '.MmmmmmmmmmmM.',
  'MMmmmmmmmmmmMM',
  'mmMwwmmmmmmMmm',
  'mmMmmmmmmmmMmm',
  'mmMMMMMMMMMMmm',
  'mmMmmmmmmmmMmm',
  'MMMMMMMMMMMMMM',
  '.BB........BB.',
]);
export const ARM_ROWS = [8, 14];
export const ARM_W = 5;

// 직원 소개판: 가게에서는 빈 판(petboard_empty)의 가운데(BOARD_FACE)에 가게에 있는 친구의 얼굴이 차례로 나온다. 목록과 단추의 그림에는 슈나우저가 있다.
export const BOARD_FACE = { x: 2, y: 6, w: 12, h: 10 };
const BOARD = middle => [
  'bbbbbbbbbbbbbb',
  'btttttyytttttb',
  'btttyyyyyytttb',
  'bttttyyyyttttb',
  'bttttyttyttttb',
  ...middle.map(r => `b${r}b`),
  'bwyywyywyywyyb',
  'bbbbbbbbbbbbbb',
  '..B........B..',
  '.BB........BB.',
];
const SKY = { pal: { z: '#cfe8f7' } };
add('petboard_empty', BOARD(Array(10).fill(x('z', 12))), SKY);
add('petboard', BOARD(['zzzkzzzzkzzz', 'zzkgkkkkgkzz', 'zkGggggggGkz', 'zkGggggggGkz', 'zkgllgllggkz', 'zkgKggggKgkz', 'kwwwwKKwwwwk', 'kwwwwwwwwwwk', 'zkwwwppwwwkz', 'zzkwwppwwkzz']), SKY);

// 나만의 음료를 만들면 메뉴 칠판을 지우고 그 음료를 그린다(CHALK 자리)
add('menuboard_own', [
  'bbbbbbbbbb',
  ...Array(7).fill('bKKKKKKKKb'),
  'bbbbbbbbbb',
  'bb......bb',
  'b........b',
  'b........b',
]);
export const CHALK = { x: 4, y: 2, w: 8, h: 7 };

// 콘센트 조명: 초록 갓 아래에 콘센트가 달려 있다
add('outlet', [
  '......YY......',
  '...nnnnnnnn...',
  '..nwnnnnnnnn..',
  '.nwnnnnnnnnnN.',
  '.nnnnnnnnnnNN.',
  '.NNNNNNNNNNNN.',
  '...yyyyyyyy...',
  '......YY......',
  '......YY......',
  '..wwwwwwwwww..',
  '..wgKgwwgKgw..',
  '..wgKgwwgKgl..',
  '..wwwwwwwwnl..',
  '......YY......',
  '......YY......',
  '......YY......',
  '......YY......',
  '...YYYYYYYY...',
  '..YYYYYYYYYY..',
]);

add('blankets', [
  '.rrrrr........',
  'rwrrwrr.mmmmm.',
  'rrrrrrrmwmmwmm',
  'rwrrwrrmmmmmmm',
  'rrrrryyyyymwmm',
  'rwrryywyywymmm',
  'tttttttttttttt',
  'tTtTtTtTtTtTtT',
  'TtTtTtTtTtTtTt',
  'tTtTtTtTtTtTtT',
  'TtTtTtTtTtTtTt',
  '.TTTTTTTTTTTT.',
]);

// 라테 아트 바: 커피 머신과 같은 민트 장 위에 우유 주전자와 하트가 그려진 잔
ART.push(['lattebar', [
  '................',
  '.kkkkkkk........',
  'kwwllllkkk......',
  '.kwllllk.k......',
  '.kwllllk.kkkkk..',
  '.kwllllkkkwwwwwk',
  '.kwlllgk.kwrwrwk',
  '.kwlllgk.kwrrrwk',
  '.kllgggk.kwwrwwk',
  '.kkkkkkk..kkkkk.',
  'kkkkkkkkkkkkkkkk',
  'kttttttttttttttk',
  'kttttttttttttTTk',
  'kkkkkkkkkkkkkkkk',
  'kmmmmmmmmmmmmmmk',
  'kmMMMMmmmmMMMMmk',
  'kmMmmMmmmmMmmMmk',
  'kmMMMMmmmmMMMMmk',
  'kMMMMMMMMMMMMMMk',
  'kkkkkkkkkkkkkkkk',
  '.kk..........kk.',
], { outline: false }]);

// 긴 진열장(두 칸): 위아래 세 자리씩. 카페에서는 빈 진열장(longcase_empty) 위에 만들어 둔 것을 작게 줄여 올린다(CASE_SLOTS의 자리, 8×8칸)
const SWEETS = [
  ['...rr...', '..wrrw..', '.wwwwww.', '.yyyyyy.', '.rrrrrr.', '.wwwwww.', '.yyyyyy.', 'llllllll'],
  ['........', '..BBBB..', '.BBBBBB.', '.bbbbbb.', '.BBBBBB.', '.bbbbbb.', '.BBBBBB.', 'llllllll'],
  ['........', '........', '..aaaa..', '.yyyyyy.', '.yyyyyy.', '.yyyyyy.', '.tttttt.', 'llllllll'],
  ['........', '........', '..aaaa..', '.aaTaaa.', 'aaTaaTaa', 'aa....aa', '........', 'llllllll'],
  ['........', '..BBBB..', '.BBaBBB.', '.BBBBaB.', '..cccc..', '..cCcC..', '..cccc..', 'llllllll'],
  ['........', '........', '...r.r..', '.rryrrr.', '.yyyyyy.', '.tttttt.', '..tttt..', 'llllllll'],
];
const shelf = row => SWEETS[0].map((_, y) => `l${x('.', 1)}${row.map(cake => (cake ? cake[y] : x('.', 8))).join('.')}.l`.replace(/\./g, 'z'));
const longcase = (top, low) => [x('l', 30), ...shelf(top), x('l', 30), ...shelf(low), x('l', 30), x('t', 30), `${x('t', 28)}TT`, `${x('wwmm', 7)}ww`, x('c', 30), `.BB${x('.', 24)}BB.`];
const NONE = [null, null, null];
add('longcase', longcase(SWEETS.slice(0, 3), SWEETS.slice(3)), { pal: { z: '#dff1fb' } }, { w: 32 });
add('longcase_empty', longcase(NONE, NONE), { pal: { z: '#dff1fb' } }, { w: 32 });
export const CASE_SLOTS = [[3, 2], [12, 2], [21, 2], [3, 11], [12, 11], [21, 11]];

// ───── 손님이 쓰는 것 ─────

// 손에 든 책(겉표지가 보인다)과 책장을 넘기는 순간
small('cf_book', ['...........', '.www...www.', 'rwwwwRwwwwr', 'rrrrrRrrrrr', 'rryyrRryyrr', 'rrrrrRrrrrr', '.rrrrRrrrr.']);
small('cf_book_b', ['....ww.....', '.wwwww.www.', 'rwwwwRwwwwr', 'rrrrrRrrrrr', 'rryyrRryyrr', 'rrrrrRrrrrr', '.rrrrRrrrr.']);
// 노트북: 옆(왼쪽 손님의 것), 뚜껑 쪽, 화면 쪽
small('cf_laptop_side', ['.........lg', '........ulg', '........lg.', '.......ulg.', '.......lg..', 'llllllllg..', 'gggggggg...']);
small('cf_laptop', ['llllllllll', 'llllwwllll', 'llllwwllll', 'llllllllll', 'gggggggggg']);
small('cf_laptop_back', ['gggggggggg', 'guwwuuuuug', 'guuuwwwuug', 'guwwwuuuug', 'gggggggggg', 'llllllllll']);
small('cf_mug', ['wwwwww..', 'wbccbwww', 'wwwwww.w', 'wwwwwwww', 'wwwwww..', '.llll...']);
// 무릎에 덮은 담요
small('cf_lap', ['.rwrrwrrwrr.', 'rrrrrrrrrrrr', 'rwrrwrrwrrwr', 'rrrrrrrrrrrr', 'RwRRwRRwRRwR', 'w.w.w.w.w.w.']);
small('cf_hat', ['..y..', '..y..', '..r..', '.rry.', '.yrr.', 'rryrr', 'ryrrr']);
small('cf_phone', ['KKKK', 'KuuK', 'KuuK', 'KKKK', 'KKKK']);
// 생일 케이크: 촛불이 흔들리는 두 모습, 끈 모습
const CAKE = ['..r..u..n..p.', 'wwwwwwwwwwwww', 'wpwwpwwpwwpww', 'ppppppppppppp', 'pwppwppwppwpp', 'wwwwwwwwwwwww', 'lllllllllllll'];
small('cf_cake', ['..a..y..a..y.', '..y..y..y..y.', ...CAKE]);
small('cf_cake_b', ['..y..a..y..a.', '..y..y..y..y.', ...CAKE]);
small('cf_cake_out', ['.............', '.............', ...CAKE]);
// 신청곡의 음표
small('cf_note', ['..o..', '..oo.', '..o.o', '..o..', 'ooo..', 'ooo..']);
small('cf_notes', ['yyyyyy', 'y....y', 'y....y', 'yy..yy', 'yy..yy'].map(r => `.${r}`));
// 우유를 붓는 주전자(주둥이가 왼쪽 아래)
small('cf_pitcher', ['.....ggggg....', '....gllllllg..', '...gwllllllgg.', '..gwllllllg.gg', '.gwllllllg...g', 'wwllllllg...gg', 'ww.lllllggggg.', 'w...gggg......']);

// ───── 말풍선 ─────

// 메뉴의 카페라테와 헷갈리지 않게 위에서 본 잔으로 그린다
addIcon('i_coffee', ['..wwwwwwww....', '.wwbbbbbbww...', 'wwbbbbbbbbww..', 'wbbccbbccbbwww', 'wbccccccccbw.w', 'wbccccccccbw.w', 'wbbccccccbbwww', 'wwbbccccbbww..', '.wwbbccbbww...', '..wwwwwwww....', '...llllll.....']);
addIcon('i_half', ['..rr.....rr..', '.rrr.....rrr.', 'wwwwww.wwwwww', 'yyyyyy.yyyyyy', 'wwwwww.wwwwww', 'rrrrrr.rrrrrr', 'cyyyyc.cyyyyc', 'wwwwww.wwwwww', 'llllll.llllll']);
addIcon('i_blanket', ['.rrrrrrrrrrrr.', 'rwrrwrrwrrwrrr', 'rrrrrrrrrrrrrr', 'rwrrwrrwrrwrrr', 'RRRRRRRRRRRRRR', 'rrrrrrrrrrrrrr', 'rwrrwrrwrrwrrr', 'RRRRRRRRRRRRRR', '.w.w.w.w.w.w..']);
addIcon('i_plug', ['..g....g....', '..g....g....', '.wwwwwwww...', '.wwwwyyww...', '.wwwyyyww...', '.wwyyyyyw...', '.wwwyyywl...', '..wyywwl....', '...wwll.....', '....ww...ww.', '.....wwwww..']);
addIcon('i_taste', ['..........l.l.', '.........l.l.l', '..rr.....lllll', '.rrrr.....ll..', 'wwwwwwww.ll...', 'wwwwwwwwll....', 'yyyyyyyyy.....', 'rrrrrrrrr.....', 'yyyyyyyyy.....', 'wwwwwwwww.....', 'lllllllll.....']);
addIcon('i_candle', ['.....a......', '....aya.....', '.....y......', '....uwu.....', '....wuw.....', '.pppppppppp.', 'pwppwppwppwp', 'wwwwwwwwwwww', 'cyyyyyyyyyyc', 'wwwwwwwwwwww', 'CCCCCCCCCCCC']);
addIcon('i_song', ['....ooooooooo', '....ooooooooo', '....o.......o', '....o.......o', '....o.......o', '....o.......o', '.oooo....oooo', 'oaooo...oaooo', 'ooooo...ooooo', '.ooo.....ooo.']);

// 커피 말풍선 옆에 붙는 "꾹" 표시(누르고 있으면 된다는 것을 처음 몇 번 알려 준다)
const PRESS = ['.####.###.', '....#...#.', '....#...#.', '##########', '....##....', '.....#....', '.########.', '........#.', '........#.', '........#.'];
small('i_press', ['.oooooooooo.', ...PRESS.map(r => `o${r.replace(/#/g, 'w').replace(/\./g, 'o')}o`), '.oooooooooo.']);

export const CAFE_ART = ART;

// ───── 라테 아트 ─────

// 위에서 본 잔(26×22). 우유 거품과 커피 색 다섯 가지(0이 가장 어둡다)로만 그린다.
const CUP = 22, MID = CUP / 2 - 0.5;
const SHADES = { 0: '#5b3820', 1: '#8a5a36', 2: '#c99563', 3: '#f0d2a4', 4: '#fff1d6' };
export const LATTE_PAL = { ...SHADES, d: '#a9713f', q: '#d98a6a' }; // d 크레마, q 내민 혀
const HEART = ['..44...44..', '.4444.4444.', '44444444444', '44444444444', '44444444444', '.444444444.', '..4444444..', '...44444...', '....444....', '.....4.....'];
const LEAF = ['.....4.....', '....444....', '...4.4.4...', '..44.4.44..', '..4.444.4..', '.44..4..44.', '.4..444..4.', '.44.4.4.44.', '..444.444..', '.....4.....', '.....4.....'];
const lum = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
// 털의 밝기를 커피 색으로 바꾼다. 거품 위에 코코아 가루로 그린 것처럼 보인다.
const shadeOf = (ch, pal) => ('enz'.includes(ch) ? '0' : ch === 'p' ? 'q' : String(Math.min(4, Math.max(1, Math.round(lum(pal[ch]) * 4.2)))));

// art: heart 하트, leaf 나뭇잎, face 친구의 얼굴({ rows, pal }), 없으면 커피만. fill: 얼마나 부었는지(0~1, 위에서부터 그려진다)
export function latteRows(art, face, fill = 1) {
  const grid = Array.from({ length: CUP }, () => Array(CUP + 4).fill('.'));
  const lay = (rows, x0, y0, tone = ch => ch) => rows.forEach((r, y) => [...r].forEach((ch, i) => { if (ch !== '.' && y < rows.length * fill) grid[y0 + y][x0 + i] = tone(ch); }));
  for (let y = 0; y < CUP; y++) {
    for (let i = 0; i < CUP + 4; i++) { // 손잡이
      const q = Math.hypot(i - 20, (y - 10.5) * 1.1);
      if (i >= 20 && q <= 4.9 && q > 1.4) grid[y][i] = q > 3.9 || q < 2.2 ? 'k' : 'w';
    }
    for (let i = 0; i < CUP; i++) {
      const q = Math.hypot(i - MID, y - MID);
      if (q <= 10.7) grid[y][i] = q > 9.7 ? 'k' : q > 8.3 ? (y > MID + 5 ? 'l' : 'w') : q > 7.6 ? '1' : art === 'face' && q <= 7.1 ? '4' : 'd';
    }
  }
  if (art === 'heart') lay(HEART, 5, 6);
  if (art === 'leaf') lay(LEAF, 5, 5);
  if (art === 'face') {
    const { rows, pal } = face, w = rows[0].length, h = rows.length, x0 = Math.round(MID - w / 2 + 0.5), y0 = Math.round(MID - h / 2 + 0.5) - 1;
    const solid = (i, y) => !!rows[y]?.[i] && rows[y][i] !== '.';
    for (let y = -1; y <= h; y++) for (let i = -1; i <= w; i++) if (!solid(i, y) && (solid(i - 1, y) || solid(i + 1, y) || solid(i, y - 1) || solid(i, y + 1))) grid[y0 + y][x0 + i] = '1';
    lay(rows, x0, y0, ch => shadeOf(ch, pal));
  }
  return grid.map(r => r.join(''));
}
