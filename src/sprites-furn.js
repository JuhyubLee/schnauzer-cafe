// 1.9.0에서 더한 가구, 벽 장식, PC방 그림. sprites.js가 읽어서 등록한다. 글자와 색의 짝은 sprites.js의 PAL을 따른다.
// 여기서는 바깥 여백을 적지 않는다: pic()이 가로 가운데에 맞추고 둘레에 바깥선이 들어갈 빈 줄을 붙인다.

const SKY = '#7fb8ea', GLASS = '#dff1fb', SHINE = '#fffbe6';
const x = (ch, n) => ch.repeat(n);

// lines를 폭 w의 그림으로 만든다. below: 아래에 더 비워 둘 줄 수(테이블은 음식이 놓이는 높이를 맞추려고 띄운다)
export function pic(lines, { w = 16, below = 1 } = {}) {
  const len = lines[0].length, left = Math.floor((w - len) / 2);
  for (const [i, line] of lines.entries()) if (line.length !== len) throw new Error(`그림의 ${i}번째 줄 길이가 다르다: ${line}`);
  const blank = x('.', w);
  return [blank, ...lines.map(line => x('.', left) + line + x('.', w - len - left)), ...Array(below).fill(blank)];
}
// 말풍선과 단추에 넣는 16×16 아이콘
export function icon(lines) {
  const rows = pic(lines), blank = x('.', 16);
  while (rows.length < 16) { rows.push(blank); if (rows.length < 16) rows.unshift(blank); }
  return rows;
}

const ART = [];
const add = (name, lines, opts = {}, size) => ART.push([name, pic(lines, size), opts]);
const addWide = (name, lines, opts) => add(name, lines, opts, { w: 32 }); // 두 칸짜리
const addIcon = (name, lines, opts = {}) => ART.push([name, icon(lines), opts]);

// ───── 화분 ─────

add('cactus', [
  '....nn....',
  '..n.nn....',
  '..n.nnN.n.',
  '..nnnnN.n.',
  '....nnNnn.',
  '....nnN...',
  '....nnN...',
  '..oooooo..',
  '..aooooO..',
  '...ooooO..',
  '...oOOO...',
]);
add('sunflower', [
  '...yyyy...',
  '.yyYYYYyy.',
  '.yYbBbBYy.',
  'yyYBbBbYyy',
  'yyYbBbBYyy',
  '.yYBbBbYy.',
  '.yyYYYYyy.',
  '...yyyy...',
  '....nn....',
  '.nn.nn....',
  '.nnnnn.nn.',
  '....nnnnn.',
  '....nn....',
  '..uuuuuu..',
  '..uuuuuU..',
  '...uuuU...',
  '...UUUU...',
]);

// ───── 테이블, 두 칸 가구 ─────

add('table_soban', [
  '..BBBBBBBBBB..',
  '.BbbbbbbbbbbB.',
  'BbbbbbbbbbbbbB',
  'BbbbyybbyybbbB',
  'BbbbbbbbbbbbbB',
  '.BbbbbbbbbbbB.',
  '..BBBBBBBBBB..',
  '..B...BB...B..',
  '..B...BB...B..',
  '..B...BB...B..',
  '.BB...BB...BB.',
], {}, { below: 3 });
addWide('table_long', [
  `..${x('t', 7)}${x('w', 10)}${x('t', 7)}..`,
  ...Array(4).fill(`${x('t', 9)}${x('w', 10)}${x('t', 9)}`),
  `${x('T', 9)}${x('l', 10)}${x('T', 9)}`,
  `..${x('T', 7)}${x('l', 10)}${x('T', 7)}..`,
  ...Array(4).fill(`....BB${x('.', 16)}BB....`),
  `...BBBB${x('.', 14)}BBBB...`,
], {});
ART.at(-1)[1].push(x('.', 32), x('.', 32)); // 다른 테이블과 높이를 맞춘다

addWide('bench', [
  x('t', 28), x('T', 28),
  `..b${x('.', 22)}b..`,
  x('t', 28), x('T', 28),
  `..b${x('.', 22)}b..`,
  x('t', 28), x('t', 28), x('T', 28),
  `.BB${x('.', 22)}BB.`,
  `.BB${x('.', 22)}BB.`,
]);
const CUSHION = (a, b) => `${x(a, 10)}${b}${b}${x(a, 10)}`;
addWide('sofa', [
  `...${x('a', 22)}...`,
  `..a${x('a', 22)}a..`,
  `..a${CUSHION('o', 'O')}a..`,
  `..a${CUSHION('o', 'O')}a..`,
  `aaa${CUSHION('o', 'O')}aaa`,
  `aao${CUSHION('a', 'o')}oaa`,
  `aao${CUSHION('a', 'o')}oaa`,
  `aaO${x('O', 22)}Oaa`,
  `ooO${x('o', 22)}Ooo`,
  `oo${x('O', 24)}oo`,
  `.B${x('.', 24)}B.`,
], { pal: { a: '#a9d39b', o: '#7db36e', O: '#558a4c' } });

// 연못: 연잎과 잉어. 두 그림에서 잉어가 조금 헤엄친다.
const POND = (a, b, c) => [
  `.......${x('g', 16)}.......`,
  `....ggl${x('u', 16)}lgg....`,
  '..gl' + 'uuunnuuuuuuuuuuuuuuuuu' + 'lg..',
  `.g${a}g.`,
  `g${b}g`,
  `g${c}g`,
  '.G' + 'uuuuuwuuuuuuuuuuuunnnuuuuu' + 'G.',
  '..GU' + 'uuuuuuuuuuuuuuuuuunnuu' + 'UG..',
  `....GGU${x('U', 16)}UGG....`,
  `.......${x('G', 16)}.......`,
];
addWide('pond', POND('uunnnnuuuuuoouuuuuuuuuuuuu', 'uuuunnuuuuuuooowuuuunpuuuuuu', 'uuuuuuuuuuuuuoouuuunnnnuuuuu'));
addWide('pond_b', POND('uunnnnuuuuuuuuoouuuuuuuuuu', 'uuuunnuuuuuuuuuooowunpuuuuuu', 'uuuuuuuwuuuuuuuuoouunnnnuuuu'));

// 병풍: 네 폭에 매화, 산, 산과 물, 달과 소나무
const FOLD = [
  ['cccccc', 'cccccc', 'cccccc', 'ccyycc'],
  ['crcccc', 'cccccc', 'ccuccc', 'cyyyyc'],
  ['rrrccr', 'cccucc', 'cuuucc', 'ccyycc'],
  ['crccrr', 'ccuuuc', 'uuUuuc', 'cccccc'],
  ['cbbccr', 'cuuUuu', 'uUUUuu', 'ccnccc'],
  ['ccbbbc', 'uuUUUu', 'UUUUUu', 'cnnncc'],
  ['cccbcc', 'uUUUUU', 'nnUUnn', 'cnnnnc'],
  ['cccbrc', 'nnnUnn', 'nnnnnn', 'nnNnnn'],
  ['ccbbrr', 'nNnnnn', 'nnNnnn', 'nNNNnn'],
  ['ccbcrc', 'cuuuuc', 'uuuuuc', 'cnnncc'],
  ['ccbccc', 'uuwuuu', 'uuwwuu', 'ccbccc'],
  ['cccccc', 'cuuuuc', 'cuuuuc', 'ccbccc'],
];
addWide('screen_fold', [x('B', 29), ...FOLD.map(row => `B${row.join('B')}B`), x('B', 29), x('b', 29), x('b', 29), `B${Array(4).fill('.....' + '.B').join('')}`]);

// ───── 레트로 ─────

const TURNTABLE = (r1, r2) => [
  'tttttttttttt',
  'tKKKKKKttlGt',
  `tK${r1}KtGltt`,
  `tK${r2}Ktltwt`,
  'tKllllKttwwt',
  'tKKKKKKttttt',
  'TTTTTTTTTTTT',
  'bbbbbbbbbbbb',
  'brRyYuUnNwwb',
  'brRyYuUnNwwb',
  'brRyYuUnNwwb',
  'BBBBBBBBBBBB',
  'B..........B',
];
add('turntable', TURNTABLE('lKKl', 'KrrK'));
add('turntable_b', TURNTABLE('KllK', 'lrrl'));

const ARCADE = (a, b, c) => [
  '.oooooooooo.',
  '.oyryryryyo.',
  '.oooooooooo.',
  '.oKKKKKKKKo.',
  `.oK${a}Ko.`,
  `.oK${b}Ko.`,
  `.oK${c}Ko.`,
  '.oKKKKKKKKo.',
  'oooooooooooo',
  'oGKoorrooyyo',
  'OOOOOOOOOOOO',
  '.oooooooooo.',
  '.oorrrrrroo.',
  '.ooryyyyroo.',
  '.oorrrrrroo.',
  '.oooooooooo.',
  '.OOOOOOOOOO.',
  '.KK......KK.',
];
const PURPLE = { o: '#9a7bd0', O: '#6d52a3' };
add('arcade', ARCADE('uuuuuu', 'uyuuru', 'nnnnnn'), { pal: PURPLE });
add('arcade_b', ARCADE('uyuuuu', 'uuuuru', 'nnnnnn'), { pal: PURPLE });

const JUKEBOX = [
  '...rrrrrr...',
  '..ryyyyyyr..',
  '.ryaaaaaayr.',
  '.ryaKKKKayr.',
  '.ryaKwwKayr.',
  '.ryaKKKKayr.',
  '.ryaaaaaayr.',
  'rrrrrrrrrrrr',
  'rllllllllllr',
  'rlKlKlKlKllr',
  'rllllllllllr',
  'rrrrrrrrrrrr',
  'ryRyRyRyRyRr',
  'ryRyRyRyRyRr',
  'ryRyRyRyRyRr',
  'rrrrrrrrrrrr',
  'RRRRRRRRRRRR',
  '.KK......KK.',
];
add('jukebox', JUKEBOX);
add('jukebox_b', JUKEBOX, { pal: { y: '#8ce0ff', a: '#ff9ad2' } });

const TV = (a, b, c) => [
  '...G......G...',
  '....G....G....',
  '.....G..G.....',
  'bbbbbbbbbbbbbb',
  'bKKKKKKKKKbbbb',
  `bK${a}Kbyyb`,
  `bK${b}Kbyyb`,
  `bK${c}Kbbbb`,
  'bKnnnnnnnKblGb',
  'bKKKKKKKKKblGb',
  'BBBBBBBBBBBBBB',
  '..B........B..',
  '..B........B..',
];
add('tv_retro', TV('uuuuuuu', 'uwwuuyu', 'uuuunnn'));
add('tv_retro_b', TV('uuuuuuu', 'uuwwuyu', 'nuuuunn'));

// ───── 별밤 ─────

add('telescope', [
  '..........lll.',
  '........lllUUl',
  '......uuullUU.',
  '....uuuuull...',
  '..uuuuuUl.....',
  'GGuuuUU.......',
  '.GGUU.........',
  '....BB........',
  '....BBB.......',
  '...B.B.B......',
  '...B.B.B......',
  '..B..B..B.....',
  '..B..B..B.....',
  '.B...B...B....',
]);
add('moonlamp', [
  '....yyyy....',
  '..yyyyy.....',
  '.ywyy.......',
  '.yyy........',
  'ywyy........',
  'yyyy....y...',
  'yyyy........',
  '.yyyy....w..',
  '.yyyyy..yy..',
  '..yyyyyyyy..',
  '....yyyy....',
  '.....GG.....',
  '.....GG.....',
  '...GGGGGG...',
]);
add('globe', [
  '...uuuuuu..G',
  '..unnuuuuuG.',
  '.uunnnuuunG.',
  '.unnnnuunnuG',
  '.uunnnuunnuG',
  '.uuunuuunuuG',
  '.uuunuuuuuG.',
  '..uuuuunuuG.',
  '...uuuuuuG..',
  '.....GGG....',
  '.....GG.....',
  '...BBBBBB...',
  '..BBBBBBBB..',
]);

// ───── 한옥 ─────

add('moonjar', [
  '....llll....',
  '....wwww....',
  '..wwwwwwww..',
  '.wwwwwwwwww.',
  'wwwwwwwwwwwl',
  'wwwwwwwwwwwl',
  'wwuwwwwwwwll',
  'wuuuwwwwwwll',
  '.wuwwwwwwll.',
  '.wwwwwwwlll.',
  '..wwwwllll..',
  '....llll....',
  '.BBBBBBBBBB.',
  '..B......B..',
]);
add('cheongsa', [
  'BBBBBBBB..',
  'B.....B...',
  'B....yyy..',
  'B...rrrrr.',
  'B...rrrrr.',
  'B...ryyyr.',
  'B...uyyyu.',
  'B...uuuuu.',
  'B...UUUUU.',
  'B....yyy..',
  'B.....y...',
  'B.....y...',
  'B.........',
  'B.........',
  'B.........',
  'B.........',
  'BBB.......',
]);

// ───── 바다 ─────

add('palm', [
  '...nnn..nnn...',
  '.nnnnnnnnnnnn.',
  'nnn.nnnnnn.nnn',
  'nn..nNnnNn..nn',
  'n..nn.NN.nn..n',
  '...n..tt..n...',
  '..n...tt...n..',
  '......Tt......',
  '......tt......',
  '......Tt......',
  '......tt......',
  '......Tt......',
  '....ytttty....',
  '...yyyyyyyy...',
  '..yyyyyyyyyy..',
  '..cccccccccc..',
  '...cccccccc...',
  '...cccccccC...',
  '....CCCCCC....',
]);
add('surfboard', [
  '....uu....',
  '...uuuu...',
  '...uwwu...',
  '..uuwwuu..',
  '..uuwwuu..',
  '..ywwwwy..',
  '..ywwwwy..',
  '..uuwwuu..',
  '..uuwwuu..',
  '..uuwwuu..',
  '..uuwwuu..',
  '..ppwwpp..',
  '..ppwwpp..',
  '..uuwwuu..',
  '...uwwu...',
  '...uuuu...',
  '....uu....',
  '.cccccccc.',
  'cCcccCcccc',
]);

// ───── 정원 ─────

const BIRDCAGE = (a, b, c, d) => [
  '.....yy.....',
  '....y..y....',
  '...yyyyyy...',
  '..ycyccycy..',
  '.yccyccyccy.',
  `.y${a}y.`,
  `.y${b}y.`,
  `.y${c}y.`,
  `.y${d}y.`,
  '.yccybbyccy.',
  '.ybbbbbbbby.',
  '.yccyccyccy.',
  '.yyyyyyyyyy.',
  '.....YY.....',
  '.....YY.....',
  '.....YY.....',
  '.....YY.....',
  '...YYYYYY...',
];
add('birdcage', BIRDCAGE('ccyccycc', 'cuuccycc', 'uKuucycc', 'occuuUcc'));
add('birdcage_b', BIRDCAGE('ccycuucc', 'ccyuuKuc', 'ccUuucco', 'ccyccycc'));

// ───── 계절 ─────

add('scarecrow', [
  '.....yyyy.....',
  '...yyyyyyyy...',
  '..YYYYYYYYYY..',
  '....cccccc....',
  '....cKccKc....',
  '....ccrrcc....',
  '.....cccc.....',
  't..rrrrrrrr..t',
  'ttrrRrrrrRrrtt',
  't..rrrrrrrr..t',
  '....rruurr....',
  '....rrrrrr....',
  '....UUUUUU....',
  '....UUUUUU....',
  '....UU..UU....',
  '....yyBByy....',
  '......BB......',
  '......BB......',
]);
add('watermelon', [
  '..nnnnnnnn....',
  '.nNnnNnnNnn...',
  'nnNnnNnnNnnn..',
  'nnNnnNnnNnnnrr',
  'nnNnnNnnNnnrrr',
  '.nNnnNnnNnrrKr',
  '..nnnnnnnrrrrr',
  '........rrKrrw',
  '.......wwwwwwn',
  '.......nnnnnn.',
]);
add('tube', [
  '...rrwwwwrr...',
  '..rrrwwwwrrr..',
  '.rrrrwwwwrrrr.',
  '.wwww....wwww.',
  'wwww......wwww',
  'wwww......wwww',
  '.wwww....wwww.',
  '.rrrrwwwwrrrr.',
  '..rrrwwwwrrr..',
  '...rrwwwwrr...',
]);
add('strawberry', [
  '...nn..nn.....',
  '..nnnnnnnnnn..',
  '.nnrnnnnrnnnn.',
  '.nrrrnnrrrnnn.',
  '..nrnnnnrnrnn.',
  '.nnnnrnnnnrrn.',
  '..nnrrrnnnrn..',
  '.tttttttttttt.',
  '.tTTTTTTTTTTt.',
  '.tttttttttttt.',
  '.TTTTTTTTTTTT.',
]);
const HEATER = (a, b) => [
  '.....gggg.....',
  '....gggggg.g..',
  '...ggggggggg..',
  '....gggggg....',
  '.KKKKKKKKKKKK.',
  '.KrrrrrrrrrrK.',
  `.KrG${a}GrK.`,
  `.KrG${b}GrK.`,
  `.KrG${a}GrK.`,
  `.KrG${b}GrK.`,
  '.KrrrrrrrrrrK.',
  '.KRRRRRRRRRRK.',
  '.KKKKKKKKKKKK.',
  '..K........K..',
];
add('heater', HEATER('yayaya', 'ayayay'));
add('heater_b', HEATER('ayoyay', 'yayaoa'));
add('tangerine', [
  '....oo..oo....',
  '..oonoooonoo..',
  '.oaoooooooaoo.',
  '.tttttttttttt.',
  '.tTTTTTTTTTTt.',
  '.ttwwwwwwwwtt.',
  '.ttwooowwwwtt.',
  '.ttwooownnwtt.',
  '.ttwwwwwwwwtt.',
  '.TTTTTTTTTTTT.',
]);

// ───── 가게마다 레벨 9~12에 열리는 큰 가구 ─────

const PLINTH = ['.cccccccccccc.', '..CCCCCCCCCC..', '..cccYYYYccc..', '..cccccccccC..', '.CCCCCCCCCCCC.'];
const addGold = (name, build) => {
  add(name, [...build('q', 'y'), ...PLINTH], { pal: { q: SHINE } });
  add(`${name}_b`, [...build('y', 'q'), ...PLINTH], { pal: { q: SHINE } });
};

const ROASTER = (a, b) => [
  '......GGGG....',
  '......GKKG....',
  '.......GG.....',
  '..rrrrrrrrrr..',
  '.rrrrrrrrrrrr.',
  '.rrKKKKrrrrrr.',
  `.rK${a}Krryyr.`,
  `.rK${b}Krryyr.`,
  `.rK${a}Krrrrr.`,
  '.rrKKKKrrrrrr.',
  '.RRRRRRRRRRRR.',
  '..G..gggg..G..',
  '..G.gBbBbg.G..',
  '..G..gggg..G..',
  '.GGG......GGG.',
];
add('roaster', ROASTER('bBbB', 'BbBb'));
add('roaster_b', ROASTER('BbBb', 'bBbB'));
add('cakestand', [
  '.....rr.....',
  '....wwww....',
  '....pwpw....',
  '...llllll...',
  '.....ll.....',
  '...wwwwww...',
  '...ywywyw...',
  '..llllllll..',
  '.....ll.....',
  '..cccccccc..',
  '..bcbcbcbc..',
  '..cccccccc..',
  '.llllllllll.',
  '.....ll.....',
  '...llllll...',
  '.tttttttttt.',
  '.TTTTTTTTTT.',
  '..B......B..',
]);
add('lamp_crystal', [
  '.....yy.....',
  '...y.yy.y...',
  '..yyyyyyyy..',
  '.zyzyzzyzyz.',
  '.z.zzzzzz.z.',
  '...z.zz.z...',
  '.....zz.....',
  ...Array(10).fill('.....YY.....'),
  '...YYYYYY...',
  '..YYYYYYYY..',
], { pal: { z: GLASS } });
addGold('statue_cup', (q, y) => [
  '....y...y.....',
  '.....y...y....',
  '..yyyyyyyy....',
  `..y${q}yyy${y}yyyy..`,
  `..y${q}yyy${y}yy.y..`,
  '..yyyyyyyy.y..',
  '..yyyyyyyyyy..',
  '...yyyyyy.....',
  '..YYYYYYYY....',
]);

add('hatstand', [
  '.....bb.....',
  '.oooobb.....',
  'oooooobbuu..',
  '.OOOObbuuuu.',
  '....bbbUUUUU',
  '.....bb.....',
  '.rr..bb.....',
  'rrrrbbb.nn..',
  'RRRRRbbnnnn.',
  '.....bbbNNNN',
  ...Array(5).fill('.....bb.....'),
  '...bbbbbb...',
  '..bb....bb..',
]);
add('shoecase', [
  'BBBBBBBBBBBBBB',
  'BwwwwwwwwwwwwB',
  'BwrrwwwwuuwwwB',
  'BwrrrrwwuuuuwB',
  'BttttttttttttB',
  'BwwwwwwwwwwwwB',
  'BwKKwwwwyywwwB',
  'BwKKKKwwyyyywB',
  'BttttttttttttB',
  'BwwwwwwwwwwwwB',
  'BwppwwwwnnwwwB',
  'BwppppwwnnnnwB',
  'BttttttttttttB',
  'BBBBBBBBBBBBBB',
  'B............B',
]);
const SPOTLIGHT = [
  '...KKKKKK...',
  '..KKKKKKKK..',
  '..KyyyyyyK..',
  '..KywwyyyK..',
  '..KywwyyyK..',
  '..KyyyyyyK..',
  '..KKKKKKKK..',
  '...KKKKKK...',
  ...Array(7).fill('.....GG.....'),
  '....GGGG....',
  '...G.GG.G...',
  '..G..GG..G..',
];
add('spotlight', SPOTLIGHT);
add('spotlight_b', SPOTLIGHT, { pal: { y: '#ffb3e2' } });
add('spotlight_f', SPOTLIGHT, { pal: { y: '#ffffff', w: '#ffffff', k: '#ffe6b0' } }); // 패션쇼에서 번쩍이는 순간
addGold('statue_dress', (q, y) => [
  '....y....y....',
  '....yy..yy....',
  '....yyyyyy....',
  '.....yyyy.....',
  '.....YYYY.....',
  `....yy${q}y${y}y....`,
  `...yy${q}yyy${y}y...`,
  `..yyy${q}yyy${y}yy..`,
  '..yyyyyyyyyy..',
]);

add('softserve', [
  '.pppppppppp.',
  '.pwwppppwwp.',
  '.pppppppppp.',
  '.llllllllll.',
  '.lKlKllKlKl.',
  '.llllllllll.',
  '.GGGGGGGGGG.',
  '.GzzwwzzzzG.',
  '.GzwwwwzzzG.',
  '.GzwwwwzzzG.',
  '.GzaaaazzzG.',
  '.GzzaazzzzG.',
  '.GGGGGGGGGG.',
  '.pppppppppp.',
  '.pppppppppp.',
  '.PPPPPPPPPP.',
  '.K........K.',
], { pal: { z: GLASS } });
const HOTBAR = (s1, s2) => [
  s1, s2,
  '....t..t..t...',
  '....t..t..t...',
  '.llltlltlltll.',
  '.lyyyayyayyal.',
  '.lyayyayyayyl.',
  '.llllllllllll.',
  '.rrrrrrrrrrrr.',
  '.rwwrrwwrrwwr.',
  '.rrrrrrrrrrrr.',
  '.RRRRRRRRRRRR.',
  '.BB........BB.',
];
add('hotbar', HOTBAR('..w....w......', '...w....w.....'));
add('hotbar_b', HOTBAR('...w....w.....', '..w....w......'));
const BOXES = ['UuuuUuuuUuuuU', 'UuuyUuuyUuuyU', 'UuuuUuuuUuuuU'], BOX_BAR = x('U', 13);
add('locker', [
  BOX_BAR, ...BOXES, BOX_BAR,
  'UuuuUKKKUuuuU', 'UuuyUKnKUuuyU', 'UuuuUKKKUuuuU', BOX_BAR,
  'UtttUuuuUuuuU', 'UtBtUuuyUuuyU', 'UtttUuuuUuuuU', BOX_BAR,
  ...BOXES, BOX_BAR,
]);
addGold('statue_samgak', (q, y) => [
  '......yy......',
  '.....yyyy.....',
  `.....y${q}yy.....`,
  `....yy${q}y${y}y....`,
  '....yyyyyy....',
  '...yyYYYYyy...',
  '...yYYYYYYy...',
  '..yyYYYYYYyy..',
  '..yyYYYYYYyy..',
]);

// ───── PC방 ─────

const NAVY = { v: '#5a6fb5', V: '#3d4d85' };
add('pcdesk', [
  'KKKKKKKKKKKKKK',
  'KuuuuuKKnnnnnK',
  'KuwwuuKKnwnnnK',
  'KuuuuuKKnnnnnK',
  'KKKKKKKKKKKKKK',
  '...GG....GG...',
  'llllllllllllll',
  'lwwwwwwllllrll',
  'lwlwlwwlllyyll',
  'llllllllllllll',
  'vvvvvvvvvvvvvv',
  'vyyyvvvvvvvvvv',
  'vvvvvvvvvvvvvv',
  'VVVVVVVVVVVVVV',
], { pal: NAVY });

// PC석: 모니터가 달린 책상. 손님이 쓰는 동안에는 render.js가 모니터에 아래의 화면(pcscr_…)을 겹쳐 그린다.
const PCSEAT = side => [
  'KKKKKKKKKKKK',
  'KSSSSSSSSSSK',
  'KSsSSSSSSSSK',
  'KSSSSSSSSSSK',
  'KSSSSSSSSSSK',
  'KKKKKKKKKKKK',
  '.....GG.....',
].map(row => side + row + side).concat([
  'tttttttttttttt',
  'ttwwwwwwwwttKt',
  'ttwlwlwlwwtttt',
  'TTTTTTTTTTTTTT',
  'T............T',
  'T..........KKT',
  'T..........KyT',
  'T............T',
]);
for (const [name, pal] of Object.entries({
  pcseat: {}, pcseat_comfort: { t: '#ffcf96', T: '#cf6410' }, pcseat_power: { t: '#5f626e', T: '#3a3542', w: '#ff8a7a', l: '#8ce0ff' },
  pcseat_quiet: { t: '#cfe7c8', T: '#66ad5c' }, pcseat_pair: { t: '#fbd0dc', T: '#e07a78' }, pcseat_premium: { t: '#3a3542', T: '#e0a520', K: '#262229', w: '#ffe58a', l: '#ffd34d' },
})) add(name, PCSEAT(name === 'pcseat_quiet' ? 'M' : '.'), { pal: { ...pal, S: '#46546f', s: '#6b7a99' } }); // 조용한 작업석에는 양옆에 칸막이가 있다
// PC석 앞 칸에 저절로 놓이는 의자(뒷모습). 자리 종류마다 색이 다르다. 커플 PC석은 둘이 앉는 긴 의자다.
const CHAIR = [
  '..oooooooo..',
  '.oaaaaaaaao.',
  '.oaaaaaaaao.',
  '.oaaaaaaaao.',
  '.oOOOOOOOOo.',
  '.oaaaaaaaao.',
  '.oaaaaaaaao.',
  '..oooooooo..',
  '..OOOOOOOO..',
  '.....GG.....',
  '..KKKKKKKK..',
];
const LOVESEAT = [
  '.ooooo..ooooo.',
  'oaaaaaooaaaaao',
  'oaaaaaooaaaaao',
  'oaaaaaooaaaaao',
  'oOOOOOooOOOOOo',
  'oaaaaaooaaaaao',
  'oaaaaaooaaaaao',
  'oooooooooooooo',
  'OOOOOOOOOOOOOO',
  '..GG......GG..',
  '.KKKKK..KKKKK.',
];
const CHAIR_PALS = Object.entries({
  any: ['#a9c1ea', '#7f9bd0', '#5b74aa'], comfort: ['#ffb35c', '#f58a1f', '#cf6410'], power: ['#6b6f7d', '#e2432c', '#a82a1c'],
  quiet: ['#a9d39b', '#66ad5c', '#3f7a45'], pair: ['#fbd0dc', '#f7a8a0', '#e07a78'], premium: ['#4a4552', '#ffd34d', '#e0a520'],
}).map(([kind, [a, o, O]]) => [kind, { a, o, O }]);
for (const [kind, pal] of CHAIR_PALS) add(`pcchair_${kind}`, kind === 'pair' ? LOVESEAT : CHAIR, { pal });

// 말풍선에 넣는 자리 그림: 켜진 모니터와 그 자리의 의자. 의자 색을 보고 가게에서 같은 자리를 찾는다.
const SEAT_ICON = {
  one: ['tttoooooottt', 'ttoaaaaaaott', '..oaaaaaao..', '..oOOOOOOo..', '..oooooooo..'],
  two: ['oooooooooooo', 'oaaaaooaaaao', 'oaaaaooaaaao', 'oOOOOooOOOOo', 'oooooooooooo'],
};
for (const [kind, pal] of CHAIR_PALS) {
  addIcon(`pi_seat_${kind}`, ['KKKKKKKKKKKK', 'KuuuuuuuuuuK', 'KuwwuuuuyuuK', 'KuwwuuuuuuuK', 'KnnnnnnnnnnK', 'KKKKKKKKKKKK',
    ...SEAT_ICON[kind === 'pair' ? 'two' : 'one']], { pal });
}
// 멈춘 컴퓨터를 톡톡 두드리라고 아래를 가리키는 손. 오른쪽에는 두드린 횟수를 점으로 그릴 자리를 비워 둔다(render.js).
addIcon('pi_fix', [
  '..oooooo....',
  '.ssssssss...',
  '.ssssssss...',
  '.ssPsPsPs...',
  '.ssPsPsP....',
  '.ss.PPP.....',
  '.ss.........',
  '.ss.........',
  '.ss.........',
]);
// 어느 자리에 앉힐지 가리키는 화살표
add('here', [
  '..yyyyyy..',
  '..yyyyyy..',
  '..yyyyyy..',
  'yyyyyyyyyy',
  '.yyyyyyyy.',
  '..yyyyyy..',
  '...yyyy...',
  '....yy....',
], {}, { w: 12 });
// 손님이 보는 화면(모니터 안쪽 10×4). 온 까닭마다 두 장을 번갈아 보여 준다. fix는 멈춰서 지지직거리는 화면이다.
for (const [name, frames] of Object.entries({
  game: [['uuuuuuuuuu', 'uuuuuyuuuu', 'urruuuuNuu', 'nnnnnnnnnn'], ['uuuuuuuuuu', 'urruuyuuuu', 'uuuuuNuuuu', 'nnnnnnnnnn']],
  video: [['PPPPPPPPPP', 'PPPwPPPPPP', 'PPwwwPPPPP', 'rrrwwwwwww'], ['PPPPPPPPPP', 'PPPPPwPPPP', 'PPPPwwwPPP', 'rrrrrrwwww']],
  work: [['wwwwwwwwww', 'wGGGGGGGww', 'wGGGKwwwww', 'wwwwwwwwww'], ['wwwwwwwwww', 'wGGGGGGGww', 'wGGGGGGKww', 'wwwwwwwwww']],
  pair: [['uuuuKKpppp', 'uruuKKpppp', 'uuuuKKppyp', 'nnnnKKPPPP'], ['uuuuKKpppp', 'uuuuKKppyp', 'uruuKKpppp', 'nnnnKKPPPP']],
  quick: [['UUUUUUUUUU', 'wwGGGGGwww', 'wuuwGGGGww', 'wuuwGGGwww'], ['UUUUUUUUUU', 'wuuwGGGGww', 'wuuwGGGwww', 'wwwwwwwwww']],
  fix: [['wKGwlKGwKl', 'KlwGKwGKlw', 'GwKlGlKwGK', 'lKGwKGwlKw'], ['KGwlKwKGlK', 'wKGKlGwKwG', 'lGwKwKGlKw', 'GwKlGwKKGl']],
  // 게임에서 이겼을 때와 졌을 때(render.js의 손님 반응)
  win: [['yyyyrryyyy', 'yyrrrrrryy', 'yyyrrrryyy', 'yyrryyrryy'], ['wwwwrrwwww', 'wwrrrrrrww', 'wwwrrrrwww', 'wwrrwwrrww']],
  lose: [['GGGGGGGGGG', 'GKGKGGKGKG', 'GGKGGGGKGG', 'GKGKGGKGKG'], ['GGGGGGGGGG', 'GKGKGGKGKG', 'GGKGGGGKGG', 'GKGKGGKGKG']],
})) frames.forEach((rows, i) => ART.push([`pcscr_${name}_${i}`, rows, { outline: false }]));
// 받은 헤드셋: 손님 그림 위에 같은 자리로 겹쳐 그린다.
ART.push(['pcheadset', [
  '.....KKKKKK.....',
  '....K......K....',
  '...K........K...',
  '..K..........K..',
  '..K..........K..',
  '.rrK........Krr.',
  '.rrK........Krr.',
  '.RRK........KRR.',
], { outline: false }]);

// 손님이 먹고 간 자리에 남는 것. 책상 위에 놓인다. 누르면 치운다.
const small = (name, lines) => add(name, lines, {}, { w: 12 });
small('mess_food', [
  '.......cc.',
  '.....cc...',
  'yRooccooRy',
  'yyoooooRyy',
  '.yyyyyyyy.',
  '..aaaaaa..',
]);
small('mess_snack', [
  '.rrrrr....',
  'ryyyyrK.a.',
  'ryyyyrK...',
  'rrrrrrK.a.',
  '.RRRRR.a..',
]);
small('mess_drink', [
  '..........',
  '.uuuuuul..',
  'uuwwuuull.',
  'uuwwuuull.',
  '.UUUUUUlUU',
]);
// 치울 자리 위에 뜨는 말풍선 그림: 빗자루와 반짝임
addIcon('pi_clean', [
  '..........bb',
  '.U.......bb.',
  'UwU.....bb..',
  '.U.....bb...',
  '......bb....',
  '....rrrr....',
  '...yyrrr..U.',
  '..yayyrr.UwU',
  '.yayayyr..U.',
  'yayayyy.....',
]);
// 먹을 것이 다 떨어진 조리기 위에 뜨는 말풍선 그림: 불 위의 냄비
addIcon('pi_cook', [
  '.....kk.....',
  '...yyyyyy...',
  '..yyyyyyyy..',
  '.kkkkkkkkkk.',
  'YyyyyyyyyyyY',
  '.yyyyyyyyyy.',
  '..YYYYYYYY..',
  '............',
  '..r...r..r..',
  '.ror.rorror.',
  '.oyo.oyooyo.',
]);
// 손님의 반응: 웃긴 영상을 볼 때(ㅋㅋ), 작업하다가 좋은 생각이 났을 때
ART.push(['rx_lol', ['...........', '.wwww.wwww.', '....w....w.', '.wwww.wwww.', '....w....w.', '....w....w.', '...........']]);
ART.push(['rx_idea', ['.........', '...yyy...', '..ywyyy..', '..yyyyy..', '..yyyyy..', '...yyy...', '...lll...', '...ggg...', '.........']]);

add('pcshelf', [
  'KKKKKKKKKKKKKK',
  'KrryyrroonnuuK',
  'KrRyYrRoOnNuUK',
  'KllllllllllllK',
  'KwwrrwwrrwwrrK',
  'KwRRwwRRwwRRwK',
  'KllllllllllllK',
  'KyyaayyaayyaaK',
  'KyYaoyYaoyYaoK',
  'KllllllllllllK',
  'KppmmppmmppmmK',
  'KpPmMpPmMpPmMK',
  'KllllllllllllK',
  'KvvvvvvvvvvvvK',
  'KKKKKKKKKKKKKK',
], { pal: NAVY });
add('pcfridge', [
  'KKKKKKKKKK',
  'KvvvvvvvvK',
  'KvwwvvwwvK',
  'KKKKKKKKKK',
  'KzzzzzzzlK',
  'KrrzuuzzlK',
  'KRRzUUzzGK',
  'KllllllllK',
  'KzzzzzzzlK',
  'KnnzyyzzlK',
  'KNNzYYzzlK',
  'KllllllllK',
  'KzzzzzzzlK',
  'KoozppzzlK',
  'KOOzPPzzlK',
  'KKKKKKKKKK',
  'KGGGGGGGGK',
  'KKKKKKKKKK',
], { pal: { ...NAVY, z: GLASS } });
add('pcsofa', [
  '..vvvvvvvvvv..',
  '.vvvvvvvvvvvv.',
  '.vvvvvvvvvvvv.',
  'vvVVVVVVVVVVvv',
  'vvyyvvvvvvvvvv',
  'vvyyvvvvvvvvvv',
  'VVvvvvvvvvvvVV',
  'VVVVVVVVVVVVVV',
  '.K..........K.',
], { pal: { v: '#8a7bd0', V: '#6656a8' } });
add('pcpartition', [
  x('K', 14),
  ...Array.from({ length: 12 }, (_, i) => `K${(i % 4 < 2 ? 'gG' : 'Gg').repeat(6)}K`),
  x('K', 14),
  'KK..........KK',
], { pal: { g: '#7a86a8', G: '#5b6688' } });
add('pccharger', [
  'KKKKKKKK',
  'KnnnnnnK',
  'KnnwynnK',
  'KnwyynnK',
  'KnnyywnK',
  'KnnywnnK',
  'KnnnnnnK',
  'KKKKKKKK',
  'KGGGGGGK',
  'KwGrGuGK',
  'KwKrKuKK',
  '.w.r.u..',
  'KKKKKKKK',
]);
const PCNEON = [
  'KKKKKKKKKKKKKK',
  'KKKppppppppKKK',
  'KKpKKKKKKKKpKK',
  'KpKKpKKKKzKKpK',
  'KpKpppKKzKzKpK',
  'KpKKpKKKKzKKpK',
  'KpKKKppppKKKpK',
  'KpKKpKKKKpKKpK',
  'KKppKKKKKKppKK',
  'KKKKKKKKKKKKKK',
  '......GG......',
  '......GG......',
  '....GGGGGG....',
];
add('pcneon', PCNEON, { pal: { p: '#8ce0ff', z: '#ff7ac8' } });
add('pcneon_b', PCNEON, { pal: { p: '#ff7ac8', z: '#ffe36e' } });
const SERVER = lights => [
  ...lights.flatMap(l => ['KKKKKKKKKKKK', 'KGGGGGGGGGGK', `KG${l}GllllGK`, 'KGGGGGGGGGGK']),
  'KKKKKKKKKKKK',
  'KK........KK',
];
add('pcserver', SERVER(['nGu', 'yGn', 'nGn', 'uGy']));
add('pcserver_b', SERVER(['uGn', 'nGy', 'yGu', 'nGn']));
const BIGSCREEN = rows => [x('K', 30), ...rows.map(r => `K${r}K`), x('K', 30), `${x('.', 12)}GGGGGG${x('.', 12)}`, `${x('.', 9)}${x('G', 12)}${x('.', 9)}`];
const GAME_TOP = [x('q', 28), 'qqqwwwqqqqqqqqqqqqqqqwwwwqqq', 'qqwwwwwqqqqqqqqqqqqqqqqqqqqq'];
const GAME_LOW = [x('n', 28), 'NbNNbNNNbNNbNNNbNNbNNNbNNbNN'];
addWide('pcscreen', BIGSCREEN([...GAME_TOP,
  'qqqqqqqqqqqqyqyqyqqqqqqqqqqq', x('q', 28),
  'qqqqqqqqqqqooooooooqqqqqqqqq',
  'qqqqrrqqqqqOOOOOOOOqqqqqnnqq',
  'qqqrrrrqqqqqqqqqqqqqqqqnnnnq',
  'qqqqssqqqqqqqqqqqqqqqqqnnnnq',
  'qqqruurqqqqqqqqqwwqqqqqnNnnq',
  ...GAME_LOW]), { pal: { q: SKY } });
addWide('pcscreen_b', BIGSCREEN([...GAME_TOP,
  'qqqqqqqqqqqqqyqyqqqqqqqqqqqq', 'qqqqqqqqrrqqqqqqqqqqqqqqqqqq',
  'qqqqqqqrrrrooooooooqqqqqqqqq',
  'qqqqqqqqssqOOOOOOOOqqqqqnnqq',
  'qqqqqqqruurqqqqqqqqqqqqnnnnq',
  'qqqqqqqqqqqqqqqqqqqqqqqnnnnq',
  'qqqqqqqqqqqqqqqqqwwqqqqnNnnq',
  ...GAME_LOW]), { pal: { q: SKY } });

// ───── 벽 장식 ─────

// 벽시계: 벽에 걸면 render.js가 바늘을 지우고 기기 시계에 맞춰 다시 그린다.
add('clock', [
  '...tttttt...',
  '..twwwwwwt..',
  '.twwwKwwwwt.',
  '.twwwKwowwt.',
  '.twwwKowwwt.',
  '.twwwwwwwwt.',
  '.twwwwwwwwt.',
  '..twwwwwwt..',
  '...tttttt...',
  '....BBBB....',
  '.....yy.....',
  '.....yy.....',
]);
add('poster_food', [
  'cccccccccccc',
  'cyyyyyyyyyyc',
  'cyrrrrrrrryc',
  'cyrwrrwrrryc',
  'cyrrwrrrwryc',
  'cyrrrrrrrryc',
  'cywwwwwwwwyc',
  'cyywwwwwwyyc',
  'cyyyyyyyyyyc',
  'cyKKyKyKKKyc',
  'cyyyyyyyyyyc',
  'cccccccccccc',
]);
add('garland', [
  'BB..........BB',
  'rrBBB....BBBpp',
  'rrryyBBBBuuppp',
  '.r.yyynnnuu.p.',
  '....y.nnn.u...',
  '.......n......',
]);
add('wallshelf', [
  '..nn.......rr.',
  '.nnnn..uu.rrr.',
  '.nNnn..uu.rrr.',
  '..oo...UU.rrr.',
  'tttttttttttttt',
  'TTTTTTTTTTTTTT',
  '.B..........B.',
]);
add('painting_sea', [
  'yyyyyyyyyyyyyy',
  'yuuuuuuuuuuuuy',
  'yuuwwuuuuuyuuy',
  'yuuuuuuuuuuuuy',
  'yUUUUUwUUUUUUy',
  'yUUUUwwUUUUUUy',
  'yUUUwwwUUUUUUy',
  'yUUbbbbbUUUUUy',
  'yUUUUUUUUUwUUy',
  'yyyyyyyyyyyyyy',
]);
add('wreath', [
  '...nnnnnn...',
  '..nnrnnnnn..',
  '.nnN....nrn.',
  '.nr......nn.',
  '.nN......Nn.',
  '.nnn....nnn.',
  '..nnNrrNnn..',
  '...nrrrrn...',
  '....r..r....',
]);
add('kite', [
  'wwwwwwwwwwww',
  'wrrwwwwwwuuw',
  'wrwwwwwwwwuw',
  'wwwwyyyywwww',
  'wwwyyttyywww',
  'wwwyyttyywww',
  'wwwwyyyywwww',
  'wnwwwwwwwwow',
  'wnnwwwwwwoow',
  'wwwwwwwwwwww',
  '.....ww.....',
  '......ww....',
  '.....ww.....',
]);
add('wheel', [
  '.....bb.....',
  '.b..bbbb..b.',
  '..bbb..bbb..',
  '..bb.bb.bb..',
  '.bb..bb..bb.',
  'bbbbbyybbbbb',
  'bbbbbyybbbbb',
  '.bb..bb..bb.',
  '..bb.bb.bb..',
  '..bbb..bbb..',
  '.b..bbbb..b.',
  '.....bb.....',
]);
const STRING = ['K.....KK.....K', '.K...K..K...K.', '..KKK....KKK..', '..y.a....y.a..', '..y.a....y.a..'];
add('stringlight', STRING);
add('stringlight_b', STRING, { pal: { y: '#ffb35c', a: '#ffe36e' } });
const NEON_HEART = [
  'KKKKKKKKKKKK',
  'KKppKKKKppKK',
  'KpKKpKKpKKpK',
  'KpKKKppKKKpK',
  'KpKKKKKKKKpK',
  'KKpKKKKKKpKK',
  'KKKpKKKKpKKK',
  'KKKKpKKpKKKK',
  'KKKKKppKKKKK',
  'KKKKKKKKKKKK',
];
add('neonheart', NEON_HEART, { pal: { p: '#ff7ac8' } });
add('neonheart_b', NEON_HEART, { pal: { p: '#ffb3e2' } });
add('pcposter', [
  'qqqqqqqqqqqq',
  'qyqqqqqqqqyq',
  'qqqqqllqqqqq',
  'qqqqlwwlqqqq',
  'qqqqluulqqqq',
  'qqqqlwwlqqqq',
  'qqqrlwwlrqqq',
  'qqqrrwwrrqqq',
  'qqqqqyyqqqqq',
  'qyqqqaaqqqqq',
  'qqqqqqqqqqyq',
  'qqqqqqqqqqqq',
], { pal: { q: '#2c3a66' } });

// ───── 창문 (28×20, '.'으로 바깥이 비친다) ─────

const WIN_EDGE = x('k', 28);
ART.push(['window_white', [
  WIN_EDGE, `k${x('w', 26)}k`,
  ...Array.from({ length: 16 }, (_, i) => (i === 7 ? `k${x('w', 26)}k` : `kw${x('.', 11)}ww${x('.', 11)}wk`)),
  `k${x('l', 26)}k`, WIN_EDGE,
], { outline: false }]);
ART.push(['window_hanok', [
  WIN_EDGE, `k${x('b', 26)}k`,
  ...Array.from({ length: 16 }, (_, i) => (i % 4 === 3 ? `k${x('b', 26)}k` : `kb${('....b').repeat(2)}.bb.${('b....').repeat(2)}bk`)),
  `k${x('B', 26)}k`, WIN_EDGE,
], { outline: false }]);

// ───── 러그 (바깥선 없이 칸을 채운다) ─────

function rug(edge, line, paint) {
  const rows = [];
  for (let y = 0; y < 16; y++) {
    let row = '';
    for (let i = 0; i < 16; i++) {
      const d = Math.min(i, y, 15 - i, 15 - y);
      row += d === 0 ? '.' : d === 1 ? edge : d === 2 ? line : paint(i - 3, y - 3);
    }
    rows.push(row);
  }
  return rows;
}
const at = (map, bg) => (i, y) => (map[y]?.[i] && map[y][i] !== ' ' ? map[y][i] : bg);
const addRug = (name, rows, pal) => ART.push([name, rows, { outline: false, pal }]);
addRug('rug_star', rug('O', 'y', at(['          ', ' y        ', 'yyy    w  ', ' y        ', '      y   ', '     yyy  ', '  w   y   ', '          ', '        w ', '          '], 'q')), { O: '#1f2a4d', q: '#2c3a66' });
addRug('rug_flower', rug('P', 'w', at(['          ', '  w    w  ', ' wyw  wyw ', '  w    w  ', '    w     ', '   wyw    ', '    w   w ', ' w     wyw', 'wyw     w ', ' w        '], 'p')));
addRug('rug_check', rug('R', 'w', (i, y) => ((Math.floor(i / 2) + Math.floor(y / 2)) % 2 ? 'r' : 'w')));
addRug('rug_wave', rug('U', 'w', (i, y) => ((y + [0, 1, 2, 1, 0][i % 5]) % 5 === 2 ? 'w' : 'u')));
addRug('rug_mat', rug('N', 'q', (i, y) => ((i + y) % 4 === 0 ? 'Y' : y % 2 ? 'q' : 'c')), { q: '#e8d08c', c: '#dcc079', Y: '#c9a95c' });

// ───── 말풍선 아이콘, 단추 ─────

addIcon('pi_pc', [
  'KKKKKKKKKKKK',
  'KuuuuuuuuuuK',
  'KuwwuuuuuuuK',
  'KuwuuuuuyuuK',
  'KuuuuuuuuuuK',
  'KnnnnnnnnnnK',
  'KKKKKKKKKKKK',
  '.....GG.....',
  '...GGGGGG...',
]);
addIcon('pi_headset', [
  '...KKKKKK...',
  '..K......K..',
  '.K........K.',
  'rr........rr',
  'rr........rr',
  'rr........rr',
  'RR........RR',
  '..........K.',
  '......KKKK..',
]);
addIcon('undo', [
  '....oo......',
  '..oooo......',
  'oooooooooo..',
  'ooooooooooo.',
  '..oooo...ooo',
  '....oo....oo',
  '..........oo',
  '.........ooo',
  '...oooooooo.',
  '...ooooooo..',
]);

addIcon('cue', ['rrr', 'rrr', 'rrr', 'rrr', 'rrr', '...', 'rrr', 'rrr']);

// ───── 친구가 쓰는 가구와 놀잇감 (2.0.0) ─────

// 개집: 자는 친구의 얼굴은 render.js가 문 안(왼쪽에서 4~11번 칸, 9~15번 줄)에 그린다.
add('doghouse', [
  '......rr......',
  '.....rrrr.....',
  '....rrrrrr....',
  '...rrrrrrrr...',
  '..rrrrrrrrrr..',
  '.rrrrrrrrrrrr.',
  'RRRRRRRRRRRRRR',
  '.cccccccccccc.',
  '.cccKKKKKKccc.',
  '.ccKKKKKKKKcc.',
  '.ccKKKKKKKKcc.',
  '.ccKKKKKKKKcc.',
  '.ccKKKKKKKKcc.',
  '.ccKKKKKKKKcc.',
  '.cCKKKKKKKKCc.',
  '.CCCCCCCCCCCC.',
]);
add('cattower', [
  '.tttttttttt...',
  '.TTTTTTTTTT...',
  '....cc........',
  '....CC........',
  '....cc..tttttt',
  '....CC..TTTTTT',
  '....cc....cc..',
  '....CC....CC..',
  '....cc....cc..',
  '.tttttttttttt.',
  '.ttKKKKtttttt.',
  '.tKKKKKKttttt.',
  '.tKKKKKKttwtt.',
  '.tKKKKKKttttt.',
  'TTTTTTTTTTTTTT',
]);
add('petbowl', [
  '..bbBbbBbb..',
  '.uuuuuuuuuu.',
  '.uuuwwwwuuu.',
  '.uuuuuuuuuu.',
  'UUUUUUUUUUUU',
], {}, { below: 2 });
add('toybox', [
  '...rr....yy...',
  '..rwrr..ywyy..',
  '..rrrr.nyyyy..',
  '...rr.nnnuu...',
  '.tttttttttttt.',
  '.tTTTTTTTTTTt.',
  '.tttwwwwwwttt.',
  '.tttwoowowttt.',
  '.tttwwwwwwttt.',
  '.TTTTTTTTTTTT.',
  '.b..........b.',
]);
// 물놀이장: 친구가 들어가면 앞쪽 테두리(_front)를 한 번 더 그려서 몸이 물에 잠겨 보이게 한다.
const POOL_FRONT = ['uuwwuuwwuuwwuuwwuuwwuuwwuuww', 'wwuuwwuuwwuuwwuuwwuuwwuuwwuu', `.${x('U', 26)}.`];
addWide('petpool', [
  '....uuwwuuwwuuwwuuwwuuww....',
  `..uw${x('q', 20)}wu..`,
  `.wu${x('q', 22)}uw.`,
  `uw${x('q', 24)}wu`,
  `wu${x('q', 24)}uw`,
  ...POOL_FRONT,
], { pal: { q: '#a8dcf5' } });
addWide('petpool_front', [`wu${x('q', 24)}uw`, ...POOL_FRONT], { pal: { q: '#a8dcf5' } });
add('ball', ['.rrw.', 'rrwww', 'rwwwr', 'wwwrr', '.wrr.'], {}, { w: 7 });
add('lure', ['..p..', '.ppP.', '.ypP.', '.yyP.', '..y..', '..Y..'], {}, { w: 7 });

export const FURN_ART = ART;
