// 2.3.0에서 더한 앞 가게(분식, 카페, 옷가게, 편의점) 그림. sprites.js가 읽어서 등록한다. 글자와 색의 짝은 sprites.js의 PAL을 따른다.
import { pic, icon } from './sprites-furn.js';

const ART = [];
const put = (name, rows, opts = {}) => ART.push([name, rows, opts]); // 여백까지 적은 그림
const add = (name, lines, opts, size) => put(name, pic(lines, size), opts);
const addIcon = (name, lines, opts) => put(name, icon(lines), opts);
const blank = (n, w = 16) => Array(n).fill('.'.repeat(w));

// ───── 만드는 기구 ─────
// 이름만 쓴 것은 쉬는 모습, _on은 만드는 중(_on_b가 있으면 번갈아 그린다), _done은 다 만든 것이 놓인 모습이다. 높이는 모두 24줄.

// 카페: 민트색 장 위의 은색 커피 머신. 켜지면 커피가 내려오고, 다 되면 거품이 올라간 잔이 남는다.
const ESPRESSO = (lamp, [d1, d2], cup) => [
  '..www.www.www...',
  '..wlw.wlw.wlw...',
  'kkkkkkkkkkkkkkkk',
  'kllwwwwwwwwwwllk',
  'klwwwwwwwwwwwwlk',
  `klww${lamp}wwwwwwuwwlk`,
  'kggggggggggggggk',
  'kKGGKKKGGKKKGGKk',
  `kKG${d1}GGGG${d1}GGGlGKk`,
  `kKG${d2}GGGG${d2}GGGlGKk`,
  `kKw${cup}wGGw${cup}wGGlGKk`,
  'kKwwwGGwwwGGlGKk',
  'kggggggggggggggk',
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
];
put('espresso', ESPRESSO('g', 'GG', 'w'), { outline: false });
put('espresso_on', ESPRESSO('r', 'bG', 'b'), { outline: false });
put('espresso_on_b', ESPRESSO('r', 'Gb', 'b'), { outline: false });
put('espresso_done', ESPRESSO('n', 'GG', 'c'), { outline: false });

// 옷가게: 나무 책상 위의 재봉틀. 바늘 아래로 지나가는 천(1, 2)은 지금 만드는 옷의 색으로 물들인다(sprites.js의 tinted).
const SEWING = (needle, cloth, front) => [
  ...blank(4),
  '..rr........mm..',
  '..rr........mm..',
  '.kkkkkkkkkkkkkk.',
  '.kwwwwwwwwwwwwk.',
  '.kwwwwwwwwwwlwk.',
  '.kwwkkkkkkkwwwk.',
  `.kwwk.....kwwwk.`,
  `..${needle}......kwwwk.`,
  cloth[0],
  cloth[1],
  front,
  'ktttttttttttttTk',
  'kkkkkkkkkkkkkkkk',
  'kbbbbbbbbbbbbbbk',
  'kbBBBBBbbBBBBBbk',
  'kbBbybBbbBbybBbk',
  'kbBBBBBbbBBBBBbk',
  'kBBBBBBBBBBBBBBk',
  'kkkkkkkkkkkkkkkk',
  '.kk..........kk.',
];
const CLOTH = { outline: false, pal: { 1: '#f7a8a0', 2: '#e07a78' } };
put('sewing', SEWING('kl', ['..kl......kwwwk.', 'kkkkkkkkkkkwwwkk'], 'kttttttttttttttk'), CLOTH);
put('sewing_on', SEWING('kl', ['..kl..1111kwwwk.', 'kkk1212121k' + 'wwwkk'], 'ktt1111111tttttk'), CLOTH);
put('sewing_on_b', SEWING('kk', ['..kl.11111kwwwk.', 'kkk2121212k' + 'wwwkk'], 'kt111111111ttttk'), CLOTH);
put('sewing_done', SEWING('kl', ['..kl......kwwwk.', 'kkk1111111k' + 'wwwkk'], 'kt112121211ttttk'), CLOTH);

// 편의점: 주문을 넣는 모니터와 받은 상자. 도착하면 상자가 쌓인다.
const ORDERDESK = ([s1, s2, s3], boxes) => [
  ...boxes.slice(0, 7).map(b => `.........${b}`),
  ...[`.KKKKKKKK`, `.K${s1}K`, `.K${s2}K`, `.K${s3}K`, '.KKKKKKKK', '....GG...', '...GGGG..'].map((screen, i) => screen + boxes[i + 7]),
  'kkkkkkkkkkkkkkkk',
  'kwwwwwwwwwwwwwwk',
  'kwwwwwwwwwwwwllk',
  'kkkkkkkkkkkkkkkk',
  'kUUUUUUUUUUUUUUk',
  'kUwwwwwwwwwwwwUk',
  'kUwwUUwwUUwwwwUk',
  'kUUUUUUUUUUUUUUk',
  'kkkkkkkkkkkkkkkk',
  '.kk..........kk.',
];
const BOX = ['kkkkkkk', 'kttwttk', 'kttwttk', 'kTTTTTk', 'ktttttk'];
const ONE_BOX = [...blank(9, 7), ...BOX], THREE_BOXES = [...blank(3, 7), '.kkkkk.', '.ktwtk.', '.kTTTk.', 'kkkkkkk', 'kttwttk', 'kTTTTTk', ...BOX];
put('orderdesk', ORDERDESK(['GGGGGG', 'GlGGGG', 'GGGGGG'], ONE_BOX), { outline: false });
put('orderdesk_on', ORDERDESK(['uuuuuu', 'uwwuyu', 'uuuuuu'], ONE_BOX), { outline: false });
put('orderdesk_on_b', ORDERDESK(['uuuuuu', 'uuwwuy', 'uuuuuu'], ONE_BOX), { outline: false });
put('orderdesk_done', ORDERDESK(['nnnnnn', 'nnnwnn', 'nwwnnn'], THREE_BOXES), { outline: false });

// ───── 분식 가구 ─────

add('waterer', [
  '..uuuuuu..',
  '.uwuuuuuU.',
  '.uwuuuuuU.',
  '.uuuuuuuU.',
  '.uuuuuuUU.',
  '..UUUUUU..',
  'wwwwwwwwww',
  'wwwwwwwwwl',
  'wwUwwwrwwl',
  'wwKwwwKwwl',
  'wggggggggl',
  'wwwwwwwwwl',
  'wwwwwwwwwl',
  'wwwwwwwwwl',
  'wwwwwwwwwl',
  'llllllllll',
]);
add('radishbar', [
  '.........C.C..',
  '.........CCC..',
  'yyyyyyyy.CCC..',
  'yYyyYyyYyrrr..',
  'wwwwwwwwwrrr..',
  'tttttttttttttt',
  'tttttttttttttT',
  'oooooooooooooo',
  'occccccccccccO',
  'ocyycyycyycccO',
  'occccccccccccO',
  'OOOOOOOOOOOOOO',
  '.BB........BB.',
]);
// 벽 메뉴판: 왼쪽이 메뉴, 오른쪽이 값
add('menuwall', [
  'rrrrrrrrrrrrrrrr',
  'rwwrwrrwwrwrrwwr',
  'wwwwwwwwwwwwwwww',
  'wkkkkwwwwwwwrrrw',
  'wwwwwwwwwwwwwwww',
  'wkkkkkkwwwwwrrrw',
  'wwwwwwwwwwwwwwww',
  'wkkkwwwwwwwwrrrw',
  'wwwwwwwwwwwwwwww',
  'wkkkkkwwwwwwrrrw',
  'wwwwwwwwwwwwwwww',
  'wkkkkwwwwwwwrrrw',
  'cccccccccccccccc',
], {}, { w: 18 });
const WALLTV = screen => ['KKKKKKKKKKKKKKKK', ...screen.map(r => `K${r}K`), 'KKKKKKKKKKKKKKKK', '.......GG.......'];
add('walltv', WALLTV([
  'uuuuuuuuuuuuuu',
  'uuwwuuuuuuuyyu',
  'uwwwwuuuuuuyyu',
  'uuuuuuhhuuuuuu',
  'nnnnnhsshnnnnn',
  'nnnnnrrrrnnnnn',
  'NNNNrrrrrrNNNN',
]), {}, { w: 18 });
add('walltv_b', WALLTV([
  'uuuuuuuuuuuuuu',
  'uuuuwwuuuuuyyu',
  'uuuwwwwuuuuyyu',
  'uuuuhhuuuuuuuu',
  'nnnhsshnnnnwnn',
  'nnnrrrrnnnnnnn',
  'NNrrrrrrNNNNNN',
]), {}, { w: 18 });
add('longstool', [
  'aooooooooooooo',
  'oooooooooooooO',
  'OOOOOOOOOOOOOO',
  '.B..........B.',
  '.B..........B.',
  '.B..........B.',
], {}, { below: 5 });
add('eomuk', [
  '..C..C..C..C..',
  '.tt.tt.tt.tt..',
  '.tT.tT.tT.tT..',
  '.tt.tt.tt.tt..',
  '.tT.tT.tT.tT..',
  'llllllllllllll',
  'lyyyayyyyayyyl',
  'lyayyyayyyyayl',
  'gggggggggggggg',
  'oooooooooooooo',
  'owwwwwwwwwwwwo',
  'owuuwuuwuuwuwo',
  'owwwwwwwwwwwwo',
  'OOOOOOOOOOOOOO',
  '.BB........BB.',
]);
// 포장 선반: 위에는 가져갈 봉지, 아래 칸에는 쌓아 둔 용기
add('togoshelf', [
  '.wwwww..aaaaa.',
  '.wwwwl..aoooO.',
  '.wrrwl..aowoO.',
  '.wwrwl..aoooO.',
  '.wwwwl..aoooO.',
  'tttttttttttttt',
  'TTTTTTTTTTTTTT',
  'bBBBBBBBBBBBBb',
  'bBwwwwBBooooBb',
  'bBlwwlBBoaaoBb',
  'bBwwwwBBooooBb',
  'tttttttttttttt',
  'TTTTTTTTTTTTTT',
  'bb..........bb',
]);
// 떡볶이 철판(두 칸). 만들어 둔 떡볶이가 있으면 끓는 모습 둘을 번갈아, 없으면 빈 철판(_empty)을 그린다.
const TTEOKPAN = (ladle, food) => [
  `.......................${ladle}.......`,
  `.......................${ladle}.......`,
  'llllllllllllllllllllllllllllll',
  ...food.map(r => `l${r}l`),
  'gggggggggggggggggggggggggggggg',
  'oooooooooooooooooooooooooooooo',
  'owwwwwwwwwwwwwwwwwwwwwwwwwwwwo',
  'owrrwrrwwrrwrrwwrrwrrwwrrwrrwo',
  'owrrrrrwwrrrrrwwrrrrrwwrrrrrwo',
  'owwrrrwwwwrrrwwwwrrrwwwwrrrwwo',
  'owwwrwwwwwwrwwwwwwrwwwwwwrwwwo',
  'owwwwwwwwwwwwwwwwwwwwwwwwwwwwo',
  'OOOOOOOOOOOOOOOOOOOOOOOOOOOOOO',
  '.BB........................BB.',
].map(r => r.slice(0, 30));
const wide = (name, lines) => add(name, lines, {}, { w: 32 });
wide('tteokpan', TTEOKPAN('gg', [
  'rrrrrrrrrrrrrrrrrrrrrrggrrrr',
  'rrwwwwrrnrrwwwwrrraarrggrwwr',
  'rrwwwcrrrrrwwwcrrraarrllrwcr',
  'rrrrrrrwwwwrrrrrnrrrrrllrrrr',
  'rnrraarwwwcrraarrrwwwwrrnrrr',
  'rrrraarrrrrraarrrrwwwcrrrrrr',
  'RRRRRRRRRRRRRRRRRRRRRRRRRRRR',
]));
wide('tteokpan_b', TTEOKPAN('gg', [
  'rrrrarrrrrrrrrrrrrarrrggrrrr',
  'rrwwwwrrnrawwwwrrraarrggrwwr',
  'rrwwwcrrrrrwwwcrrraarrllrwcr',
  'rarrrrrwwwwrrrrrnrrrrrllrrrr',
  'rnrraarwwwcrraarrrwwwwrrnrar',
  'rrrraarrrrrraarrarwwwcrrrrrr',
  'RRRRRRRRRRRRRRRRRRRRRRRRRRRR',
]));
wide('tteokpan_empty', TTEOKPAN('gg', [
  'GGGGGGGGGGGGGGGGGGGGGGggGGGG',
  'GggGGGGGGGGGGGGGGGGGGGggGGGG',
  'GgGGGGGGGGGGGGGGGGGGGGllGGGG',
  'GGGGGGGGGGGGGGGGGGGGGGllGGGG',
  'GGGGGGGGGGGGGGGGGGGGGGGGGGgG',
  'GGGGGGGGGGGGGGGGGGGGGGGGGggG',
  'KKKKKKKKKKKKKKKKKKKKKKKKKKKK',
]));

// ───── 말풍선에 뜨는 것, 손에 드는 것 ─────

addIcon('i_water', [
  'wwwwwwwwww',
  'wuuuuuuuuw',
  'uuwuuuuuuu',
  'uuwuuuuuUu',
  '.uwuuuuuU.',
  '.uuuuuuuU.',
  '.uuuuuuuU.',
  '.uuuuuuUU.',
  '..UUUUUU..',
]);
addIcon('i_radish', [
  '....yyyyyy..',
  '...yywwyyyy.',
  '...YYYYYYYY.',
  '.yyyyyy.....',
  'yywwyyyy.yy.',
  'YYYYYYYYyyyy',
  'wwwwwwwwwwww',
  '.wwwwwwwwww.',
  '...llllll...',
]);
addIcon('i_oneshot', [ // 장면 앨범: 사진기
  '...KKKKK....',
  'KKKKKKKKKKKK',
  'KGGGKllKGrGK',
  'KGGKluulKGGK',
  'KGGluwuulGGK',
  'KGGluuuulGGK',
  'KGGKluulKGGK',
  'KKKKKllKKKKK',
]);
// 어묵 꼬치
add('skewer', ['.C.', 'ttt', 'TTT', 'ttt', 'TTT', 'ttt', '.C.', '.C.'], {}, { w: 5 });
// 먹고 난 꼬치를 모아 둔 컵(꼬치 수만큼 이름 뒤에 _1부터 _4)
['.C...', '.C.C.', 'C.C.C', 'CC.CC'].forEach((sticks, i) => add(`stickcup_${i + 1}`, [sticks, sticks, 'wwwww', 'rrrrr', 'wwwwl'], {}, { w: 7 }));
add('togobag', [
  '..w....w..',
  '.w.w..w.w.',
  '.w..ww..w.',
  'wwwwwwwwww',
  'wwrrrrrrww',
  'wwrwwwwrww',
  'wwrrrrrrww',
  'wwwwwwwwwl',
  'lwwwwwwwwl',
  '.llllllll.',
], {}, { w: 12 });
// 다 먹고 쉬는 손님 앞에 남는 빈 그릇
add('plate_empty', ['.wwwwww.', 'wwllllww', 'wlaclllw', '.wwwwww.'], {}, { w: 10 });
add('cup_empty', ['wwwwww', 'wllBlw', 'wwwwww', '.wwww.', '.llll.'], {}, { w: 10 });
// 책가방: 손님 그림 위에 같은 자리로 겹쳐 그린다. 앞에서는 어깨끈만, 뒤에서는 가방이 보인다.
const BAG_COLORS = { r: null, y: { r: '#ffd34d', R: '#e0a520', y: '#e2432c' } };
for (const [color, pal] of Object.entries(BAG_COLORS)) {
  put(`schoolbag_${color}`, [...blank(10), '.....r....r.....', '.....r....r.....', '..R..r....r..R..', '..R..r....r..R..', '.....R....R.....'], { outline: false, pal });
  put(`schoolbag_${color}_back`, [...blank(9), '.....r....r.....', '....rrrrrrrr....', '....rrrrrrrr....', '....rRRRRRRr....', '....rrryyrrr....', '....RRRRRRRR....'], { outline: false, pal });
  put(`schoolbag_${color}_side`, [...blank(10), '...rrr..........', '..rrrrr.........', '..rRRRr.........', '..rryrr.........', '...RRR..........', ...blank(1)], { pal });
}
// 매운 것을 먹고 뿜는 불. 오른쪽으로 뿜는 그림이고, render.js가 뒤집거나 돌려 쓴다.
const FIRE = { outline: false };
put('fire_s', [
  '.........',
  '..yyy.y..',
  '.yaaayyy.',
  'waarraay.',
  'warrrraay',
  'waarraay.',
  '.yaaayyy.',
  '..yyy.y..',
  '.........',
], FIRE);
put('fire_a', [
  '......y....yy.......',
  '...yyaay.yaaay.y....',
  '..yaaooayaoooaya.y..',
  '.yaoorooaorrooaoay..',
  'waaorrrrorrrroooaay.',
  'waorrrrrrrrrrrroooay',
  'waaorrrrorrrroooaay.',
  '.yaoorooaorrooaoay..',
  '..yaaooayaoooaya.y..',
  '...yyaay.yaaay.y....',
  '......y....yy.......',
], FIRE);
put('fire_b', [
  '....yy.....y..y.....',
  '...yaay.yyaay..y....',
  '..yaooaaaoooaay.....',
  '.yaorrooorroooaayy..',
  'waorrrrorrrrrroooay.',
  'waaorrrrrrrrrrroooay',
  'waorrrrorrrrrroooay.',
  '.yaorrooorroooaayy..',
  '..yaooaaaoooaay.....',
  '...yaay.yyaay..y....',
  '....yy.....y..y.....',
], FIRE);
// 후루룩: 젓가락 끝에 들려 올라가는 면
put('noodle', ['c.c.c', 'c.c.c', 'c.c.c', '.c.c.', '.c.c.'], FIRE);

export const SHOP_ART = ART;
