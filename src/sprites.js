// 픽셀 스프라이트. 글자 하나가 픽셀 하나이고, PAL이 글자를 색으로 바꾼다.
// 새 그림을 추가할 때는 def()로 등록하면 된다. outline 기본값은 true(바깥선 자동 추가).
// 1.9.0에서 더한 가구와 벽 장식은 sprites-furn.js에, 2.3.0에서 더한 앞 가게 그림은 sprites-shops.js에, 목욕탕 그림은 sprites-bath.js에, 손님은 sprites-people.js에 있다.
// 카페는 sprites-cafe.js에, 옷가게의 가구는 sprites-clothes.js에, 사람과 강아지가 입는 옷은 sprites-wear.js에 있다.
import { FURN_ART, icon } from './sprites-furn.js';
import { SHOP_ART } from './sprites-shops.js';
import { CUSTOMER_LOOKS, PERSON_POSES, person, bustOf, darker } from './sprites-people.js';
import { BATH_ART, MORE_FUR, dirty, wet, fluff, headOf } from './sprites-bath.js';
import { CAFE_ART, LATTE_PAL, latteRows } from './sprites-cafe.js';
import { CLOTHES_ART } from './sprites-clothes.js';
import { dressed, petDress, rackParts, onMannequin } from './sprites-wear.js';
import { TINTS, HANBOK_SKIRT } from './data.js';
import { MIXES, madeIt } from './mix.js';

export const PAL = {
  k: '#3b2b2b', K: '#1e1616',
  w: '#fff7ea', c: '#fbe3bf', C: '#e9c48e',
  o: '#f58a1f', O: '#cf6410', a: '#ffb35c',
  y: '#ffd34d', Y: '#e0a520',
  r: '#e2432c', R: '#a82a1c',
  p: '#f7a8a0', P: '#e07a78',
  g: '#8f929c', G: '#5f626e', l: '#cfd2d9',
  b: '#9a6842', B: '#6b4329', t: '#d19a62', T: '#b47b46',
  n: '#66ad5c', N: '#3f7a45',
  u: '#8cc4ee', U: '#5b9bd8',
  m: '#9bdccb', M: '#63b3a0',
  s: '#f8cfa6', e: '#2a1f1f',
  // 손님마다 바뀌는 색(머리 h, 옷 v/V, 바지 j)의 기본값
  h: '#4a3328', v: '#6aa0e0', V: '#3f6fb3', j: '#3d4a6b',
};

const RAW = {};

function def(name, rows, opts = {}) {
  const w = rows[0].length;
  for (const [i, r] of rows.entries()) {
    if (r.length !== w) throw new Error(`sprite ${name}: row ${i} is ${r.length} wide, expected ${w}`);
  }
  RAW[name] = { rows, outline: opts.outline !== false, pal: opts.pal || null };
}

function withOutline(rows) {
  const h = rows.length, w = rows[0].length;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rows[y][x] !== '.';
  return rows.map((r, y) => [...r].map((ch, x) =>
    ch === '.' && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) ? 'k' : ch
  ).join(''));
}

// ───── 가구 ─────

const TABLE_ROWS = [
  '................',
  '....tttttttt....',
  '..tttttttttttt..',
  '..tttttttttttt..',
  '..tttttttttttt..',
  '..tttttttttttT..',
  '..TtttttttttTT..',
  '....TTTTTTTT....',
  '......BBBB......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.....BBBBBB.....',
  '................',
  '................',
  '................',
];
def('table', TABLE_ROWS);
def('table_white', TABLE_ROWS, { pal: { t: PAL.w, T: PAL.l, B: PAL.g } });
def('table_orange', TABLE_ROWS, { pal: { t: PAL.a, T: PAL.o, B: PAL.G } });
def('table_check', [
  '................',
  '....wwrrwwrr....',
  '..rrwwrrwwrrww..',
  '..wwrrwwrrwwrr..',
  '..wwrrwwrrwwrr..',
  '..rrwwrrwwrrww..',
  '..RRccRRccRRcc..',
  '..ccRRccRRccRR..',
  '...cRRccRRccR...',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.....BBBBBB.....',
  '................',
  '................',
  '................',
]);

def('stool', [
  '................',
  '................',
  '................',
  '................',
  '................',
  '....aooooooo....',
  '....oooooooO....',
  '....OOOOOOOO....',
  '.....B....B.....',
  '.....B....B.....',
  '.....B....B.....',
  '.....B....B.....',
  '................',
  '................',
  '................',
  '................',
]);

// 화구의 팬은 비어 있다. 만드는 음식은 render.js의 panFood가 4~6번 줄에 얹는다.
const STOVE_TOP = [
  '................',
  '................',
  '................',
  '...kkkkkkkkkk...',
  '..kGGGGGGGGGGk..',
  '.kkGgGGGGGGGGkk.',
  '...kGGGGGGGGk...',
  '...kgggggggGk...',
  '...kGGGGGGGGk...',
  'kkkkkkkkkkkkkkkk',
  'kcccccccccccccck',
  'kccccccccccccCCk',
  'kkkkkkkkkkkkkkkk',
  'koKooKooooKooKok',
  'kooooooooooooook',
  'kokkkkkkkkkkkkok',
];
const STOVE_BOTTOM = [
  'kokkkkkkkkkkkkok',
  'kooooooooooooook',
  'kOOOOOOOOOOOOOOk',
  'kkkkkkkkkkkkkkkk',
  '.kk..........kk.',
];
def('stove', [...STOVE_TOP,
  'kokGGGGGGGGGGkok',
  'kokGlGGGGGGGGkok',
  'kokGGGGGGGGGGkok',
  ...STOVE_BOTTOM], { outline: false });
def('stove_on', [...STOVE_TOP,
  'kokryaayyaayrkok',
  'kokyayyaayyaykok',
  'kokayyaayyaaykok',
  ...STOVE_BOTTOM], { outline: false });

// PC방의 만드는 기구: 라면 조리기. 노란 냄비가 올라가 있고, 켜지면 뚜껑이 열려 라면이 끓고 화면에 시간이 나온다.
const COOKER = (lid, screen) => [
  '................',
  ...lid,
  '..kkkkkkkkkkkk..',
  '.kkywyyyyyyYkkk.',
  '.k.kwyyyyyyYk.k.',
  '...kyyyyyyyYk...',
  '...kkkkkkkkkk...',
  'kkkkkkkkkkkkkkkk',
  'kllllllllllllllk',
  'kllllllllllllggk',
  'kkkkkkkkkkkkkkkk',
  'koooooooooooooOk',
  'kokkkkkkkkkooook',
  `kok${screen[0]}korrok`,
  `kok${screen[1]}kooook`,
  `kok${screen[2]}konnok`,
  'kokkkkkkkkkooook',
  'koooooooooooooOk',
  ...STOVE_BOTTOM.slice(1),
];
const STEEL = { o: '#7a86a8', O: '#5b6688' };
def('cooker', COOKER(['.......kk.......', '....kkkyykkk....', '...kywyyyyyYk...'], ['GGGGGGG', 'GlGGGGG', 'GGGGGGG']), { outline: false, pal: STEEL });
def('cooker_on', COOKER(['................', '....rkyykrkk....', '...kryyryyryk...'], ['rGrrGrr', 'rGGrGrG', 'rGrrGrr']), { outline: false, pal: STEEL });

const PLANT_ROWS = [
  '................',
  '......nn........',
  '.....nNnn.nn....',
  '....nnnNnnnnn...',
  '...nnnnnNnnNnn..',
  '..nnNnnnnnnnnn..',
  '..nnnNnnnNnnnn..',
  '..nnnnnnnnNnnn..',
  '..nNnnnNnnnnNn..',
  '...nnnnnNnnnn...',
  '....nnNnnnnn....',
  '.....nnnNnn.....',
  '.......BB.......',
  '.......BB.......',
  '....aooooooO....',
  '....ooooooOO....',
  '.....oooooO.....',
  '.....oooooO.....',
  '.....ooooOO.....',
  '.....OOOOOO.....',
  '................',
];
def('plant', PLANT_ROWS);
def('blossom', PLANT_ROWS, { pal: { n: PAL.p, N: '#fbd0dc' } }); // 봄 한정: 벚꽃 화분
def('maple', PLANT_ROWS, { pal: { n: '#e8632c', N: '#f5a13a' } }); // 가을 한정: 단풍 화분

def('flower', [
  '................',
  '.....oo...yy....',
  '....oyyo.yooy...',
  '....oyyo.yooy...',
  '.....oo...yy....',
  '..oo..n....n....',
  '.oyyo.n.oo.n....',
  '.oyyo.nnyyon....',
  '..oo..noyyon....',
  '...n..n.oo.n....',
  '...nn.n..n.n....',
  '....nnnnnnnn....',
  '.....nNnnNn.....',
  '....wccccccC....',
  '....ccccccCC....',
  '.....cccccC.....',
  '.....cccccC.....',
  '.....ccccCC.....',
  '.....CCCCCC.....',
  '................',
]);

const LAMP_ROWS = [
  '................',
  '.....aaaaaa.....',
  '....aaoooooo....',
  '....aooooooo....',
  '...aooooooooO...',
  '...ooooooooOO...',
  '..oooooooooOOO..',
  '..OOOOOOOOOOOO..',
  '......yyyy......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.......BB.......',
  '.....BBBBBB.....',
  '....BBBBBBBB....',
  '................',
];
def('lamp', LAMP_ROWS);
def('lamp_mint', LAMP_ROWS, { pal: { a: '#d6f5ec', o: PAL.m, O: PAL.M } });

def('lamp_mush', [
  '................',
  '.....rrrrrr.....',
  '....rrwrrrrr....',
  '...rrrrrrwrrr...',
  '...rwrrrrrrrr...',
  '...rrrrrwrrrR...',
  '....RRRRRRRR....',
  '......cccc......',
  '......cccc......',
  '......cccC......',
  '.....ccccCC.....',
  '................',
]);

def('lantern', [
  '................',
  '.......gg.......',
  '......gggg......',
  '.....GGGGGG.....',
  '.....lyyyyl.....',
  '.....lyaayl.....',
  '.....lyaayl.....',
  '.....lyaayl.....',
  '.....lyyyyl.....',
  '.....GGGGGG.....',
  '....GGGGGGGG....',
  '................',
]);

def('candle', [
  '................',
  '.......y........',
  '......yay.......',
  '......yay.......',
  '.......B........',
  '......cccc......',
  '......cwcc......',
  '......cwcc......',
  '......cccc......',
  '......cccC......',
  '....YYYYYYYY....',
  '.....YYYYYY.....',
  '................',
]);

// ───── 값비싼 가구: 그림 두 장을 번갈아 보여서 움직인다 ─────

const AQUARIUM = fish => [
  '................',
  '..llllllllllll..',
  '..uuuuuuuuuuuu..',
  ...fish,
  '..unnuuuuuuunu..',
  '..CCCCCCCCCCCC..',
  '..BBBBBBBBBBBB..',
  '..B..........B..',
  '..B..........B..',
  '................',
];
def('aquarium', AQUARIUM([
  '..uouoouuuuuwu..',
  '..uuooouuyyuyu..',
  '..uouoouuyyyuu..',
  '..uuuuuuuyyuyu..',
  '..unuuuuuuuuuu..',
]));
def('aquarium_b', AQUARIUM([
  '..uuouoouyyuyu..',
  '..uuuooouyyyuu..',
  '..uuouoouyyuyu..',
  '..uuuuuuuuuwuu..',
  '..unuuuuuuuuuu..',
]));

const FIREPLACE = flames => [
  '................',
  '.bbbbbbbbbbbbbb.',
  '.BBBBBBBBBBBBBB.',
  '..rrRrrrrRrrrr..',
  '..rRrrrRrrrrRr..',
  '..rrKKKKKKKKrr..',
  '..RrKKKKKKKKrR..',
  ...flames,
  '..rrKBBBBBBKrr..',
  '..CCCCCCCCCCCC..',
  '................',
];
def('fireplace', FIREPLACE([
  '..rrKKKyKKKKrr..',
  '..rRKKyoyKKKRr..',
  '..rrKKoyoyKKrr..',
  '..RrKyoooyoKrR..',
]));
def('fireplace_b', FIREPLACE([
  '..rrKKKKyKKKrr..',
  '..rRKKoyoKKKRr..',
  '..rrKKyoyoKKrr..',
  '..RrKoyoooyKrR..',
]));

const FOUNTAIN = (spray, pool) => [
  '................',
  ...spray,
  '.......ll.......',
  '.....llllll.....',
  '....luuuuuul....',
  '.....gllllg.....',
  '.......ll.......',
  '.......ll.......',
  '..llllllllllll..',
  '..luuuuuuuuuul..',
  pool,
  '..gllllllllllg..',
  '...gggggggggg...',
  '................',
];
def('fountain', FOUNTAIN(['.......ww.......', '......wuuw......', '.....w.uu.w.....'], '..luuwuuuuwuul..'));
def('fountain_b', FOUNTAIN(['.......uu.......', '.....wuuuuw.....', '....w..uu..w....'], '..luuuuwuuuuul..'));

// 도장 가게에서만 받는 가구
const MUSICBOX = dancer => [
  '................',
  ...dancer,
  '...tttttttttt...',
  '...tTTTTTTTTt...',
  '...tTyTTTTyTt...',
  '...tTTTTTTTTt...',
  '...ttttttttttyy.',
  '...BBBBBBBBBB...',
  '................',
];
def('musicbox', MUSICBOX(['.......p........', '......ppp.......', '.......w........']));
def('musicbox_b', MUSICBOX(['........p.......', '.......ppp......', '........w.......']));

def('trophy', [
  '................',
  '....yyyyyyyy....',
  '..y.yyyyyyyy.y..',
  '..y.yyywyyyy.y..',
  '...yyyywyyyyy...',
  '.....yyyyyy.....',
  '......yyyy......',
  '.......YY.......',
  '.......YY.......',
  '.....YYYYYY.....',
  '....BBBBBBBB....',
  '....BBBBBBBB....',
  '................',
]);

// 레벨 11: 자판기. 간판과 단추 불빛이 번갈아 켜진다.
const VENDING = (sign, b1, b2, b3) => [
  '................',
  '..oooooooooooo..',
  `..o${sign}o..`,
  '..oooooooooooo..',
  '..owwwwwwwwooo..',
  `..owrwywnwwo${b1}o..`,
  '..owrwywnwwooo..',
  '..owwwwwwwwooo..',
  `..owuwpwmwwo${b2}o..`,
  '..owuwpwmwwooo..',
  '..owwwwwwwwooo..',
  `..ownwrwywwo${b3}o..`,
  '..ownwrwywwooo..',
  '..owwwwwwwwooo..',
  '..oooooooooooo..',
  '..oKKKKKKKKoGo..',
  '..oKKKKKKKKooo..',
  '..OOOOOOOOOOOO..',
  '..G..........G..',
  '................',
];
def('vending', VENDING('yayayayaya', 'y', 'G', 'y'));
def('vending_b', VENDING('ayayayayay', 'G', 'y', 'G'));

// 레벨 12(모든 것이 다 열리는 레벨) 기념: 황금 슈나우저 동상. 동물 친구 슈나우저(PET_ROWS)와 같은 모습을 금빛으로 칠했다.
// 두 번째 그림에는 몸통에 반짝임(q)이 있다.
const STATUE = body => [
  '................',
  '........G...G...',
  '.......GGgggGG..',
  '.......GgggggG..',
  '..g....gllgllg..',
  '..g....gegggeg..',
  '..ggggwwwwnwwww.',
  ...body,
  '.ggggggggg......',
  '..GG....GG......',
  '.cccccccccccccc.',
  '..CCCCCCCCCCCC..',
  '..cccccccccccc..',
  '..ccccYYYYcccc..',
  '..cccccccccccC..',
  '.CCCCCCCCCCCCCC.',
  '................',
];
const GOLD = { g: PAL.y, G: PAL.Y, l: '#fff3b0', w: '#ffe58a', e: '#9a6a12', n: '#9a6a12', p: PAL.Y, q: '#fffbe6' };
def('statue', STATUE(['.gggggwwwwwwwww.', '.ggggggwwwpwww..', '.gggggggwwwww...']), { pal: GOLD });
def('statue_b', STATUE(['.ggqggwwwwwwwww.', '.gqqqggwwwpwww..', '.ggqggggwwwww...']), { pal: GOLD });

// ───── 카페(2호점) 가구 ─────

def('table_marble', TABLE_ROWS, { pal: { t: '#eef1f6', T: '#c3cad6', B: PAL.K } });

def('menuboard', [
  '................',
  '...bbbbbbbbbb...',
  '...bKKKKKKKKb...',
  '...bKwwKKwwKb...',
  '...bKKKKKKKKb...',
  '...bKwwwwKKKb...',
  '...bKKKKKKKKb...',
  '...bKyyKKwwKb...',
  '...bKKKKKKKKb...',
  '...bbbbbbbbbb...',
  '...bb......bb...',
  '...b........b...',
  '..bb........bb..',
  '................',
]);

def('showcase', [
  '................',
  '..llllllllllll..',
  '..luuuuuuuuuul..',
  '..lurruwwuyyul..',
  '..lurruwwuyyul..',
  '..llllllllllll..',
  '..luuuuuuuuuul..',
  '..luppuBBuccul..',
  '..luppuBBuccul..',
  '..llllllllllll..',
  '..tttttttttttt..',
  '..tTTTTTTTTTTt..',
  '..tttttttttttt..',
  '..T..........T..',
  '................',
]);

// 네온 간판: 컵 모양 불빛(p)이 분홍과 하늘색으로 번갈아 켜진다.
const NEON_ROWS = [
  '................',
  '..KKKKKKKKKKKK..',
  '..KKKpKKpKKKKK..',
  '..KKKKpKKpKKKK..',
  '..KKppppppKKKK..',
  '..KKpKKKKppKKK..',
  '..KKpKKKKpKpKK..',
  '..KKpKKKKppKKK..',
  '..KKKppppKKKKK..',
  '..KKKKKKKKKKKK..',
  '.......GG.......',
  '.......GG.......',
  '.......GG.......',
  '.....GGGGGG.....',
  '................',
];
def('neon', NEON_ROWS, { pal: { p: '#ff7ac8' } });
def('neon_b', NEON_ROWS, { pal: { p: '#8ce0ff' } });

def('piano', [
  '................',
  '.BBBBBBBBBBBBBB.',
  '.BbbbbbbbbbbbbB.',
  '.BbBBBBBBBBBBbB.',
  '.BbBBBByyBBBBbB.',
  '.BbbbbbbbbbbbbB.',
  '.BBBBBBBBBBBBBB.',
  '.wKwKwwKwKwKwww.',
  '.wwwwwwwwwwwwww.',
  '.BBBBBBBBBBBBBB.',
  '.BB..........BB.',
  '.BB....yy....BB.',
  '.BB..........BB.',
  '................',
]);

// ───── 옷가게(3호점) 가구 ─────

// 옷을 입히는 몸통(입힌 옷은 mannequinSprite가 덧그린다). 어깨가 7번 줄에 있다.
def('mannequin', [
  '................',
  '......hooo......',
  '.....hhoooo.....',
  '.....hooooO.....',
  '.....ooooOO.....',
  '......OOOO......',
  '.......OO.......',
  '....hooooooO....',
  '...hhoooooooO...',
  '...hooooooooO...',
  '...hooooooooO...',
  '....hoooooOO....',
  '....hoooooOO....',
  '....hooooooO....',
  '...hooooooooO...',
  '...OOOOOOOOOO...',
  '.......tT.......',
  '.......tT.......',
  '.......tT.......',
  '.......tT.......',
  '.....ttttTT.....',
  '....tTTTTTTT....',
  '................',
], { pal: { h: '#fdf0d8', o: '#eed9b6', O: '#c9a67c' } });

def('shelf', [
  'kkkkkkkkkkkkkkkk',
  'kbbbbbbbbbbbbbbk',
  'kBrruuyBnnooBBBk',
  'kBrruuyBnnooBwBk',
  'kBrruuyBnnooBwBk',
  'kBrruuynnnooBwBk',
  'kbbbbbbbbbbbbbbk',
  'kBBBooBuunnrrBBk',
  'kBwBooBuunnrrBBk',
  'kBwBooyuunnrrBBk',
  'kBwBooyuunnrrBBk',
  'kbbbbbbbbbbbbbbk',
  'kBnnBBBByyrruuBk',
  'kBnnBglByyrruuBk',
  'kBnnBggByyrruuBk',
  'kBnnBggByyrruuBk',
  'kbbbbbbbbbbbbbbk',
  'kBBBBBBBBBBBBBBk',
  'kBBBBBBBBBBBBBBk',
  'kkkkkkkkkkkkkkkk',
  '.kk..........kk.',
], { outline: false });

def('rug', [
  '................',
  '.OOOOOOOOOOOOOO.',
  '.OccccccccccccO.',
  '.OcoooooooooocO.',
  '.OcoaaooooaaocO.',
  '.OcoaooyyooaocO.',
  '.OcoooyyyyooocO.',
  '.OcooyyccyyoocO.',
  '.OcooyyccyyoocO.',
  '.OcoooyyyyooocO.',
  '.OcoaooyyooaocO.',
  '.OcoaaooooaaocO.',
  '.OcoooooooooocO.',
  '.OccccccccccccO.',
  '.OOOOOOOOOOOOOO.',
  '................',
], { outline: false });

def('dogbed', [
  '................',
  '................',
  '................',
  '................',
  '................',
  '....oooooooo....',
  '..oooooooooooo..',
  '.oooccccccccooo.',
  '.ooccccccccccoo.',
  '.ooccccccccccoo.',
  '.oOoccccccccoOo.',
  '.OOooooooooooOO.',
  '..OOOOOOOOOOOO..',
  '................',
  '................',
  '................',
]);

// ───── 계절 한정 가구 ─────

// 트리의 전구(r, y, u)는 색을 서로 바꾼 그림(xmas_tree_b)과 번갈아 보여서 깜빡인다.
const XMAS_TREE_ROWS = [
  '................',
  '.......aa.......',
  '......aYYa......',
  '.......aa.......',
  '.......nn.......',
  '......nnnn......',
  '.....nnrnnn.....',
  '....nnnnnnun....',
  '.....nNnnnn.....',
  '....nnnnynnn....',
  '...nnrnnnnnnn...',
  '..nnnnnnNnnunn..',
  '....nNnnnnnn....',
  '...nnnynnnnrnn..',
  '..nnnnnnnNnnnnn.',
  '.nnunnnnnnnnynn.',
  '.nnnnnrnnnNnnnn.',
  '.......BB.......',
  '.......BB.......',
  '.....aooooO.....',
  '.....ooooOO.....',
  '......OOOO......',
  '................',
];
def('xmas_tree', XMAS_TREE_ROWS);
def('xmas_tree_b', XMAS_TREE_ROWS, { pal: { r: PAL.y, y: PAL.u, u: PAL.r } });

def('nav_alley', [ // 골목 단추: 차양을 단 가게
  '................',
  '................',
  '..oowwoowwooww..',
  '..oowwoowwooww..',
  '..oowwoowwooww..',
  '..OOllOOllOOll..',
  '..cccccccccccc..',
  '..cbbbbcUUUUUc..',
  '..cbbbbcUwUUUc..',
  '..cbbbbcUUUUUc..',
  '..cbbybccccccc..',
  '..cbbbbccccccc..',
  '..BBBBBBBBBBBB..',
  '................',
  '................',
  '................',
]);
def('gift_s', [ // 친구가 입에 문 선물
  '.........',
  '...y.y...',
  '....y....',
  '.rrryrrr.',
  '.rrryrrr.',
  '.yyyyyyy.',
  '.rrryrrr.',
  '.RRRYRRR.',
  '.........',
]);
def('gift', [
  '................',
  '................',
  '.....yy..yy.....',
  '....y..yy..y....',
  '.....yyyyyy.....',
  '...rrrryyrrrr...',
  '...rrrryyrrrr...',
  '...RRRRyyRRRR...',
  '...rrrryyrrrr...',
  '...rrrryyrrrr...',
  '...rrrryyrrrr...',
  '...RRRRYYRRRR...',
  '................',
  '................',
]);

def('snowman', [
  '................',
  '......GGGG......',
  '......GGGG......',
  '.....GGGGGG.....',
  '......wwww......',
  '.....wewwew.....',
  '.....wwwoow.....',
  '.....wwwwww.....',
  '.....rrrrrr.....',
  '......rr........',
  '....wwwwwwww....',
  '...wwwwGwwwww...',
  '...wwwwwwwwww...',
  '...wwwwGwwwww...',
  '...wwwwwwwwww...',
  '....wlwwwwlw....',
  '.....llllll.....',
  '................',
]);

def('pumpkin', [
  '................',
  '................',
  '.......NN.......',
  '.......N........',
  '....ooooNooo....',
  '...oaoooooooO...',
  '..oaooOoooOooO..',
  '..oaooOoooOooO..',
  '..ooooOoooOooO..',
  '..ooooOoooOooO..',
  '..ooooOoooOooO..',
  '...ooooOoOooO...',
  '....OOOOOOOO....',
  '................',
]);

def('fan', [
  '................',
  '.....llllll.....',
  '....lwuwwuwl....',
  '...lwuuwwuuwl...',
  '...lwwugguwwl...',
  '...lwwugguwwl...',
  '...lwuuwwuuwl...',
  '....lwuwwuwl....',
  '.....llllll.....',
  '.......gg.......',
  '.......gg.......',
  '.......gg.......',
  '.....GGGGGG.....',
  '....GGGGGGGG....',
  '................',
]);

// ───── 벽 장식 ─────

const DOOR_PANEL = 'kBtTttttttttTtBk';
def('door', [
  '.kkkkkkkkkkkkkk.',
  'kBBBBBBBBBBBBBBk',
  'kBttttttttttttBk',
  'kBtkkkkkkkkkktBk',
  'kBtkuuuuuuuuktBk',
  'kBtkuuwuuuuuktBk',
  'kBtkuwuuuuuUktBk',
  'kBtkuuuuuuUUktBk',
  'kBtkkkkkkkkkktBk',
  'kBttttttttttttBk',
  'kBtttttttttyytBk',
  'kBtttttttttyytBk',
  'kBttttttttttttBk',
  'kBtTTTTTTTTTTtBk',
  DOOR_PANEL, DOOR_PANEL, DOOR_PANEL, DOOR_PANEL, DOOR_PANEL, DOOR_PANEL,
  'kBtTTTTTTTTTTtBk',
  'kBttttttttttttBk',
  'kBBBBBBBBBBBBBBk',
  'kkkkkkkkkkkkkkkk',
], { outline: false });

// 열린 문. 문짝은 안쪽 왼편으로 젖혀져 있고, 열린 자리('.')에는 render.js가 바깥 하늘과 길을 그린다.
const DOOR_OPEN = 'kBTttk........Bk';
def('door_open', [
  '.kkkkkkkkkkkkkk.',
  'kBBBBBBBBBBBBBBk',
  ...Array(9).fill(DOOR_OPEN),
  'kBTtyk........Bk',
  ...Array(11).fill(DOOR_OPEN),
  'kkkkkkkkkkkkkkkk',
], { outline: false });

// 창문. 유리(가운데 24×15, '.')는 비워 두고 render.js가 그 뒤에 시각과 계절에 맞는 바깥 풍경을 그린다.
const winRow = (left, right) => `kb${left}bb${right}bk`;
const WIN_BAR = `k${'b'.repeat(26)}k`;
const WINDOW_ROWS = [
  'k'.repeat(28),
  WIN_BAR,
  winRow('ooooooooooo', 'ooooooooooo'),
  winRow('OoOoOoOoOoO', 'OoOoOoOoOoO'),
  winRow('ooo........', '........ooo'),
  winRow('oo.........', '.........oo'),
  winRow('oo.........', '.........oo'),
  winRow('o..........', '..........o'),
  winRow('o..........', '..........o'),
  WIN_BAR,
  winRow('o..........', '..........o'),
  winRow('o..........', '..........o'),
  winRow('oo.........', '.........oo'),
  winRow('oo.........', '.........oo'),
  winRow('ooo........', '...n....ooo'),
  winRow('ooo........', '..nNn...ooo'),
  winRow('oooo.......', '..TtT..oooo'),
  WIN_BAR,
  `k${'c'.repeat(24)}CCk`,
  'k'.repeat(28),
];
def('window', WINDOW_ROWS, { outline: false });
def('window_blue', WINDOW_ROWS, { outline: false, pal: { o: PAL.u, O: PAL.U } });
def('window_pink', WINDOW_ROWS, { outline: false, pal: { o: '#fbd0dc', O: PAL.P, c: PAL.w, C: PAL.l } });

// 작은 액자. 안쪽(14×12)에는 첫 번째 친구 얼굴을 그려 넣는다(render.js).
const FRAME_INNER = 'kycccccccccccccCyk';
def('frame', [
  'kkkkkkkkkkkkkkkkkk',
  'kyyyyyyyyyyyyyyyyk',
  ...Array(11).fill(FRAME_INNER),
  'kycCCCCCCCCCCCCCyk',
  'kyyyyyyyyyyyyyyyyk',
  'kkkkkkkkkkkkkkkkkk',
], { outline: false });

// 큰 액자. 안쪽(22×18, '.')에는 플레이어가 고른 사진이나 아래 기본 그림이 들어간다.
const PHOTO_EDGE = `ky${'Y'.repeat(24)}yk`;
def('photoframe', [
  'k'.repeat(28),
  `k${'y'.repeat(26)}k`,
  PHOTO_EDGE,
  ...Array(18).fill(`kyY${'.'.repeat(22)}Yyk`),
  PHOTO_EDGE,
  `k${'y'.repeat(26)}k`,
  'k'.repeat(28),
], { outline: false });

def('painting', [
  'uuuuuuuuuuuuuuuuuuuuuu',
  'uuuuuuuuuuuuuuuuwwuuuu',
  'uuuuyyuuuuuuuuuwwwwuuu',
  'uuuyyyyuuuuuuuuuuuuuuu',
  'uuuyyyyuuuuuuuuuuuuuuu',
  'uuuuyyuuuuuuuuuuuuuuuu',
  'uuuuuuuuuuuuNuuuuuuuuu',
  'uuuuuuuuuuuNNNuuuuuuuu',
  'uuuuuuuuuuNNNNNuuuuuuu',
  'uuuuunuuuNNNNNNNuuuuuu',
  'uuuunnnuNNNNNNNNNuuuuu',
  'uuunnnnnNNNNNNNNNNuuuu',
  'uunnnnnnnNNNNNNNNNNuuu',
  'unnnnnnnnnnNNNNNNNNNuu',
  'nnnnnnnnnnnnnnNNNNNNNn',
  'nnnnnnnnnnnnnnnnnnnnnn',
  'nnnonnnnnnnnnnnnpnnnnn',
  'nnnnnnnnnnonnnnnnnnnnn',
], { outline: false });

// ───── 동물 친구 ─────

// 몸은 옆모습, 얼굴은 정면. 모든 종이 같은 자리에 머리(7~13열)와 몸(1~9열)을 둬서 옷이 그대로 맞는다.
// 글자는 역할이다: g 털, G 어두운 털, l 밝은 무늬, s 줄무늬, w 흰 털, e 눈, n 코, p 분홍,
// f 앞다리, F 뒷다리, q 발. 색은 PET_PAL이 종마다 정한다.
const PET_ROWS = {
  schnauzer: [
    '................',
    '........G...G...',
    '.......GGgggGG..',
    '.......GgggggG..',
    '..g....gllgllg..',
    '..g....gegggeg..',
    '..ggggwwwwnwwww.',
    '.gggggwwwwwwwww.',
    '.ggggggwwwpwww..',
    '.gggggggwwwww...',
    '.ggggggggg......',
  ],
  maltese: [
    '................',
    '................',
    '........ggggg...',
    '.......ggggggg..',
    '..g...GgggggggG.',
    '..g...GgegggegG.',
    '..ggggGgggngggG.',
    '.gggggGggggggg..',
    '.gggggggggpgg...',
    '.ggggggggggg....',
    '.ggggggggg......',
  ],
  shiba: [
    '................',
    '.......g.....g..',
    '.......gg...gg..',
    '.gg....ggggggg..',
    '..g....glggglg..',
    '..g....gegggeg..',
    '..gggggwwgngww..',
    '.gggggwwwwwwww..',
    '.ggggggwwwpwww..',
    '.gggggggwwwww...',
    '.ggggggggg......',
  ],
  poodle: [
    '................',
    '........ggggg...',
    '.......GgggggG..',
    '.g.....GgggggG..',
    '.gg...GGgggggGG.',
    '..g...GGegggeGG.',
    '..ggggGGggnggGG.',
    '.ggggggGgggggG..',
    '.gggggggggpgg...',
    '.ggggggggggg....',
    '.ggggggggg......',
  ],
  cat: [
    '................',
    '.......g.....g..',
    '.......gp...pg..',
    '.g.....ggsgsgg..',
    '.g.....ggggggg..',
    '.g.....gegggeg..',
    '..gsgsgwwwnwww..',
    '.ggsgsggwwwww...',
    '.ggggggggwww....',
    '.gggggggggg.....',
    '.ggggggggg......',
  ],
  // 길고 굽슬굽슬한 귀(G)가 얼굴 양옆으로 늘어진다
  cocker: [
    '................',
    '................',
    '........ggggg...',
    '.......ggggggg..',
    '..g...GGgggggGG.',
    '..g...GGegggeGG.',
    '..ggggGGwwnwwGG.',
    '.gggggGGwwwwwGG.',
    '.gggggGgwwpwwgG.',
    '.ggggggGgwwwgG..',
    '.ggggggggg......',
  ],
  // 큰 귀, 이마의 흰 줄, 짧은 꼬리
  corgi: [
    '................',
    '......gg....gg..',
    '......ggg..ggg..',
    '.......ggwwwgg..',
    '.......ggwwwgg..',
    '..g....gewwweg..',
    '..gggggwwwnwww..',
    '.gggggwwwwwwww..',
    '.ggggggwwwpwww..',
    '.gggggggwwwww...',
    '.ggggggggg......',
  ],
  // 솜뭉치 같은 얼굴 털과 등 위로 말린 풍성한 꼬리
  pome: [
    '................',
    '........g...g...',
    '.......ggggggg..',
    '.gg...ggggggggg.',
    '.ggg..gGgggggGg.',
    '..gg..ggegggegg.',
    '..ggggggwwnwwgg.',
    '.gggggGgwwwwwgG.',
    '.ggggggGgwpwgG..',
    '.gggggggGgggG...',
    '.ggggggggg......',
  ],
  // 동그랗게 다듬은 큰 머리
  bichon: [
    '................',
    '........ggggg...',
    '.......ggggggg..',
    '......ggggggggg.',
    '..g..gggggggggg.',
    '..g..gggegggegg.',
    '..gggggggwnwggg.',
    '.gggggGgggggggg.',
    '.ggggggGggpggG..',
    '.gggggggGGGGG...',
    '.ggggggggg......',
  ],
  // 접힌 귀와 길고 풍성한 꼬리
  golden: [
    '................',
    '................',
    '........ggggg...',
    '.g.....ggggggg..',
    '.gg...GGgggggGG.',
    '..g...GGegggeGG.',
    '..ggggGgwwnwwgG.',
    '.ggggggwwwwwww..',
    '.gggggggwwpww...',
    '.ggggggggwww....',
    '.ggggggggg......',
  ],
  // 세 가지 색: 갈색 머리(g), 등의 검은 무늬(G), 늘어진 귀(l), 흰 주둥이·배·꼬리 끝(w)
  beagle: [
    '................',
    '................',
    '........ggggg...',
    '.w.....ggwwwgg..',
    '.g....lggwwwggl.',
    '..g...llewwwell.',
    '..GGGGlgwwnwwgl.',
    '.GGGGGgwwwwwww..',
    '.gGGGggwwwpww...',
    '.ggggggwwwww....',
    '.ggggwwwww......',
  ],
};
// 다리 길이가 종의 키를 정한다(안 적으면 보통). 큰 개는 배도 한 줄 두껍다. 머리와 몸은 위에서부터 같은 줄이라 옷은 그대로 맞는다.
const PET_SIZE = { corgi: 'low', maltese: 'low', pome: 'low', bichon: 'low', golden: 'tall', jindo: 'tall' };
const PET_LEGS = {
  low: { a: ['.qq.f..f.qq.....', '................'], b: ['..qq.ff.qq......', '................'] },
  mid: { a: ['.ff.F..F.ff.....', '.qq.f..f.qq.....', '................'], b: ['..ff.FF.ff......', '..qq.ff.qq......', '................'] },
  tall: { a: ['.ff.F..F.ff.....', '.ff.F..F.ff.....', '.qq.f..f.qq.....', '................'], b: ['..ff.FF.ff......', '..ff.FF.ff......', '..qq.ff.qq......', '................'] },
};
const legsOf = (id, legs) => PET_LEGS[PET_SIZE[id] || 'mid'][legs];
const bodyOf = (id, rows) => (PET_SIZE[id] === 'tall' ? [...rows, rows.at(-1)] : rows);
// 그림의 몇 칸만 바꾼다. edits: [[줄, 칸, '글자들'], …]
const patch = (rows, edits) => {
  const out = [...rows];
  for (const [y, x, chars] of edits) out[y] = out[y].slice(0, x) + chars + out[y].slice(x + chars.length);
  return out;
};
// 꼬리 흔들기: 꼬리 칸만 바꾼 그림 두 장(1, 2)을 번갈아 보여 준다.
const PET_TAILS = {
  schnauzer: [[[4, 1, 'g.']], [[4, 2, '.g']]],
  maltese: [[[4, 1, 'g.']], [[4, 2, '.g']]],
  shiba: [[[3, 1, 'gg.'], [4, 1, 'g.']], [[3, 1, '.gg']]],
  poodle: [[], [[3, 1, '..g'], [4, 1, '.gg']]],
  cat: [[], [[3, 1, '.g']]],
  cocker: [[[4, 1, 'g.']], [[4, 2, '.g']]],
  corgi: [[[5, 1, 'g.']], [[5, 2, '.g']]],
  pome: [[[3, 1, 'g..'], [4, 1, 'gg.']], [[3, 1, '.gg'], [4, 1, '.gg']]],
  bichon: [[[4, 1, 'g.']], [[4, 2, '.g']]],
  golden: [[[3, 1, 'g.'], [4, 1, 'g.']], [[3, 1, '.g'], [4, 1, '.g']]],
  beagle: [[], [[3, 1, '.w'], [4, 1, '.g']]],
};
// 기쁜 얼굴: 웃는 눈(z, 바깥으로 처진 ´ ｀ 모양)과 내민 혀. 눈은 모든 종이 5번 줄의 8, 12번 칸에 있다.
const HAPPY_EYES = [[5, 8, 'z'], [4, 9, 'z'], [4, 11, 'z'], [5, 12, 'z']];
const DOG_HAPPY = [...HAPPY_EYES, [9, 10, 'p']];
const PET_HAPPY = {
  schnauzer: DOG_HAPPY, maltese: DOG_HAPPY, shiba: DOG_HAPPY, poodle: DOG_HAPPY,
  cocker: DOG_HAPPY, corgi: DOG_HAPPY, pome: DOG_HAPPY, bichon: DOG_HAPPY, golden: DOG_HAPPY, beagle: DOG_HAPPY,
  cat: [...HAPPY_EYES, [7, 10, 'p']],
};
const DARK = '#1e1616', PINK = '#f7a8a0';
// 종 id → [몸 그림, 색]. data.js의 PETS와 id가 같아야 한다.
const PET_PAL = {
  schnauzer: ['schnauzer', { g: '#8f929c', G: '#5f626e', l: '#cfd2d9', s: '#8f929c', w: '#fff7ea', e: DARK, n: DARK, p: PINK, f: '#cfd2d9', F: '#5f626e', q: '#fff7ea' }],
  maltese: ['maltese', { g: '#fff7ea', G: '#e3d2b8', l: '#fff7ea', s: '#fff7ea', w: '#fff7ea', e: DARK, n: DARK, p: PINK, f: '#fff7ea', F: '#e3d2b8', q: '#fff7ea' }],
  shiba: ['shiba', { g: '#e8a04c', G: '#c27a2c', l: '#fbe3bf', s: '#e8a04c', w: '#fff3dc', e: DARK, n: DARK, p: PINK, f: '#f0b468', F: '#c27a2c', q: '#fff3dc' }],
  poodle: ['poodle', { g: '#a9713f', G: '#7a4c28', l: '#c48a55', s: '#a9713f', w: '#a9713f', e: DARK, n: DARK, p: PINK, f: '#a9713f', F: '#7a4c28', q: '#c48a55' }],
  cocker: ['cocker', { g: '#d9a15e', G: '#9c6634', l: '#d9a15e', s: '#d9a15e', w: '#f3d9ae', e: DARK, n: DARK, p: PINK, f: '#d9a15e', F: '#9c6634', q: '#f3d9ae' }],
  corgi: ['corgi', { g: '#e89a45', G: '#c27a2c', l: '#fff7ea', s: '#e89a45', w: '#fff7ea', e: DARK, n: DARK, p: PINK, f: '#fff7ea', F: '#e3d2b8', q: '#fff7ea' }],
  pome: ['pome', { g: '#f3b25e', G: '#d98f38', l: '#f3b25e', s: '#f3b25e', w: '#ffe8c2', e: DARK, n: DARK, p: PINK, f: '#f3b25e', F: '#d98f38', q: '#ffe8c2' }],
  bichon: ['bichon', { g: '#fffaf2', G: '#e2d6c4', l: '#fffaf2', s: '#fffaf2', w: '#fffaf2', e: DARK, n: DARK, p: PINK, f: '#fffaf2', F: '#e2d6c4', q: '#fffaf2' }],
  golden: ['golden', { g: '#e9bd6e', G: '#cf9a45', l: '#e9bd6e', s: '#e9bd6e', w: '#f6dca6', e: DARK, n: DARK, p: PINK, f: '#e9bd6e', F: '#cf9a45', q: '#f6dca6' }],
  beagle: ['beagle', { g: '#b9743c', G: '#3d2c27', l: '#8f5327', s: '#b9743c', w: '#fff7ea', e: DARK, n: DARK, p: PINK, f: '#fff7ea', F: '#e3d2b8', q: '#fff7ea' }],
  // 진돗개(백구)는 시바견과 같은 몸에 흰 털이다
  jindo: ['shiba', { g: '#fff8ec', G: '#e2d3bb', l: '#fff8ec', s: '#fff8ec', w: '#ffffff', e: DARK, n: DARK, p: PINK, f: '#fff8ec', F: '#e2d3bb', q: '#ffffff' }],
  cheese: ['cat', { g: '#f2a64a', G: '#d07f2a', l: '#f2a64a', s: '#d07f2a', w: '#fff3dc', e: DARK, n: PINK, p: PINK, f: '#f2a64a', F: '#d07f2a', q: '#fff3dc' }],
  tuxedo: ['cat', { g: '#3a3542', G: '#262229', l: '#3a3542', s: '#3a3542', w: '#fff7ea', e: '#ffd34d', n: PINK, p: PINK, f: '#3a3542', F: '#262229', q: '#fff7ea' }],
  graycat: ['cat', { g: '#8e97ab', G: '#6c7488', l: '#8e97ab', s: '#8e97ab', w: '#b3bbcb', e: '#2f7d46', n: '#5f626e', p: PINK, f: '#8e97ab', F: '#6c7488', q: '#b3bbcb' }],
};
export const PET_IDS = Object.keys(PET_PAL);
export const petPaw = id => PET_PAL[id][1].f; // 앞발 색(내민 발을 그릴 때)
// 웃는 눈은 털 색과 구분되는 색으로 긋는다(검은 턱시도 고양이는 눈 색 그대로).
const smileEyes = id => (id === 'tuxedo' ? '#ffd34d' : DARK);

// 웅크려 자는 모습: 둥글게 만 등 앞에 머리를 바닥에 내려놓고 꼬리를 감는다. 머리는 서 있는 그림(1~9줄, 6칸부터)에서 그대로 떼어 와서 종마다 알아볼 수 있다.
export const NAP_DROP = 3; // 머리를 내린 줄 수. 모자와 안경도 이만큼 내려 그리면 맞는다
const NAP_BACK = ['....gggggg......', '..gggggggggg....', '.gggggggggggg...', '.gggggggggggg...', 'ggggggggggggg...', 'ggggggggggggg...', 'ggggggggggggg...', '.gggggggggggg...']; // 등. 4~11줄
function curl(rows, cat, blanket) {
  const H = 13, out = Array.from({ length: H }, () => [...EMPTY]);
  // 등의 무늬는 서 있는 몸(6~10줄, 1~8칸)에서 가져온다. 담요(1, 술은 2)는 그 위를 덮는다.
  NAP_BACK.forEach((line, i) => [...line].forEach((ch, x) => {
    if (ch === '.') return;
    const fur = rows[6 + Math.round(i * 4 / 7)][Math.max(1, Math.min(8, x))];
    out[4 + i][x] = blanket && i >= 1 && i <= 6 && x <= 9 ? (i === 6 ? '2' : '1') : '.w'.includes(fur) ? 'g' : fur;
  }));
  for (const [y, x, chars] of cat ? [[11, 1, 'GG'], [12, 2, 'GGGGGG']] : [[11, 0, 'GG'], [12, 1, 'GGGG']]) [...chars].forEach((ch, i) => { out[y][x + i] = ch; }); // 앞으로 감은 꼬리
  // 머리 둘레에는 바깥선을 넣어 등과 갈라 보이게 한다.
  const head = (x, y) => (x >= 6 && y >= 1 && y <= 9 && !(x < 7 && y > 7) && rows[y][x] !== '.' ? rows[y][x] : null);
  for (let y = 0; y <= 9; y++) for (let x = 5; x < 16; x++) {
    const at = y + NAP_DROP, ch = head(x, y);
    if (ch) out[at][x] = ch === 'e' ? 'g' : ch;
    else if (y > 1 && out[at][x] !== '.' && (head(x + 1, y) || head(x - 1, y) || head(x, y + 1) || head(x, y - 1))) out[at][x] = 'k';
  }
  for (const x of [7, 8, 12, 13]) out[6 + NAP_DROP][x] = 'z'; // 감은 눈. 뜬 눈은 5번 줄의 8, 12번 칸에 있다
  return [...out.map(r => r.join('')), EMPTY];
}
// 자는 친구의 그림을 atlas에 만들어 두고 frame 이름(render.js의 petAt이 쓴다)을 돌려준다. blanket: 덮은 담요의 색, 없으면 안 덮는다.
export function napFrame(atlas, species, blanket) {
  const frame = `nap${blanket ? `|${blanket}` : ''}`, name = `pet_${species}_${frame}`;
  if (!atlas[name]) {
    const [body, pal] = PET_PAL[species];
    put(atlas, name, paint(withOutline(curl(PET_ROWS[body], body === 'cat', !!blanket)), { ...pal, z: smileEyes(species), ...(blanket && { 1: blanket, 2: darker(blanket) }) }, name));
  }
  return frame;
}
// 눈을 깜박인 순간의 그림. frame: 눈을 뜬 그림(a, b1 같은 것)
export function blinkFrame(atlas, species, frame) {
  const name = `pet_${species}_${frame}|blink`, src = RAW[`pet_${species}_${frame}`];
  if (!atlas[name]) put(atlas, name, paint(withOutline(src.rows), { ...src.pal, e: src.pal.G }, name));
  return `${frame}|blink`;
}

// 그림 이름은 pet_<종>_<다리 a|b><꼬리 없음|1|2><기쁜 얼굴이면 h>. 예: pet_shiba_a, pet_shiba_b2h
for (const [id, [body, basePal]] of Object.entries(PET_PAL)) {
  const pal = { ...basePal, z: smileEyes(id) };
  const rest = PET_ROWS[body];
  const tails = { '': rest, 1: patch(rest, PET_TAILS[body][0]), 2: patch(rest, PET_TAILS[body][1]) };
  for (const [tail, rows] of Object.entries(tails)) {
    for (const legs of ['a', 'b']) {
      def(`pet_${id}_${legs}${tail}`, [...bodyOf(id, rows), ...legsOf(id, legs)], { pal });
      def(`pet_${id}_${legs}${tail}h`, [...bodyOf(id, patch(rows, PET_HAPPY[body])), ...legsOf(id, legs)], { pal });
    }
  }
  def(`pet_${id}_flop`, [...bodyOf(id, rest), ...legsOf(id, 'a')], { pal: { ...pal, e: pal.G } }); // 빵야: 눈을 감고 뒤집혀 눕는다
  def(`face_${id}`, icon(faceOf(id)), { pal }); // 웃는 얼굴만(카페의 말풍선과 직원 소개판)
}
// 몸에서 뗀 웃는 얼굴. 몸통이 붙어 있는 줄(6~9)은 얼굴이 시작하는 칸부터 떼고, 둘레의 빈 줄과 칸은 버린다.
function faceOf(id) {
  const [body] = PET_PAL[id], from = {
    schnauzer: [6, 6, 7, 8], maltese: [6, 6, 8, 9], shiba: [7, 7, 7, 8], poodle: [6, 7, 8, 9], cat: [7, 7, 8, 16], cocker: [6, 6, 6, 7],
    corgi: [7, 6, 7, 8], pome: [6, 6, 7, 8], bichon: [5, 6, 7, 8], golden: [6, 7, 8, 9], beagle: [6, 6, 7, 8],
  }[body];
  const rows = patch(PET_ROWS[body], PET_HAPPY[body]).slice(1, 10).map((r, i) => { const at = from[i - 5] ?? 5; return '.'.repeat(at) + r.slice(at); });
  const used = [...Array(16).keys()].filter(x => rows.some(r => r[x] !== '.'));
  return rows.map(r => r.slice(used[0], used.at(-1) + 1)).filter(r => /[^.]/.test(r));
}

// ───── 옷 ─────
// 동물 그림과 같은 16칸 폭으로, 그 위에 겹쳐 그린다.

// 모자: 7줄이 동물 그림의 -3~3번 줄에 놓인다. (머리 꼭대기가 2번 줄)
const hat = (name, rows) => def(`wear_${name}`, ['................', ...rows, '................']);
hat('hat_ribbon', [
  '................',
  '................',
  '................',
  '........oo.oo...',
  '........ooOoo...',
]);
hat('hat_chef', [
  '........wwwww...',
  '.......wwwwwww..',
  '.......wwwwwww..',
  '........wwwww...',
  '........lllll...',
]);
hat('hat_straw', [
  '................',
  '.........yyy....',
  '........yyyyy...',
  '........ooooo...',
  '......yyyyyyyYY.',
]);
hat('hat_beret', [
  '................',
  '..........r.....',
  '.........rrr....',
  '.......rrrrrrr..',
  '........RRRRR...',
]);
hat('hat_crown', [
  '................',
  '................',
  '........y.y.y...',
  '........yyyyy...',
  '........yryry...',
]);
hat('hat_santa', [
  '..........r.....',
  '.........rrr....',
  '........rrrrrw..',
  '........rrrrr...',
  '.......wwwwwww..',
]);
hat('hat_antler', [
  '................',
  '.......b.b.b.b..',
  '........bb.bb...',
  '.........b.b....',
  '........rrrrr...',
]);
// 2.0.0에서 더한 모자
hat('hat_cap', ['................', '.........uuu....', '........uuuuu...', '........uwuuu...', '........UUUUUUU.']);
hat('hat_party', ['..........y.....', '..........r.....', '.........rwr....', '.........wrw....', '........rwrwr...']);
hat('hat_bear', ['................', '.......bb...bb..', '.......bTbbbTb..', '........bbbbb...', '.......bbbbbbb..']);
hat('hat_gat', ['................', '.........KKK....', '.........KKK....', '.........KKK....', '......KKKKKKKKK.']);
hat('hat_halo', ['................', '........yyyyy...', '.......yy...yy..', '........YYYYY...', '................']);
hat('hat_flower', [
  '................',
  '................',
  '................',
  '........p...p...',
  '.......pypnpyp..',
]);

// 목과 옷: 동물 그림의 0~10번 줄과 그대로 겹친다. 몸 안쪽에만 칠하므로 바깥선은 없다.
const EMPTY = '................';
const onBody = (name, rows) => def(`wear_${name}`, [...Array(11 - rows.length).fill(EMPTY), ...rows], { outline: false });
onBody('neck_scarf', ['.......o........', '......oooO......']);
onBody('neck_bow', ['.......rRr......']);
onBody('neck_bell', ['......rryr......']);
onBody('neck_pearl', ['......wlwl......']);
onBody('body_hanbok', ['..ryun..........', '.ryunp..........', '.mmmmmm.........', '.mmmmmm.........', '.MMMMMMMM.......']);
onBody('body_hoodie', ['..nnnn..........', '.nnnnn..........', '.nnwwnn.........', '.nnnnnn.........', '.NNNNNNNN.......']);
// 2.7.0에서 더한 옷: 옷가게에서 손님의 강아지가 입는 것과 같은 그림이다. 나만의 옷(mix.js의 CLOTHS)에 없는 색으로 만든다.
for (const [id, it] of Object.entries({
  body_tee: { shape: 'tee', tint: 'navy', print: 'heart' }, body_knit: { shape: 'vest', tint: 'purple' }, body_dress: { shape: 'dress', tint: 'mint' }, body_coat: { shape: 'coat', tint: 'black' },
})) { const { rows, pal } = petDress(it); def(`wear_${id}`, rows, { outline: false, pal }); }
onBody('body_stripe', [
  '..owow..........',
  '.wowow..........',
  '.wowowo.........',
  '.wowowo.........',
  '.wowowowo.......',
]);
onBody('body_apron', [
  '..wwww..........',
  '.wwwww..........',
  '.wwooww.........',
  '.wwooww.........',
  '.llllllll.......',
]);
onBody('body_raincoat', [
  '..yyyy..........',
  '.yyyyy..........',
  '.yyyyyy.........',
  '.yyYyyy.........',
  '.YYYYYYYY.......',
]);
onBody('body_sweater', [
  '..pPpP..........',
  '.pPpPp..........',
  '.PpPpPp.........',
  '.pPpPpP.........',
  '.PpPpPpPp.......',
]);
onBody('body_santa', [
  '..rrrr..........',
  '.rrrrr..........',
  '.rrrrrr.........',
  '.kkykkk.........',
  '.wwwwwwww.......',
]);

// 얼굴: 눈은 모든 종이 5번 줄의 8번, 12번 칸에 있다. 안경은 눈 둘레에 테를 두르고, 선글라스는 눈을 덮는다.
onBody('face_glasses', ['........Y...Y...', '.......Y.YYY.Y..', '........Y...Y...', EMPTY, EMPTY, EMPTY, EMPTY]);
onBody('face_heart', ['.......r.r.r.r..', '.......rrr.rrr..', '........r...r...', EMPTY, EMPTY, EMPTY, EMPTY]);
onBody('face_sun', ['.......UKKKUKK..', '.......KKK.KKK..', EMPTY, EMPTY, EMPTY, EMPTY]);

// 등: 몸 위쪽(1~6번 칸)에 얹는다. 머리(7번 칸부터)는 되도록 가리지 않는다.
// 어떤 털 색 위에서도 보이게 바깥선을 두른다(목, 옷과 다른 점).
const onBack = (name, rows) => def(`wear_${name}`, [...rows, ...Array(11 - rows.length).fill(EMPTY)]);
onBack('back_bag', [EMPTY, EMPTY, EMPTY, EMPTY, '..rrr...........', '..ryr...........', '..rRr...........']);
onBack('back_wings', [EMPTY, EMPTY, EMPTY, '..ww.ww.........', '.wwwwwww........', '..wwlww.........', '...w.w..........']);
onBack('back_cape', [EMPTY, EMPTY, EMPTY, EMPTY, '..rrrr..........', '.rrrrr..........', '.rrrrr..........', 'rrRrrr..........', 'rRrrr...........', 'rrrr............']);
onBack('back_bee', [EMPTY, EMPTY, EMPTY, '..ll.ll.........', '.lwllwl.........', '..lllll.........', '...l.l..........']);
onBack('back_balloon', [
  EMPTY,
  '..rr............',
  '.rwrr...........',
  '.rrrr...........',
  '..rr............',
  '...w............',
  '...w............',
]);

// 가게 얼굴(첫 화면, 액자, 앱 아이콘)에 쓰는 정면 슈나우저
def('dog_face', [
  '................',
  '..GG........GG..',
  '.GGGG......GGGG.',
  '.GGGggggggggGGG.',
  '.GGggggggggggGG.',
  '..gllggggggllg..',
  '..glllgggglllg..',
  '..ggKggggggKgg..',
  '..gggggggggggg..',
  '..wwwwgKKgwwww..',
  '.wwwwwwKKwwwwww.',
  '.wwwwwwwwwwwwww.',
  '.wwwwwwppwwwwww.',
  '..wwwwwwwwwwww..',
  '...www.ww.www...',
  '................',
]);

// ───── 손님 ─────

export { CUSTOMER_LOOKS };
for (let i = 0; i < CUSTOMER_LOOKS; i++) for (const pose of PERSON_POSES) {
  const { rows, pal } = person(i, pose);
  def(`cust${i}_${pose}`, rows, { pal });
}

// ───── 음식 ─────

const BOWL_WHITE = [
  '.wRRrrrrrrrrRRw.',
  '.wwwRRRRRRRRwww.',
  '..wwwwwwwwwwww..',
  '..lwwwwwwwwwwl..',
  '...llwwwwwwll...',
  '....llllllll....',
  '................',
];
def('f_tteok', [
  '................',
  '................',
  '................',
  '................',
  '....rrrrrrrr....',
  '..rrrwwrrrwwrr..',
  '.rrwwrrryyrrwwr.',
  '.rwwrrwwrrryyrr.',
  '.Rrrrwwrrrwwrrr.',
  ...BOWL_WHITE,
]);
def('f_cheesetteok', [
  '................',
  '................',
  '................',
  '......yyyy......',
  '....yyyyyyyy....',
  '..rryyyywwyyyr..',
  '.rryyPPyyyyywwr.',
  '.rwwyyyyyPPyyyr.',
  '.RrryywwyyyyRrr.',
  ...BOWL_WHITE,
]);
def('f_buldak', [ // 검은 그릇에서 젓가락으로 집어 올린 빨간 면
  '................',
  '......b..b......',
  '......b..b......',
  '.....oRoRoRo....',
  '.....oRoRoRo....',
  '....ooRoRoRoo...',
  '..ooRoRoRoRoRoo.',
  '.oRRooRoRoRooRo.',
  '.GooRRoooooRRoG.',
  '.GGooooRRRoooGG.',
  '.GGGGGGGGGGGGGG.',
  '..GGGGGGGGGGGG..',
  '..KGGGGGGGGGGK..',
  '...KKGGGGGGKK...',
  '....KKKKKKKK....',
  '................',
]);
const PLATE = [
  '.wwwwwwwwwwwwww.',
  '.lwwwwwwwwwwwwl.',
  '..llllllllllll..',
  '................',
  '................',
  '................',
];
// 한 줄 아래에 놓인 접시: 위에 담긴 것을 한 줄 더 높게 그린다.
const PLATE_LOW = [
  '.wwwwwwwwwwwwww.',
  '..llwwwwwwwwll..',
  '....llllllll....',
  '................',
  '................',
];
// 파스타: 포크에 돌돌 말린 면이 보이고, 저마다 다른 고명이 올라간다.
def('f_rose', [
  '..........l.....',
  '..........l.....',
  '........llgll...',
  '.......pPpPpPp..',
  '.......pPpPpPp..',
  '..aa...pPpPpPp..',
  '.aOoa.ppPpPpPp..',
  '..aoppPpPpPpPpp.',
  '.pPPPppPpPpPPPp.',
  '.wppPPPpppppnpw.',
  '.wwpppPPPPpnNww.',
  ...PLATE_LOW,
]);
def('f_cream', [
  '..........l.....',
  '..........l.....',
  '........llgll...',
  '.......cCcCcCc..',
  '.......cCcCcCc..',
  '.......cCcCcCc..',
  '..PPp.ccCcCcCc..',
  '.PppPcCcCcCcCcc.',
  '.ccCCccCcCcCCBb.',
  '.wccCCCcccccbbw.',
  '.wwcccCCCCcccww.',
  ...PLATE_LOW,
]);
def('f_buldakpasta', [
  '..........l.....',
  '..........l.....',
  '........llgll...',
  '.......aOaOaOa..',
  '.......aOaOaOa..',
  '...n...aOaOaOa..',
  '..rr..aaOaOaOa..',
  '.rRraaOaOaOaOaa.',
  '.aOOOaaOaOaOOyy.',
  '.waaOOOaaaaayyw.',
  '.wwaaaOOOOaaaww.',
  ...PLATE_LOW,
]);
def('f_americano', [
  '................',
  '..........o.....',
  '.........o......',
  '....wwwwwoww....',
  '...wwwwwwwwww...',
  '....BBBBBBBB....',
  '....BlBBBBlB....',
  '....BBBlBBBB....',
  '....BBBBBBBB....',
  '.....BBlBBB.....',
  '.....BBBBBB.....',
  '.....BBBBBB.....',
  '.....wwwwww.....',
  '................',
  '................',
  '................',
]);
def('f_coolpis', [ // 유리컵과 복숭아
  '................',
  '..........rr....',
  '.........r......',
  '......llrlllll..',
  '......lwwwwwwl..',
  '......laaaaaal..',
  '......lacaaaal..',
  '...nN.laaaacal..',
  '.ppPnpppaaaaal..',
  '.pppPpppacaaal..',
  '.pcpPpppaaaaal..',
  '.pppPpppaaacal..',
  '..PpPpP.llllll..',
  '................',
  '................',
  '................',
]);
def('f_riceball', [
  '................',
  '................',
  '................',
  '.......ww.......',
  '......wwww......',
  '.....wwwwww.....',
  '....wwwwwwww....',
  '....wwwwwwww....',
  '...wwwKKKKwww...',
  '...wwKKKKKKww...',
  '..wwwKKKKKKwww..',
  '..wwwKKKKKKwww..',
  '...llKKKKKKll...',
  '................',
  '................',
  '................',
]);
def('f_egg', [
  '................',
  '................',
  '................',
  '.....yyyyyy.....',
  '....yyyyyyyy....',
  '...yyynyyyyyy...',
  '...yyyyyynyyy...',
  '..yyyyyyyyyyyy..',
  '.BBYYYYYYYYYYBB.',
  '.BBBBBBBBBBBBBB.',
  '..BBBBBBBBBBBB..',
  '..KBBBBBBBBBBK..',
  '...KKKKKKKKKK...',
  '................',
  '................',
  '................',
]);

// PC방(5호점) 메뉴. 라면은 mix.js가 국물과 토핑으로 그린다.
def('f_ramen', MIXES.ramen.rows({ soup: 'red', tops: ['leek'] }));
def('f_cheeseramen', MIXES.ramen.rows({ soup: 'red', tops: ['cheese', 'egg'] }));
def('i_mydrink', MIXES.drink.rows(MIXES.drink.start)); // 나만의 음료를 알리는 새 소식의 그림
def('f_jjajang', MIXES.ramen.rows({ soup: 'black', tops: ['egg'] }));
def('f_corndog', [
  '................',
  '................',
  '.....aaaaaa.....',
  '....atraaaat....',
  '....aarraaat....',
  '....aaarraat....',
  '....aaaarraT....',
  '....aaarraaT....',
  '....aarraaaT....',
  '....tarraaaT....',
  '....taarraTT....',
  '.....tTTTTT.....',
  '.......cc.......',
  '.......cC.......',
  '................',
  '................',
]);
def('f_fries', [
  '................',
  '................',
  '....y..yy..y....',
  '...yy.yaay.yy...',
  '...yayyayayay...',
  '...yayyayayay...',
  '...rayyayyyar...',
  '...rryyyyyyrr...',
  '...rrrrrrrrrr...',
  '...rrrwwwwrrr...',
  '...rrrwwwwrrr...',
  '...rrrrrrrrrr...',
  '....rrrrrrrr....',
  '....RRRRRRRR....',
  '................',
  '................',
]);
def('f_friedrice', [
  '................',
  '................',
  '................',
  '.....wwwww......',
  '....wwyyywww....',
  '...wwwyyywwwo...',
  '...owwwwwwwoao..',
  '..oaowwwooaonoo.',
  '..onoaoroaooaoo.',
  '.ooaooaonooroao.',
  '.wwwwwwwwwwwwww.',
  '.lwwwwwwwwwwwwl.',
  '..llllllllllll..',
  '................',
  '................',
  '................',
]);
def('f_skewer', [ // 소시지와 떡이 번갈아 꽂혀 있다
  '................',
  '......rprrr.....',
  '.....rprrrrR....',
  '......rrrRR.....',
  '......wwwww.....',
  '.....wwwowwl....',
  '......wwwll.....',
  '......rprrr.....',
  '.....rprrrrR....',
  '......rrrRR.....',
  '......wwwww.....',
  '.....wowwwwl....',
  '......wwwll.....',
  '.......tT.......',
  '.......tT.......',
  '................',
]);
def('f_katsudon', [
  '................',
  '................',
  '................',
  '....tttttttt....',
  '..yttBttBttBty..',
  '.yytTBtTBtTBtyy.',
  '.wytTBtTBtTBtyw.',
  '.wwyTTyTTyTTyww.',
  '.KKwwyyywwyywKK.',
  '.rRKKKKKKKKKKRr.',
  '.rrrrrrrrrrrrrr.',
  '..rrrrrrrrrrrr..',
  '..RRrrrrrrrrRR..',
  '....RRRRRRRR....',
  '................',
  '................',
]);
def('f_chicken', [
  '................',
  '................',
  '.ww..RRRR.......',
  '.wwwRrorrRRRR...',
  '...RrorrrRrorR..',
  '...RrrryRrorrR..',
  '..RRRrrrRrryrRw.',
  '..RorrRRRrrrRww.',
  '..ooooooooooooo.',
  '..owwoowwoowwoo.',
  '..owwoowwoowwo..',
  '...owoowwoowoo..',
  '...owoowwoowo...',
  '....OOOOOOOO....',
  '................',
  '................',
]);
def('f_pizza', [
  '................',
  '................',
  '..tttttttttttt..',
  '.taaaaaaaaaaaaT.',
  '..yyyyyyyyyyyy..',
  '..yrrryyyyrrry..',
  '...rRryynyrRr...',
  '...yyyyyyyyyy...',
  '....yynrryyy....',
  '....yyrRryny....',
  '.....yyyyyy.....',
  '.....yynyyy.....',
  '......yyyy......',
  '.......yy.......',
  '................',
  '................',
]);

// 카페(2호점) 메뉴
def('f_latte', [
  '................',
  '......w..w......',
  '.......w..w.....',
  '................',
  '..wwwwwwwwwww...',
  '..wtttcctttwwll.',
  '..wttccccttww.l.',
  '..wtttcctttww.l.',
  '..wwwwwwwwwwwll.',
  '...wwwwwwwwww...',
  '...lwwwwwwwwl...',
  '....llllllll....',
  '................',
  '................',
  '................',
  '................',
]);
def('f_cookie', [
  '................',
  '................',
  '................',
  '.....tttttt.....',
  '....ttBttttt....',
  '...ttttttBttt...',
  '...tBtttttttt...',
  '...ttttBttttT...',
  '...tttttttBTT...',
  '....ttBtttTT....',
  '.....TTTTTT.....',
  '................',
  '................',
  '................',
  '................',
  '................',
]);
def('f_croissant', [
  '................',
  '................',
  '................',
  '................',
  '.....taaaat.....',
  '...taaTaaTaat...',
  '..taaTaaaaTaat..',
  '..aaTaaaaaaTaa..',
  '..aTTttttttTTa..',
  '.wwTTwwwwwwTTww.',
  ...PLATE,
]);
def('f_lemonade', [
  '................',
  '..........n.....',
  '.........n......',
  '....wwwwnwww....',
  '....lyyyyyyl....',
  '....lyywyyyl....',
  '....lyyyywyl....',
  '....lywyyyyl....',
  '....lyyyyyyl....',
  '.....lyyyyl.....',
  '.....lyyyyl.....',
  '.....llllll.....',
  '................',
  '................',
  '................',
  '................',
]);
def('f_muffin', [
  '................',
  '................',
  '................',
  '......BBBB......',
  '....BBBbBBBB....',
  '...BBKBBBBbBB...',
  '...BbBBBKBBBB...',
  '..BBBBBBBBBKBB..',
  '..bBBKBBbBBBBb..',
  '...cCcCcCcCcC...',
  '...cCcCcCcCcC...',
  '....CcCcCcCc....',
  '....cccccccc....',
  '................',
  '................',
  '................',
]);
def('f_pudding', [
  '................',
  '................',
  '................',
  '................',
  '.....BBBBBB.....',
  '....BTTTTTTB....',
  '....yyyyyyyy....',
  '...yyywyyyyyy...',
  '...yyyyyyyyyY...',
  '.wwyyyyyyyyYYww.',
  ...PLATE,
]);
def('f_tart', [ // 바삭한 테두리 안에 과일이 하나씩 보인다
  '................',
  '................',
  '................',
  '................',
  '.....rr..nn.....',
  '...yrRryynNnyy..',
  '..tyrryyUUynyut.',
  '..tyyuUyUUyrryt.',
  '..tTynnyyyrRrTt.',
  '..tTtTtTtTtTtTt.',
  '...tTtTtTtTtTt..',
  ...PLATE_LOW,
]);
def('f_cheesecake', [ // 네모난 조각 위에 블루베리 소스
  '................',
  '................',
  '................',
  '.......UU.......',
  '......UuUU......',
  '...aaaUUUUaaaa..',
  '...aaaaUaaUaaa..',
  '...ccccUccccCC..',
  '...ccccccccccC..',
  '...ccccccccccC..',
  '.wwtTtTtTtTtTtw.',
  ...PLATE_LOW,
]);
def('f_tiramisu', [
  '................',
  '................',
  '................',
  '................',
  '...BBBBBBBBBB...',
  '...BbBBBBbBBB...',
  '...wwwwwwwwww...',
  '...TTTTTTTTTT...',
  '...wwwwwwwwwc...',
  '.wwTTTTTTTTTTww.',
  ...PLATE,
]);
def('f_shortcake', [
  '................',
  '........n.......',
  '.......rrr......',
  '.......rrr......',
  '...wwwwwwwwww...',
  '...wwwwwwwwww...',
  '...yyyyyyyyyY...',
  '...wrwwrwwrww...',
  '...yyyyyyyyyY...',
  '.wwYYYYYYYYYYww.',
  ...PLATE,
]);

// 옷가게(3호점)에서 파는 것
def('f_socks', [
  '................',
  '................',
  '...www...www....',
  '...rrr...rrr....',
  '...rrr...rrr....',
  '...rrr...rrr....',
  '...rrr...rrr....',
  '...rrrr..rrrr...',
  '...rrrrR.rrrrR..',
  '....rrRR..rrRR..',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
]);
def('f_hanky', [
  '................',
  '................',
  '................',
  '....uuuuuuuu....',
  '....uwuuuuwu....',
  '....uuuuuuuu....',
  '....uuuwwuuu....',
  '....uuuwwuuu....',
  '....uuuuuuuu....',
  '....uwuuuuwu....',
  '....uuuuuuuU....',
  '....UUUUUUUU....',
  '................',
  '................',
  '................',
  '................',
]);
def('f_tshirt', [
  '................',
  '................',
  '....oo....oo....',
  '..oooooccooooo..',
  '.oooooooooooooo.',
  '.oooooooooooooo.',
  '..oo.oooooo.oo..',
  '.....oooooo.....',
  '.....oowwoo.....',
  '.....oowwoo.....',
  '.....oooooo.....',
  '.....oooooo.....',
  '.....OOOOOO.....',
  '................',
  '................',
  '................',
]);
def('f_cap', [
  '................',
  '................',
  '................',
  '................',
  '.....rrrrrr.....',
  '....rrrrrrrr....',
  '...rrrwrrrrrr...',
  '...rrrrrrrrrr...',
  '...rrrrrrrrrrRR.',
  '.............RRR',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
]);
def('f_totebag', [
  '................',
  '................',
  '.....tt..tt.....',
  '....t..tt..t....',
  '....t......t....',
  '...cccccccccc...',
  '...cccccccccc...',
  '...ccccnncccc...',
  '...cccnnnnccc...',
  '...ccccnncccc...',
  '...cccccccccc...',
  '...cccccccccC...',
  '...CCCCCCCCCC...',
  '................',
  '................',
  '................',
]);
def('f_vest', [
  '................',
  '................',
  '...nnn....nnn...',
  '...nnnn..nnnn...',
  '...nnnnnnnnnn...',
  '....nnnnnnnn....',
  '....nNnnnnNn....',
  '....nnnnnnnn....',
  '....nNnnnnNn....',
  '....nnnnnnnn....',
  '....nnnnnnnn....',
  '....NNNNNNNN....',
  '................',
  '................',
  '................',
  '................',
]);
def('f_jeans', [
  '................',
  '................',
  '....uuuuuuuu....',
  '....UUUUUUUU....',
  '....UUUyUUUU....',
  '....UUUUUUUU....',
  '....UUU..UUU....',
  '....UUU..UUU....',
  '....UUU..UUU....',
  '....UUU..UUU....',
  '....UUU..UUU....',
  '....uuu..uuu....',
  '................',
  '................',
  '................',
  '................',
]);
def('f_dress', [
  '................',
  '.....p....p.....',
  '.....pp..pp.....',
  '.....pppppp.....',
  '......pppp......',
  '......PPPP......',
  '.....pppppp.....',
  '....pppppppp....',
  '....pppppppp....',
  '...pppppppppp...',
  '...pppppppppp...',
  '..pppppppppppp..',
  '..PPPPPPPPPPPP..',
  '................',
  '................',
  '................',
]);
def('f_coat', [ // 긴 소매와 깃, 허리띠
  '................',
  '.....bccccb.....',
  '...bbbBccBbbb...',
  '..bbbbbBBbbbbb..',
  '..bbBbbbbbbBbb..',
  '..bbBbbybbbBbb..',
  '..bbBbbbbbbBbb..',
  '..bbBBBBBBBBbb..',
  '..bbBbbybbbBbb..',
  '..bbBbbbbbbBbb..',
  '..ccBbbybbbBcc..',
  '....bbbbbbbb....',
  '....bbbbbbbb....',
  '....BBBBBBBB....',
  '................',
  '................',
]);
def('f_hanbok', [ // 넓은 소매의 저고리와 고름, 퍼지는 치마
  '................',
  '......wwww......',
  '....yywyywyy....',
  '..yyyyywwyyyyy..',
  '.yyyyyyyrryyyyy.',
  '.yyyyyyyryyyyyy.',
  '.wwyrrrrrrrryww.',
  '....rRrrRrrR....',
  '...rrRrrRrrRr...',
  '...rrRrrRrrRr...',
  '..rrRrrrRrrrRr..',
  '..rrRrrrRrrrRr..',
  '.rrrRrrrRrrrRrr.',
  '.RRRRRRRRRRRRRR.',
  '................',
  '................',
]);

// ───── 작은 아이콘 ─────

def('coin', [
  '.........',
  '...yyy...',
  '..ywyyy..',
  '.ywyYYyY.',
  '.yyYyyyY.',
  '.yyYYyyY.',
  '..yyyyY..',
  '...YYY...',
  '.........',
]);
def('heart', [
  '.........',
  '..rr.rr..',
  '.rprrrrr.',
  '.rrrrrrr.',
  '..rrrrr..',
  '...rrr...',
  '....r....',
  '.........',
]);
// 끝내 못 받고 나가는 손님 머리 옆의 시무룩한 표시(물방울)
def('sad', [
  '.......',
  '...u...',
  '...u...',
  '..uwu..',
  '..uuU..',
  '...U...',
  '.......',
]);
def('zzz', [
  'www..',
  '..w..',
  '.w...',
  'www..',
], { outline: false });
// 다시 찾아온 손님에게 붙는 별과, 반짝일 때의 별
const GUEST_STAR = [
  '.........',
  '....y....',
  '...ywy...',
  '.yywyyyy.',
  '..yyyyy..',
  '..yyyyy..',
  '.yyY.Yyy.',
  '.Y.....Y.',
  '.........',
];
def('gueststar', GUEST_STAR);
def('gueststar_b', GUEST_STAR, { pal: { y: PAL.w, Y: PAL.y } });
def('star', [
  '..y..',
  '.yyy.',
  'yywyy',
  '.yyy.',
  '..y..',
], { outline: false });
def('note', [
  '................',
  '................',
  '..wwwwwwwwwwww..',
  '..wwwwwwwwwwww..',
  '..wwrrwwrrwwww..',
  '..wrrrrrrrrwww..',
  '..wrrrrrrrrwww..',
  '..wwrrrrrrwwww..',
  '..wwwrrrrwwwww..',
  '..wwwwrrwwwwww..',
  '..wwwwwwwwwwww..',
  '..wwwwwwwwwwww..',
  '....ww..........',
  '...ww...........',
  '................',
  '................',
]);
def('hammer', [
  '................',
  '................',
  '....gggggggg....',
  '...gllllllllg...',
  '...gggggggggg...',
  '....gggggggg....',
  '.......bb.......',
  '.......bb.......',
  '.......bb.......',
  '.......bb.......',
  '.......bb.......',
  '.......bb.......',
  '.......BB.......',
  '.......BB.......',
  '................',
  '................',
]);

// 넓히기 방향 화살표. 왼쪽은 오른쪽 그림을 뒤집어 쓴다.
const ARROW_UP = [
  '................',
  '................',
  '.......oo.......',
  '......oooo......',
  '.....oooooo.....',
  '....oooooooo....',
  '...oooooooooo...',
  '......oooo......',
  '......oooo......',
  '......oooo......',
  '......oooo......',
  '......oooo......',
  '......oooo......',
  '................',
  '................',
  '................',
];
def('arrow_up', ARROW_UP);
def('arrow_down', [...ARROW_UP].reverse());
def('arrow_right', [
  '................',
  '................',
  '................',
  '.........o......',
  '.........oo.....',
  '.........ooo....',
  '...oooooooooo...',
  '...ooooooooooo..',
  '...ooooooooooo..',
  '...oooooooooo...',
  '.........ooo....',
  '.........oo.....',
  '.........o......',
  '................',
  '................',
  '................',
]);

// ───── 도장, 간식 ─────

def('stamp', [
  '................',
  '.....rrrrrr.....',
  '...rrrrrrrrrr...',
  '..rrrwwrrwwrrr..',
  '..rrrwwrrwwrrr..',
  '.rrrrrrrrrrrrrr.',
  '.rrrrrwwwwrrrrr.',
  '.rrrrwwwwwwrrrr.',
  '.rrrrwwwwwwrrrr.',
  '..rrrrwwwwrrrr..',
  '..rrrrrrrrrrrr..',
  '...rrrrrrrrrr...',
  '.....rrrrrr.....',
  '................',
]);

const BLANK = n => Array(n).fill('................');
def('t_biscuit', [
  ...BLANK(5),
  '...tt......tt...',
  '..tttttttttttt..',
  '..tttTttttTttt..',
  '..tttttttttttt..',
  '...tt......tt...',
  ...BLANK(6),
]);
def('t_jerky', [
  ...BLANK(5),
  '....RRRRRRR.....',
  '...RrRRRrRRR....',
  '...RRRrRRRrRR...',
  '....RRrRRRRRR...',
  '.....RRRRRRR....',
  ...BLANK(6),
]);
def('t_cake', [
  ...BLANK(3),
  '.......r........',
  '......rrr.......',
  '....wwwwwwww....',
  '....wpwwpwwp....',
  '....pppppppp....',
  '....cccccccc....',
  '....cCccCccc....',
  '...llllllllll...',
  ...BLANK(5),
]);

// ───── 편의점(4호점) ─────

// 진열대·냉장고·냉동고는 놓인 양에 따라 그림이 세 가지다: 이름 뒤에 _0(비었음), _1(조금), _2(가득). 이름만 쓰면 가득 찬 그림이다.
function defGoods(name, build, fills, opts) {
  fills.forEach((goods, i) => def(`${name}_${i}`, build(goods), opts));
  def(name, build(fills[2]), opts);
}

// 진열대: 세 단에 과자와 라면이 놓인다. 빈 단은 뒤판(c)이 보인다.
const GSHELF = g => [
  '................',
  '.kkkkkkkkkkkkkk.',
  '.kllllllllllllk.',
  `.k${g[0]}k.`,
  `.k${g[1]}k.`,
  '.kllllllllllllk.',
  `.k${g[2]}k.`,
  `.k${g[3]}k.`,
  '.kllllllllllllk.',
  `.k${g[4]}k.`,
  `.k${g[5]}k.`,
  '.kllllllllllllk.',
  '.kggggggggggggk.',
  '.kkkkkkkkkkkkkk.',
  '................',
];
const BARE = 'cccccccccccc';
const GSHELF_FILLS = [
  [BARE, BARE, BARE, BARE, BARE, BARE],
  [BARE, BARE, 'oowwppcccccc', 'oOwlpPcccccc', 'nnuuyyrrwwoo', 'nNuUyYrRwloO'],
  ['rryywuunnoop', 'rRyYwuUnNoOp', 'oowwppyyuurr', 'oOwlpPyYuUrR', 'nnuuyyrrwwoo', 'nNuUyYrRwloO'],
];
defGoods('gshelf', GSHELF, GSHELF_FILLS, { outline: false });
defGoods('gshelf_wood', GSHELF, GSHELF_FILLS, { outline: false, pal: { l: PAL.t, g: PAL.b } });

// 음료 냉장고: 유리문(z) 안에 병과 캔이 세 단으로 놓인다.
const GLASS = { z: '#dff1fb' };
const FRIDGE = g => [
  '................',
  '.kkkkkkkkkkkkkk.',
  '.kUUUUUUUUUUUUk.',
  '.kUwwUUUUUUUUUk.',
  '.kkkkkkkkkkkkkk.',
  `.kl${g[0]}lk.`,
  `.kl${g[1]}lk.`,
  '.kllllllllllllk.',
  `.kl${g[2]}lk.`,
  `.kl${g[3]}lk.`,
  '.kllllllllllllk.',
  `.kl${g[4]}lk.`,
  `.kl${g[5]}lk.`,
  '.kllllllllllllk.',
  '.kGGGGGGGGGGGGk.',
  '.kkkkkkkkkkkkkk.',
  '................',
];
const CLEAR = 'zzzzzzzzzz';
defGoods('fridge', FRIDGE, [
  [CLEAR, CLEAR, CLEAR, CLEAR, CLEAR, CLEAR],
  [CLEAR, CLEAR, 'zwzwzzzzzz', 'zyzpzzzzzz', 'zrrzuuzyyz', 'zRRzUUzYYz'],
  ['zwzwzwzwzw', 'zuznzyzrzo', 'zwzwzwzwzw', 'zyzpzuznzr', 'zrrzuuzyyz', 'zRRzUUzYYz'],
], { outline: false, pal: GLASS });

// 아이스크림 냉동고: 위가 유리로 된 낮은 통. 안에 든 것이 위에서 보인다.
const FREEZER = g => [
  '................',
  '................',
  '.kkkkkkkkkkkkkk.',
  '.kwwwwwwwwwwwwk.',
  `.kw${g[0]}wk.`,
  `.kw${g[1]}wk.`,
  '.kwwwwwwwwwwwwk.',
  '.kuuuuuuuuuuuuk.',
  '.kuuwwuuuuuuuuk.',
  '.kuuuuuuuuuuuuk.',
  '.kUUUUUUUUUUUUk.',
  '.kkkkkkkkkkkkkk.',
  '..k..........k..',
  '................',
];
defGoods('freezer', FREEZER, [
  [CLEAR, CLEAR],
  ['ppyyzzzzzz', 'pPyYzzzzzz'],
  ['ppyymmppyy', 'pPyYmMpPyY'],
], { outline: false, pal: GLASS });

// 계산대: 계산기가 올라가 있는 파란 장. 손님은 이 앞(아래)에 줄을 선다.
def('counter', [
  '................',
  '........kkkkkk..',
  '........kGGGGk..',
  '........kGnnGk..',
  '.......kkkkkkkk.',
  '.......kllllllk.',
  '.......klKlKllk.',
  '.......kllllllk.',
  'kkkkkkkkkkkkkkkk',
  'kcccccccccccccck',
  'kccccccccccccCCk',
  'kkkkkkkkkkkkkkkk',
  'kuuuuuuuuuuuuuuk',
  'kuuwwwwwwwwwwuuk',
  'kuuuuuuuuuuuuuuk',
  'kUUUUUUUUUUUUUUk',
  'kkkkkkkkkkkkkkkk',
  '.kk..........kk.',
], { outline: false });

def('standsign', [
  '................',
  '....kkkkkkkk....',
  '....kyyyyyyk....',
  '....kyrryyyk....',
  '....kyyyyyyk....',
  '....kywwwwyk....',
  '....kyyyyyyk....',
  '....kywwwyyk....',
  '....kyyyyyyk....',
  '....kkkkkkkk....',
  '....k......k....',
  '...kk......kk...',
  '................',
  '................',
], { outline: false });

def('parasol', [
  '................',
  '.......rr.......',
  '.....rrwwrr.....',
  '...rrwwrrwwrr...',
  '..rwwrrwwrrwwr..',
  '.rrwwrrwwrrwwrr.',
  '.RRllRRllRRllRR.',
  '.......GG.......',
  '.......GG.......',
  '.......GG.......',
  '.......GG.......',
  '...wwwwwwwwww...',
  '...llllllllll...',
  '.......GG.......',
  '.......GG.......',
  '.....GGGGGG.....',
  '................',
]);

// 24시 간판: 숫자 불빛(p)이 하늘색과 노란색으로 번갈아 켜진다.
const SIGN24_ROWS = [
  '................',
  '..KKKKKKKKKKKK..',
  '..KKpppKpKpKKK..',
  '..KKKKpKpKpKKK..',
  '..KKpppKpppKKK..',
  '..KKpKKKKKpKKK..',
  '..KKpppKKKpKKK..',
  '..KKKKKKKKKKKK..',
  '.......GG.......',
  '.......GG.......',
  '.......GG.......',
  '.....GGGGGG.....',
  '................',
];
def('sign24', SIGN24_ROWS, { pal: { p: '#8ce0ff' } });
def('sign24_b', SIGN24_ROWS, { pal: { p: '#ffe36e' } });

// 춤추는 풍선 인형: 바람에 몸과 팔이 이쪽저쪽으로 흔들린다(두 그림을 번갈아 보여 준다).
const TUBE_BASE = ['.....GGGGGGG....', '.....GKKKKKG....', '.....GGGGGGG....', '................'];
def('tubeman', [
  '................',
  '..y.............',
  '..yy...yyyy.....',
  '...yy.yyyyyy....',
  '....yyyeyyey....',
  '.....yyyyyyy....',
  '.....yyrrryy.yy.',
  '......yyyyyyyy..',
  '......yyyyy.....',
  '......yyyyy.....',
  '.....yyyyy......',
  '.....yyyyy......',
  '......yyyyy.....',
  '......yyyyy.....',
  '.......yyyyy....',
  '.......yyyyy....',
  '......yyyyy.....',
  '......yyyyy.....',
  ...TUBE_BASE,
]);
def('tubeman_b', [
  '................',
  '.............y..',
  '.....yyyy...yy..',
  '....yyyyyy.yy...',
  '....yeyyeyyy....',
  '....yyyyyyy.....',
  '.yy.yyrrryy.....',
  '..yyyyyyyy......',
  '.....yyyyy......',
  '.....yyyyy......',
  '......yyyyy.....',
  '......yyyyy.....',
  '.....yyyyy......',
  '.....yyyyy......',
  '....yyyyy.......',
  '....yyyyy.......',
  '.....yyyyy......',
  '......yyyyy.....',
  ...TUBE_BASE,
]);

// 편의점에서 파는 것
def('f_water', [
  '................',
  '.......ww.......',
  '.......ll.......',
  '......uuuu......',
  '.....uuuuuu.....',
  '.....uuuuuu.....',
  '.....wwwwww.....',
  '.....wUUwww.....',
  '.....wwwwww.....',
  '.....uuuuuu.....',
  '.....uuuuuu.....',
  '.....uuuuuu.....',
  '.....UUUUUU.....',
  '................',
  '................',
  '................',
]);
def('f_samgak', [
  '................',
  '................',
  '.......ww.......',
  '......wwww......',
  '......wwww......',
  '.....wwwwww.....',
  '.....wwrrww.....',
  '....wwrrrrww....',
  '....KKKKKKKK....',
  '...KKKKKKKKKK...',
  '...KKKKKKKKKK...',
  '..KKKKKKKKKKKK..',
  '..KKKKKKKKKKKK..',
  '................',
  '................',
  '................',
]);
def('f_cupnoodle', [
  '................',
  '.....w...w......',
  '......w...w.....',
  '................',
  '...rrrrrrrrrr...',
  '...wwwwwwwwww...',
  '...wrrwwwwrrw...',
  '....wrryyrrw....',
  '....wwyyyyww....',
  '....wrryyrrw....',
  '.....wwwwww.....',
  '.....wwwwww.....',
  '.....llllll.....',
  '................',
  '................',
  '................',
]);
def('f_bananamilk', [
  '................',
  '................',
  '......nnnn......',
  '.....nnnnnn.....',
  '......yyyy......',
  '.....yyyyyy.....',
  '....yyyyyyyy....',
  '....yywwwwyy....',
  '....yywwwwyy....',
  '....yyyyyyyy....',
  '.....yyyyyy.....',
  '......yyyy......',
  '......YYYY......',
  '................',
  '................',
  '................',
]);
def('f_chips', [
  '................',
  '....rrrrrrrr....',
  '....RrRrRrRr....',
  '....rrrrrrrr....',
  '...rrrrrrrrrr...',
  '...rryyyyyyrr...',
  '...ryyaayyyyr...',
  '...ryyyyaayyr...',
  '...rryyyyyyrr...',
  '...rrrrrrrrrr...',
  '....rrrrrrrr....',
  '....RrRrRrRr....',
  '....rrrrrrrr....',
  '................',
  '................',
  '................',
]);
def('f_icebar', [
  '................',
  '.....pppppp.....',
  '....pppppppp....',
  '....ppwppppp....',
  '....ppwppppp....',
  '....pppppppp....',
  '....pppppppp....',
  '....BBBBBBBB....',
  '....BBBBBBBB....',
  '.....BBBBBB.....',
  '.......tt.......',
  '.......tt.......',
  '.......tt.......',
  '................',
  '................',
  '................',
]);
def('f_sandwich', [ // 세모로 자른 모양
  '................',
  '................',
  '.......ww.......',
  '......wccw......',
  '.....wccccw.....',
  '....wccccccw....',
  '...wccccccccw...',
  '..wwwwwwwwwwww..',
  '..nNnnnNnnnnNn..',
  '..rrrprrrrprrr..',
  '..yyyyyyyyyyyy..',
  '..wwwwwwwwwwww..',
  '..CCCCCCCCCCCC..',
  '................',
  '................',
  '................',
]);
def('f_chocobar', [
  '................',
  '................',
  '................',
  '..BBBBBBBBBBBB..',
  '..BbBBbBBbBBbB..',
  '..BBBBBBBBBBBB..',
  '..BbBBbBBbBBbB..',
  '..BBBBBBBBBBBB..',
  '..rrrrrrrBBBBB..',
  '..rryyrrrBbBBB..',
  '..rrrrrrrBBBBB..',
  '................',
  '................',
  '................',
  '................',
  '................',
]);
def('f_dosirak', [
  '................',
  '................',
  '................',
  '.KKKKKKKKKKKKKK.',
  '.KwwwwwwKnnnnnK.',
  '.KwwwwwwKnnrnnK.',
  '.KwwrwwwKnnnnnK.',
  '.KwwwwwwKKKKKKK.',
  '.KwwwwwwKyyKooK.',
  '.KwwwwwwKyyKooK.',
  '.KKKKKKKKKKKKKK.',
  '................',
  '................',
  '................',
  '................',
  '................',
]);
def('f_snackbox', [
  '................',
  '................',
  '.....rr..rr.....',
  '....r..rr..r....',
  '.....rrrrrr.....',
  '..yyyyyrryyyyy..',
  '..yyyyyrryyyyy..',
  '..YYYYYrrYYYYY..',
  '..yayayrryayay..',
  '..yyayarrayayy..',
  '..yayayrryayay..',
  '..YYYYYrrYYYYY..',
  '................',
  '................',
  '................',
  '................',
]);

// 말풍선에 띄우는 그림: 상자(진열대를 채울 수 있음), 동전(계산을 기다림). 바구니는 손님이 들고 다닌다.
def('box', [
  '................',
  '................',
  '................',
  '...tttttttttt...',
  '..tttttBBttttt..',
  '..TTTTTBBTTTTT..',
  '..tttttBBttttt..',
  '..tttttttttttt..',
  '..tttttttttttt..',
  '..ttwwwttttttt..',
  '..tttttttttttt..',
  '..TTTTTTTTTTTT..',
  '................',
  '................',
  '................',
  '................',
]);
def('pay', [
  '................',
  '................',
  '.....yyyyyy.....',
  '....yyyyyyyy....',
  '...yyyYYYYyyy...',
  '...yyYyyyyYyy...',
  '...yyYyyyyyyy...',
  '...yyYyyyyyyy...',
  '...yyYyyyyYyy...',
  '...yyyYYYYyyy...',
  '....yyyyyyyy....',
  '.....YYYYYY.....',
  '................',
  '................',
  '................',
  '................',
]);
def('basket', [
  '..kkkk..',
  '.k....k.',
  'rrrrrrrr',
  'rwrwrwrr',
  'rrrrrrrr',
  '.rwrwrr.',
  '.rrrrrr.',
]);

// ───── 나만의 메뉴 아이콘 ─────

// 아이콘 그리기에서 고를 수 있는 색
export const ICON_COLORS = ['w', 'c', 'y', 'a', 'o', 'r', 'R', 'p', 'n', 'N', 'u', 'b', 'B', 'l', 'g', 'K'];
export const ICON_SIZE = 16;
const blank = n => Array(n).fill(EMPTY);
// 밑그림: 그릇이나 옷 모양만 그려 두고 나머지는 직접 칠한다. 가게마다 고를 수 있는 것은 data.js의 SHOP_TYPES에 있다.
export const ICON_TEMPLATES = {
  blank: { name: '빈 칸', rows: blank(16) },
  bowl: {
    name: '그릇',
    rows: [...blank(9),
      '.wwwwwwwwwwwwww.',
      '.wwwwwwwwwwwwww.',
      '..wwwwwwwwwwww..',
      '..lwwwwwwwwwwl..',
      '...llwwwwwwll...',
      '....llllllll....',
      EMPTY],
  },
  plate: { name: '접시', rows: [...blank(10), ...PLATE] },
  cup: {
    name: '컵',
    rows: [...blank(4),
      '....wwwwwwww....', '....wwwwwwww....', '....wwwwwwww....', '....wwwwwwww....',
      '....wwwwwwww....', '....wwwwwwww....', '....wwwwwwww....', '....lwwwwwwl....',
      '.....llllll.....',
      ...blank(3)],
  },
  shirt: {
    name: '티셔츠',
    rows: [...blank(2),
      '....ww....ww....', '..wwwwwllwwwww..', '.wwwwwwwwwwwwww.', '.wwwwwwwwwwwwww.',
      '..ww.wwwwww.ww..', '.....wwwwww.....', '.....wwwwww.....', '.....wwwwww.....',
      '.....wwwwww.....', '.....wwwwww.....', '.....llllll.....',
      ...blank(3)],
  },
  dress: {
    name: '원피스',
    rows: [EMPTY,
      '.....w....w.....', '.....ww..ww.....', '.....wwwwww.....', '......wwww......',
      '......llll......', '.....wwwwww.....', '....wwwwwwww....', '....wwwwwwww....',
      '...wwwwwwwwww...', '...wwwwwwwwww...', '..wwwwwwwwwwww..', '..llllllllllll..',
      ...blank(3)],
  },
};

// 저장된 아이콘이 그릴 수 있는 모양인지 (16줄 × 16칸, 허용한 색만)
export function validIcon(rows) {
  return Array.isArray(rows) && rows.length === ICON_SIZE
    && rows.every(r => typeof r === 'string' && r.length === ICON_SIZE && [...r].every(ch => ch === '.' || ICON_COLORS.includes(ch)));
}

// ───── 래스터화 ─────

for (const [name, rows, opts] of [...FURN_ART, ...SHOP_ART, ...BATH_ART, ...CAFE_ART, ...CLOTHES_ART]) def(name, rows, opts);
// PC방 레벨 12 기념: 헤드셋을 쓴 황금 슈나우저 동상
const HEADSET = [[1, 8, 'KKKKK'], [2, 7, 'K'], [2, 13, 'K'], [3, 6, 'K'], [3, 14, 'K'], [4, 6, 'rr'], [5, 6, 'rr'], [4, 13, 'rr'], [5, 13, 'rr'], [6, 14, 'K']];
const GOLD_PC = { ...GOLD, K: '#5f626e', r: PAL.r };
def('statue_pc', patch(STATUE(['.gggggwwwwwwwww.', '.ggggggwwwpwww..', '.gggggggwwwww...']), HEADSET), { pal: GOLD_PC });
def('statue_pc_b', patch(STATUE(['.ggqggwwwwwwwww.', '.gqqqggwwwpwww..', '.ggqggggwwwww...']), HEADSET), { pal: GOLD_PC });

export const SPRITE_NAMES = Object.keys(RAW);

// 글자 그림 → {w, h, data: RGBA Uint8ClampedArray}
function paint(rows, pal, name) {
  const h = rows.length, w = rows[0].length;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (ch === '.') continue;
      const hex = (pal && pal[ch]) || PAL[ch];
      if (!hex) throw new Error(`sprite ${name}: unknown color "${ch}"`);
      const i = (y * w + x) * 4;
      data[i] = parseInt(hex.slice(1, 3), 16);
      data[i + 1] = parseInt(hex.slice(3, 5), 16);
      data[i + 2] = parseInt(hex.slice(5, 7), 16);
      data[i + 3] = 255;
    }
  }
  return { w, h, data };
}

// 브라우저와 아이콘 생성 스크립트가 같이 쓴다.
export function rasterize(name) {
  const s = RAW[name];
  if (!s) throw new Error(`unknown sprite: ${name}`);
  return paint(s.outline ? withOutline(s.rows) : s.rows, s.pal, name);
}

// 브라우저 전용. atlas[name]에 그림을, atlas[name + '~']에 좌우 반전본을 넣는다.
function put(atlas, name, { w, h, data }) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').putImageData(new ImageData(data, w, h), 0, 0);
  atlas[name] = c;
  const f = document.createElement('canvas');
  f.width = w; f.height = h;
  const fx = f.getContext('2d');
  fx.translate(w, 0); fx.scale(-1, 1); fx.drawImage(c, 0, 0);
  atlas[name + '~'] = f;
}

export function buildAtlas() {
  const atlas = {};
  for (const name of SPRITE_NAMES) put(atlas, name, rasterize(name));
  return atlas;
}

// 플레이어가 그린 아이콘을 atlas에 넣는다(다시 그리면 덮어쓴다).
export function setSprite(atlas, name, rows) {
  put(atlas, name, paint(withOutline(rows), null, name));
}

// 손님의 표정: 얼굴 줄에 덧그린다(patch와 같은 [줄, 칸, 글자]). side는 옆모습(오른쪽을 본다)에 덧그리는 것이고, 없으면 앞을 볼 때만 짓는 표정이다.
// fire 불을 뿜는 얼굴, hot 매워서 빨개진 얼굴, smile 웃는 얼굴, eat 입을 벌린 얼굴, blink 눈을 깜박인 순간, down 아래를 보는 얼굴, nap 잠든 얼굴, blow 촛불을 부는 얼굴
const HOT_SKIN = { s: '#f39a7c', p: '#e2432c' };
const FACES = {
  fire: { edits: [[5, 4, 'KK'], [5, 10, 'KK'], [6, 5, 'K'], [6, 10, 'K'], [7, 6, 'KKKK'], [8, 6, 'KKKK']], pal: HOT_SKIN },
  hot: { edits: [[5, 4, 'KK'], [5, 10, 'KK'], [8, 7, 'RR']], pal: HOT_SKIN },
  smile: { edits: [[6, 4, 'ee'], [6, 10, 'ee'], [8, 7, 'rr']], side: [[6, 9, 'ee'], [8, 11, 'r']] },
  eat: { edits: [[7, 7, 'ee'], [8, 7, 'ee']], side: [[8, 11, 'e']] },
  blink: { edits: [[6, 5, '4'], [6, 10, '4']], side: [[6, 10, '4']], pal: { 4: '#b5795a' } },
  down: { edits: [[6, 5, 's'], [6, 10, 's'], [7, 5, 'e'], [7, 10, 'e']], side: [[6, 10, 's'], [7, 10, 'e']] },
  nap: { edits: [[6, 5, 's'], [6, 10, 's'], [7, 4, 'ee'], [7, 10, 'ee']] },
  blow: { edits: [[6, 4, 'ee'], [6, 10, 'ee'], [8, 7, 'ee']] },
};
// 앉은 손님의 팔(앞모습과 뒷모습). 손이 있는 줄(0)을 기준으로 적는다. ~가 붙으면 왼쪽으로 뻗는다.
// pat 곁에 앉은 친구를 쓰다듬는다(두 그림을 번갈아), lap 무릎 위에 두 손을 모은다, clap 박수, hold 책을 든다
const ARMS = {
  pat: [[-1, 12, 'vvs'], [0, 12, '.vs'], [1, 12, '..s']], pat2: [[-2, 12, 'vvs'], [-1, 12, '.vs'], [0, 12, '..s']],
  lap: [[0, 3, '.ssvvvvss.']], clap: [[-1, 3, 'vvvssssvvv'], [0, 3, '.vvssssvv.']], clap2: [[-1, 3, 'vvssvvssvv'], [0, 3, '.vssvvssv.']], hold: [[-1, 3, 'vssvvvvssv'], [0, 3, '.vvvvvvvv.']],
};
const mirrored = ([y, x, chars]) => [y, 16 - x - chars.length, [...chars].reverse().join('')];
// 그 자세에서 바뀌는 얼굴 줄. 뒤를 보고 있거나 앞을 볼 때만 짓는 표정이면 없다.
const looksOf = (pose, face) => { const { edits, side } = FACES[face] || {}; return pose.startsWith('side_') ? side : pose.startsWith('back_') ? null : edits; };
// look번 손님의 그림({ rows, pal })에 표정과 팔을 덧그려 name으로 넣는다
function putFaced(atlas, name, look, { rows, pal }, looks, face, arms) {
  const hand = bustOf(look) - 2, left = arms?.endsWith('~');
  const reach = arms ? ARMS[left ? arms.slice(0, -1) : arms].map(e => (left ? mirrored(e) : e)).map(([y, x, chars]) => [hand + y, x, chars]) : [];
  put(atlas, name, paint(withOutline(patch(rows, [...(looks || []), ...reach])), { ...pal, ...(looks && FACES[face].pal) }, name));
}
// 표정과 팔을 바꾼 손님 그림을 atlas에 만들어 두고 그 이름을 돌려준다. base는 손님 그림 이름(cust3_sit 같은 것). 둘 다 안 적으면 base 그대로다.
export function facedSprite(atlas, base, face, arms) {
  const [, look, pose] = base.match(/^cust(\d+)_(.+)$/), looks = looksOf(pose, face);
  if (!looks && !arms) return base;
  const name = `${base}|${looks ? face : ''}|${arms || ''}`;
  if (!atlas[name]) putFaced(atlas, name, Number(look), RAW[base], looks, face, arms);
  return name;
}

// ───── 옷가게 ─────

// 산 옷을 입은 손님과 옷이 걸린 옷걸이는 가짓수가 많아서(손님 × 옷 × 색 × 몸짓), RECENT_MAX장이 넘으면 오래 안 쓴 것부터 버린다. 다시 쓰면 다시 그린다.
const RECENT_MAX = 500, recent = new Map();
function touch(atlas, name) {
  recent.delete(name);
  recent.set(name, true);
  if (recent.size <= RECENT_MAX) return name;
  const [old] = recent.keys();
  recent.delete(old);
  delete atlas[old];
  delete atlas[`${old}~`];
  return name;
}
export const itKey = it => (it ? `${it.shape}.${it.tint || it.color}.${it.pattern || ''}.${it.print || ''}` : '');
// 산 옷을 입은(outfit: sprites-wear.js의 dressed) look번 손님의 그림 이름. 돌려준 이름은 바로 그릴 때만 쓴다(나중에 버려질 수 있다).
export function dressedSprite(atlas, look, pose, outfit, face, arms) {
  const looks = looksOf(pose, face), { it, hat, shoes, hole, patch: heart } = outfit;
  const name = `dress${look}_${pose}|${itKey(it)}|${itKey(hat)}|${shoes || ''}${hole ? '|h' : ''}${heart ? '|p' : ''}|${looks ? face : ''}|${arms || ''}`;
  if (!atlas[name]) putFaced(atlas, name, look, dressed(look, pose, outfit), looks, face, arms);
  return touch(atlas, name);
}
// 옷 그림을 손님이 고른 색으로 물들인 이름. 색이 하나뿐인 옷(나만의 옷)은 그대로다. recipe: 파는 옷(data.js의 RECIPES)
export function tintedIcon(atlas, { icon: base, wear }, tint) {
  if (!wear?.ink || !tint || tint === wear.tints[0]) return base;
  const name = `${base}|${tint}`;
  if (!atlas[name]) {
    const colors = [...TINTS[tint].slice(1), ...TINTS[HANBOK_SKIRT[tint]].slice(1)], { rows, pal } = RAW[base];
    put(atlas, name, paint(withOutline(rows), { ...pal, ...Object.fromEntries([...wear.ink].map((ch, i) => [ch, colors[i]])) }, name));
  }
  return name;
}
// 우리 친구나 손님의 강아지가 입는 것의 그림 이름. 옷장의 옷(data.js의 WEAR)은 미리 등록돼 있고, 만든 옷('made:'로 시작하는 id, mix.js)은 처음 입을 때 그린다.
export function wearSprite(atlas, id) {
  const name = `wear_${id}`;
  if (!atlas[name]) {
    const it = madeIt(id), base = { cap: 'wear_hat_cap', hanky: 'wear_neck_scarf' }[it.shape];
    if (base) { // 모자와 손수건은 우리 친구의 것을 물들인다
      const [, a, b] = TINTS[it.tint], { rows, outline } = RAW[base];
      put(atlas, name, paint(outline ? withOutline(rows) : rows, { u: a, U: b, o: a, O: b }, name));
    } else { const { rows, pal } = petDress(it); put(atlas, name, paint(rows, pal, name)); }
  }
  return name;
}
// 만들어 둔 옷이 걸린 옷걸이. base: rack 또는 rack_gold, hung: 걸린 옷(네 벌까지), folded: 선반에 놓인 것(세 개까지)
export function rackSprite(atlas, base, hung, folded) {
  const name = `${base}|${hung.map(itKey).join()}|${folded.map(itKey).join()}`;
  if (!atlas[name]) {
    const rack = rasterize(`${base}_empty`);
    for (const { rows, pal, x, y } of rackParts(hung, folded)) {
      const part = paint(rows, pal, name);
      for (let i = 0; i < part.w * part.h; i++) if (part.data[i * 4 + 3]) rack.data.set(part.data.subarray(i * 4, i * 4 + 4), ((y + Math.floor(i / part.w)) * rack.w + x + i % part.w) * 4);
    }
    put(atlas, name, rack);
  }
  return touch(atlas, name);
}
// 옷 한 벌을 입힌 마네킹
export function mannequinSprite(atlas, it) {
  const name = `mannequin|${itKey(it)}`;
  if (!atlas[name]) { const { rows, pal } = onMannequin(RAW.mannequin.rows, it); put(atlas, name, paint(withOutline(rows), { ...RAW.mannequin.pal, ...pal }, name)); }
  return name;
}
// 위에서 본 라테 잔 그림을 atlas에 만들어 두고 그 이름을 돌려준다. art: heart, leaf, face(species의 얼굴), 없으면 커피만. step: 네 번에 나눠 그려지는 차례(1~4)
export function latteSprite(atlas, art, species, step = 4) {
  const name = `latte_${art === 'face' ? species : art}_${step}`;
  if (!atlas[name]) put(atlas, name, paint(latteRows(art, art === 'face' && { rows: faceOf(species), pal: PET_PAL[species][1] }, step / 4), LATTE_PAL, name));
  return name;
}

// 목욕탕의 손님 동물 그림을 atlas에 만들어 두고 그 이름을 돌려준다.
// look: dirty 흙투성이, wet 젖음, fluff 뽀송. '' 보통 모습(머리만 쓴다). 뒤에 h가 붙으면 웃는 얼굴이다. legs: 다리 그림(a, b)이거나, head면 머리만(욕조와 드라이룸 안)
const blend = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export function bathSprite(atlas, species, look, legs) {
  const name = `bath_${species}_${look}_${legs}`;
  if (!atlas[name]) {
    const [body, basePal] = PET_PAL[species], happy = look.endsWith('h'), kind = happy ? look.slice(0, -1) : look;
    const rows = bodyOf(species, happy ? patch(PET_ROWS[body], PET_HAPPY[body]) : PET_ROWS[body]), feet = legsOf(species, legs === 'b' ? 'b' : 'a'), pal = { ...basePal, z: smileEyes(species) };
    // 젖은 털은 어둡고 푸르스름하다. 흙(b, B)은 종의 색과 상관없이 갈색이다.
    if (kind === 'wet') for (const ch of 'gGlswfFq') pal[ch] = blend(basePal[ch], '#3f4a6e', 0.3);
    const full = { dirty: () => dirty(rows, feet), wet: () => wet(rows, feet), fluff: () => fluff(rows, feet, MORE_FUR.includes(species)), '': () => [...rows, ...feet] }[kind]();
    put(atlas, name, paint(withOutline(legs === 'head' ? headOf(full) : full), pal, name));
  }
  return name;
}

// 1과 2로 칠한 칸을 color(#rrggbb)와 그보다 어두운 색으로 물들인 그림(재봉틀을 지나가는 천, 샴푸 솥의 거품)
export function tintedSprite(atlas, base, color) {
  const name = `${base}|${color}`;
  if (!atlas[name]) put(atlas, name, paint(RAW[base].rows, { 1: color, 2: darker(color) }, name));
  return name;
}

// 직접 그린 아이콘에서 가장 많이 쓴 색(#rrggbb). 직접 그린 옷을 입은 손님의 윗옷 색으로 쓴다. 아무것도 안 칠했으면 보통 윗옷 색
export function mainColor(rows) {
  const count = {};
  for (const ch of rows.join('')) if (ch !== '.') count[ch] = (count[ch] || 0) + 1;
  return PAL[Object.keys(count).reduce((a, b) => (count[a] >= count[b] ? a : b), 'v')];
}
