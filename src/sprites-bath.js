// 6호점 목욕탕(2.4.0)의 그림: 가구, 거품과 물, 말풍선, 샴푸, 그리고 씻는 동물의 세 모습. sprites.js가 읽어서 등록한다. 글자와 색의 짝은 sprites.js의 PAL을 따른다.
import { icon } from './sprites-furn.js';
import { bottle } from './mix.js';

const ART = [];
const put = (name, rows, opts = {}) => ART.push([name, rows, opts]); // 여백까지 적은 그림
const bare = (name, rows, pal) => put(name, rows, { outline: false, pal }); // 바깥선이 없는 것(거품, 물)
const addIcon = (name, lines, opts) => put(name, icon(lines), opts);

// ───── 거품 ─────
// 샴푸마다 거품의 색이 다르다 [밝은 색, 그늘]. 이름은 data.js의 RECIPES와 mix.js의 foam이 쓴다.
export const FOAMS = {
  white: ['#ffffff', '#cfe3f2'], pink: ['#ffd9de', '#f3a9b6'], lemon: ['#fff3b0', '#ecd06a'], mint: ['#d3f5e6', '#92d3ba'], purple: ['#e6daf7', '#b9a2e0'],
  choco: ['#e3c7a8', '#b98d63'], sky: ['#d6edfb', '#9cc9ea'], peach: ['#ffe0c8', '#f2b08a'], honey: ['#ffe6b0', '#e6b85c'], star: ['#cdd6ff', '#8f9fe0'],
};
const foam = (name, rows) => { for (const [color, [x, X]] of Object.entries(FOAMS)) bare(`${name}_${color}`, rows, { x, X, W: '#ffffff' }); };
// 욕조의 테두리로 넘치는 거품, 몸에 묻은 거품
foam('bt_foam', [
  '.....xx.....x...',
  '..xxxWxx..xxxx..',
  '.xWxxxxxxxxWxxx.',
  'xxxxxxXxxxxxxxxx',
  'xxWxxxxxxXxxWxxx',
  '.XxxxXxxxxxxxxX.',
  '..XX..XXXX.XXX..',
]);
// 문지를수록 머리의 거품이 커진다: 모자(1) → 뿔(2) → 왕관(3)
foam('bt_foam1', [
  '......xx....',
  '.....xWxx...',
  '....xxxxX...',
  '...xWxxxxx..',
  '..xxxxxxWxx.',
  '.xxWxxxxxxxX',
  '.XxxxxXxxxX.',
]);
foam('bt_foam2', [
  '.xx........xx.',
  'xWxx......xxWx',
  'xxxxx....xxxxX',
  '.xWxxx..xxWxX.',
  '.xxxxxxxxxxxX.',
  '..xxWxxxxWxxX.',
  '..XxxxXXxxxX..',
]);
foam('bt_foam3', [
  '..x....x....x.',
  '.xWx..xWx..xWx',
  '.xxx.xxxxx.xxx',
  '.xxxxxxxxxxxxx',
  '.XxxWxxxxWxxxX',
  '..XXxxXXxxXXX.',
]);
// 물방울, 비눗방울, 반짝임, 펑 하고 나오는 선, 빗질한 털 뭉치, 흙 발자국, 바닥의 물
// 양머리 수건: 머리에 쓴다
put('bt_sheep', ['....wwwww....', '.wwwwwwwwwww.', 'wwwwwwwwwwwww', 'wlwwwwwwwwwlw', '.wwlllllllww.']);
bare('bt_drop', ['.u.', 'uuu', 'uwu', '.u.']);
bare('bt_soap', ['..uuu..', '.u...u.', 'u.ww..u', 'u.w...u', 'u.....u', '.u...u.', '..uuu..']);
bare('bt_soap_s', ['.uu.', 'uw.u', 'u..u', '.uu.']);
bare('bt_spark', ['...y...', '...y...', '..ywy..', 'yywwwyy', '..ywy..', '...y...', '...y...']);
bare('bt_burst', [
  '..........y..........',
  '....y.....y.....y....',
  '.....y....y....y.....',
  '......y.......y......',
  '.....................',
  '.yyy.............yyy.',
  '.....................',
  '......y.......y......',
  '.....y.........y.....',
  '....y...........y....',
]);
bare('bt_fur', ['.xx.x.', 'xxXxxx', '.xxxX.', '..xx..'], { x: '#e9bd6e', X: '#cf9a45' });
bare('bt_print', ['b.b', '...', 'bbb', '.b.']);
bare('bt_puddle', ['...uuuuuu...', '.uuuwuuuuuu.', 'uuuuuuuuwuuu', '.uuuuuuuuuu.', '...uuuuu....']);

// ───── 씻는 곳 ─────
// 욕조, 대야, 온천탕은 앞쪽 테두리(RIM번째 줄)부터 동물 앞에 다시 그린다. 그래서 동물이 안에 들어가 있는 것처럼 보인다(render-bath.js).
export const RIM = { bathtub: 5, catbasin: 4, hotspring: 9 };
put('bathtub', [
  '................',
  '...wwwwwwwwww...',
  '.wwUUUUUUUUUUww.',
  '.wUuuuuuuuuuuUw.',
  '.wuuuuuuuuuuuuw.',
  '.wwwwwwwwwwwwww.',
  '.lwwwwwwwwwwwwl.',
  '..aooowoowooOO..',
  '..aoowoooowoOO..',
  '..aooowwwwooOO..',
  '..aooowwwwooOO..',
  '...aooowwooOO...',
  '....OOOOOOOO....',
  '....ww....ww....',
  '................',
]);
put('catbasin', [
  '................',
  '...QQQQQQQQQQ...',
  '.QQuuuuuuuuuuQQ.',
  '.QuuuuuuuuuuuuQ.',
  '.QQQQQQQQQQQQQQ.',
  '..qqqqqqqqqqqq..',
  '..qqqqqqqqqqRR..',
  '...qqqqqqqqRR...',
  '....RRRRRRRR....',
  '................',
], { pal: { Q: '#e8705a', q: '#cf4a36', R: '#a5321f' } });
// 온천탕(두 칸): 나무 탕과 대나무 물길
put('hotspring', [
  '...........................nn...',
  '...........................nN...',
  '......................nnnnnnN...',
  '......................NNNNNnN...',
  '..tttttttttttttttttttttuttttnN..',
  '.tTTTTTTTTTTTTTTTTTTTTTuTTTTTTt.',
  '.tMmmmmmmmmmmmmmmmmmmmwuwmmmmMt.',
  '.tmmmmmmmmmmmmmmmmmmmmmwmmmmmmt.',
  '.tmmmmmmmmmmmmmmmmmmmmmmmmmmmmt.',
  '.tttttttttttttttttttttttttttttt.',
  '.Tttttttttttttttttttttttttttttt.',
  '.tttTttttttTttttttTttttttTttttt.',
  '.tttTttttttTttttttTttttttTttttt.',
  '.tttTttttttTttttttTttttttTttttt.',
  '.BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.',
  '.tttTttttttTttttttTttttttTttttt.',
  '.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT.',
  '................................',
]);

// ───── 드라이룸 ─────
// 유리창(가로 10칸, 세로 12줄)이 시작하는 자리. 안에 든 동물은 이 안에만 그린다.
export const PANE = { x: 3, y: 6, w: 10, h: 12 };
const DRYROOM = pane => [
  '................',
  '....gggggggg....',
  '....gGgGgGgG....',
  '..wwwwwwwwwwww..',
  '.wwwwwwwwwwwwww.',
  '.wwwwwwwwwwwwww.',
  ...Array(12).fill(`.wo${pane.repeat(10)}ow.`),
  '.woooooooooooow.',
  '.wwwwwwwwwwwwww.',
  '.wnwywwwwwGGGww.',
  '.wwwwwwwwwwwwww.',
  '.llllllllllllll.',
  '..GG........GG..',
];
put('dryroom', DRYROOM('u'));
put('dryroom_on', DRYROOM('z'), { pal: { z: '#ffe9b0' } });
put('dryroom_open', DRYROOM('G'));

// ───── 샴푸 솥 ─────
// 1과 2는 지금 만드는 거품의 색으로 물들인다(sprites.js의 tintedSprite). 쉬는 솥에는 물만 있다.
const SOAPPOT = foam => [
  ...foam,
  '..tTTTTTTTTTTt..',
  '...taaaaaaaat...',
  '...tttttttttT...',
  '....tttttttT....',
  '.....TTTTTT.....',
  '.....yryyry.....',
  '.wwwwwwwwwwwwww.',
  '.llllllllllllll.',
  '.mmmmmmmmmmmmmm.',
  '.mwwwwwmmwwwwwm.',
  '.mwpwywmmwuwnwm.',
  '.mwpwywmmwuwnwm.',
  '.mwwwwwmmwwwwwm.',
  '.MMMMMMMMMMMMMM.',
  '..GG........GG..',
  '................',
];
const POT_PAL = { 1: '#ffffff', 2: '#cfe3f2' };
put('soappot', SOAPPOT(['................', '................', '................', '................', '................', '..TuuuuuuuuuuT..']));
put('soappot_on', SOAPPOT(['................', '................', '.......11.......', '....1111w11.....', '...1w11111111...', '..T1111211121T..']), { pal: POT_PAL });
put('soappot_on_b', SOAPPOT(['................', '......1.........', '..........1.....', '.....11w1111....', '...111111w111...', '..T1121111211T..']), { pal: POT_PAL });
put('soappot_done', SOAPPOT(['.......11.......', '.....111w11.....', '....1w111111....', '...1111111w11...', '..11w111121111..', '..T1111111121T..']), { pal: POT_PAL });

// ───── 부탁을 들어주는 가구 ─────
put('towelrack', [
  '................',
  '.tttttttttttttt.',
  '.tBBBBBBBBBBBBt.',
  '.tBpppBmmmByyyt.',
  '.tBpPpBmMmByYyt.',
  '.tBpppBmmmByyyt.',
  '.tttttttttttttt.',
  '.tBBBBBBBBBBBBt.',
  '.twwwBuuuBpppBt.',
  '.twlwBuUuBpPpBt.',
  '.twwwBuuuBpppBt.',
  '.tttttttttttttt.',
  '.tCCCCCCCCCCCCt.',
  '.tCcCcCcCcCcCct.',
  '.tcCcCcCcCcCcCt.',
  '.tCcCcCcCcCcCct.',
  '.tTTTTTTTTTTTTt.',
  '..BB........BB..',
  '................',
]);
put('bt_duck', ['...yyy..', '..yyyey.', '..yyyyoo', 'y.yyyyy.', 'yyyyyyy.', '.yyyYYy.', '..yyyy..']); // 욕조에 띄우는 고무 오리
put('duckbasket', [
  '................',
  '..yyy.....yyy...',
  '.yyyey...yyyey..',
  '.yyyyoo..yyyyoo.',
  'yyyyyy.yyyyyyy..',
  'yyyyyyyyyyyyyyy.',
  '.tttttttttttttt.',
  '.tTtTtTtTtTtTtT.',
  '..TtTtTtTtTtTt..',
  '..tTtTtTtTtTtT..',
  '..TtTtTtTtTtTt..',
  '...TTTTTTTTTT...',
  '................',
]);
// 빗질 테이블: BRUSH_TOP번째 줄이 동물이 서는 판이다.
export const BRUSH_TOP = 14;
put('brushtable', [
  '..........GGGGG.',
  '..........G...G.',
  '..........G...G.',
  '.........rrr..G.',
  '.........r.r..G.',
  '.........rrr..G.',
  ...Array(8).fill('..............G.'),
  '.gggggggggggggg.',
  '.GGGGGGGGGGGGGG.',
  '.llllllllllllll.',
  '...ll......ll...',
  '...ll.tttt.ll...',
  '..lllllllllll...',
  '...ll......ll...',
  '..GGG......GGG..',
  '................',
]);
put('ribbondesk', [
  '.....PPPPPP.....',
  '...PPuuuuuuPP...',
  '..PuuwwuuuuuuP..',
  '..PuwuuuuuuuuP..',
  '..PuuuuuuuuuuP..',
  '..PuuuuuuuuuuP..',
  '...PPuuuuuuPP...',
  '.....PPPPPP.....',
  '......PPPP......',
  '.pppppppppppppp.',
  '.wwwwwwwwwwwwww.',
  '.wrrrwyyywUUUww.',
  '.wrwrwywywUwUww.',
  '.wrrrwyyywUUUww.',
  '.pppppppppppppp.',
  '.wwwwwwyywwwwww.',
  '.wwwwwwwwwwwwww.',
  '.PPPPPPPPPPPPPP.',
  '..PP........PP..',
  '................',
]);
put('bt_bow', ['.rr...rr.', '.rrr.rrr.', '.rrRrRrr.', '.rrr.rrr.', '.rr...rr.']); // 달아 준 리본
// 포토존(두 칸): 구름 배경과 삼각 깃발
put('photozone', [
  '................................',
  '.oooooooooooooooooooooooooooooo.',
  '.ouuuuuuuuuuuuuuuuuuuuuuuuuuuuo.',
  '.ourrruyyyunnnuppprurruyyyunnuo.',
  '.ouuruuuyuuunuuupuuuruuuyuuunuo.',
  '.ouuuuuuuuuuuuuuuuuuuuuuuuuuuuo.',
  '.ouuuuuuuuuuuuuuuuuuuuuuuuuuuuo.',
  '.ouuuwwwuuuuuuuuuuuuuuuwwwuuuuo.',
  '.ouuwwwwwuuuuuuuuuuuuuwwwwwuuuo.',
  '.ouwwwwwwwuuuuppuppuuwwwwwwwuuo.',
  '.ouuuuuuuuuuuuppppppuuuuuuuuuuo.'.slice(0, 32),
  '.ouuuuuuuuuuuuupppuuuuuuuuuuuuo.',
  '.ouuuuuuuuuuuuuupuuuuuuuuuuuuuo.',
  '.ouuuuuuuuuuuuuuuuuuuuuuuuuuuuo.',
  '.onnnuuuuunnnnuuuuunnnnnuuuunno.',
  '.onnnnnnnnnnnnnnnnnnnnnnnnnnnno.',
  '.onnnnnnnnnnnnnnnnnnnnnnnnnnnno.',
  '.onNnnnnnNnnnnnnnnNnnnnnnnNnnno.',
  '.oooooooooooooooooooooooooooooo.',
  '..OO........................OO..',
  '................................',
]);
put('bt_cam', [ // 포토존 앞에 서는 사진기
  '....gg......',
  '.GGGGGGGG...',
  '.GuuGGGrG...',
  '.GuuGGGGG...',
  '.GGGGGGGG...',
  '....BB......',
  '....BB......',
  '...B..B.....',
  '...B..B.....',
  '..B....B....',
  '..B....B....',
]);

// ───── 꾸미는 가구 ─────
// 샴푸 진열장: 만들어 둔 샴푸가 많을수록 칸이 찬다(_0 비었음, _1 조금, 이름만 쓴 것이 가득)
const SHAMPOOSHELF = (up, down) => [
  '................',
  '.tttttttttttttt.',
  ...up.map(r => `.t${r}t.`),
  '.tttttttttttttt.',
  ...down.map(r => `.t${r}t.`),
  '.tttttttttttttt.',
  '.tTTTTTTTTTTTTt.',
  '.tTTTTTyyTTTTTt.',
  '.tttttttttttttt.',
  '..BB........BB..',
  '................',
];
const EMPTY5 = Array(5).fill('C'.repeat(12)), UP = ['CCCCCCCCCCCC', 'CpCCyCCuCCnC', 'CPCCYCCUCCNC', 'pppyyyuuunnn', 'pppyyyuuunnn'], DOWN = ['CCCCCCCCCCCC', 'CwCCmCCaCCrC', 'ClCCMCCoCCRC', 'wwwmmmaaarrr', 'wwwmmmaaarrr'];
put('shampooshelf', SHAMPOOSHELF(UP, DOWN));
put('shampooshelf_1', SHAMPOOSHELF(['CCCCCCCCCCCC', 'CpCCyCCCCCCC', 'CPCCYCCCCCCC', 'pppyyyCCCCCC', 'pppyyyCCCCCC'], EMPTY5));
put('shampooshelf_0', SHAMPOOSHELF(EMPTY5, EMPTY5));
put('milkfridge', [
  '................',
  '..wwwwwwwwwwww..',
  '..wyyywwwwyyyw..',
  '..wwwwwwwwwwww..',
  '..wGGGGGGGGGGw..',
  '..wGyyGyyGyyGw..',
  '..wGyyGyyGyyGw..',
  '..wGyyGyyGyyGw..',
  '..wGllllllllGw..',
  '..wGyyGppGyyGw..',
  '..wGyyGppGyyGw..',
  '..wGyyGppGyyGw..',
  '..wGGGGGGGGGGw..',
  '..wwwwwwwwwwww..',
  '..wwwwwwwwwwww..',
  '..llllllllllll..',
  '...GG......GG...',
  '................',
]);
// 가게 표시(벽): 발바닥 위로 김이 오른다
put('bathsign', [
  '....w...w...w...',
  '...ww..ww..ww...',
  '...w...w...w....',
  '...ww..ww..ww...',
  '....w...w...w...',
  '...kkkkkkkkkk...',
  '..kooooooooook..'.slice(0, 16),
  '.koooowoowooook.',
  '.koowoowwoowook.',
  '.koowowwwwowook.',
  '.kooowwwwwwoook.',
  '.kooowwwwwwoook.',
  '.koooowwwwooook.',
  '..kOOOOOOOOOOk..',
  '...kkkkkkkkkk...',
], { outline: false });
const BUBBLER = (top, mouth) => [
  '................',
  ...top,
  `.....P${mouth}P.....`,
  '......PPPP......',
  '.......gg.......',
  '...pppppppppp...',
  '..pppppppppppp..',
  '..pwwppyyppwwp..',
  '..pppppyypppPp..',
  '..PPPPPPPPPPPP..',
  '...GG......GG...',
  '................',
];
put('bubbler', BUBBLER(['......PPPP......', '.....PuuuuP.....', '.....PuwuuP.....'], 'uuuu'));
put('bubbler_b', BUBBLER(['......PPPP......', '.....PuuuuP.....', '.....PuuwuP.....'], 'uwuu'));
// 고래 분수: 등에서 물을 뿜는다
const WHALE = spout => [
  '................',
  ...spout,
  '.......uu.......',
  '....UUUUUUU...U.',
  '..UUUUUUUUUU.UU.',
  '.UUUUUUUUUUUUUU.',
  '.UKUUUUUUUUUUU..',
  '.UUUUUUUUUUUU...',
  '.wwwwwwwUUUU....',
  '..wlwlwwwUU.....',
  '.ggggggggggggg..'.slice(0, 16),
  '.gllllllllllllg.',
  '.gGGGGGGGGGGGGg.',
  '..GG........GG..',
  '................',
];
put('whale', WHALE(['.....u....u.....', '....u.u..u.u....', '.......uu.......', '.......uu.......']));
put('whale_b', WHALE(['...u........u...', '....uu.uu.uu....', '......uuuu......', '.......uu.......']));
// 달빛 석등: 밤에 둘레를 밝힌다
put('stonelamp', [
  '................',
  '.......ll.......',
  '......llgg......',
  '....llllgggg....',
  '..llllllggggGG..',
  '.gggggggGGGGGGG.'.slice(0, 16),
  '....lyyyyyyG....',
  '....lyywwyyG....',
  '....lywwwwyG....',
  '....lyywwyyG....',
  '....lyyyyyyG....',
  '...llllggggGG...',
  '......lggG......',
  '......lggG......',
  '......lggG......',
  '......lggG......',
  '....lllggGGG....',
  '...lllgggGGGG...',
  '................',
]);
const GOLDDUCK = (face, body, wing) => [
  '................',
  '......yyyy......',
  `.....${face}yyy.....`,
  '.....yyyyey.....',
  '.....yyyyyooo...',
  '......yyyyoo....',
  '..y..yyyyyy.....',
  '..yyyyyyyyyy....',
  `..${body}${wing}yy....`,
  '..yyyyyyYYyy....',
  '...yyyyyyyy.....',
  '....YYYYYY......',
  '..CCCCCCCCCCCC..',
  '..tttttttttttt..',
  '..ttttyyyytttt..',
  '..ttttyyyytttt..',
  '.TTTTTTTTTTTTTT.',
  '................',
];
put('statue_duck', GOLDDUCK('ywy', 'ywyyy', 'YYY'));
put('statue_duck_b', GOLDDUCK('ywW', 'yWwyy', 'YYY'), { pal: { W: '#fffbe6' } });

// ───── 말풍선에 뜨는 것 ─────
addIcon('i_towel', ['..pppppppppp.', '.pPpppppppppp', '.pPPpwwwwpppp', '.pPpPwwwwpppp', '.pPPpwwwwpppp', '.pPpppppppppp', '.wwwwwwwwwwww', '.wlwwwwwwwwww', '.wllwwwwwwwww', '.wwwwwwwwwwww']);
addIcon('i_duck', ['....yyyy.....', '...yyyyyy....', '...yyyKyyoo..', '...yyyyyyooo.', '....yyyyyoo..', 'y..yyyyyy....', 'yyyyyyyyyyy..', 'yyyyYYYyyyy..', '.yyyyYYyyy...', '..yyyyyyy....']);
addIcon('i_fluff', ['......yy......', '.y...yyyy...y.', '.yyyyywwyyyyy.', '..yywwwwwwyy..', '..ywwwrrwwwy..', 'yyywwwrrwwwyyy', '.yywwwrrwwwyy.', '..ywwwwwwwwy..', 'yyyywwrrwwyyyy', '..yyywwwwyyy..', '.yyyyyyyyyyyy.', '.y...yyyy...y.']); // 다 부풀어서 펑 하고 나올 참이다
addIcon('i_comb', ['.........tt..', '........ttTt.', '.......ttTt..', '......ttTt...', '.....ttTt....', 'aaaaattt.....', 'aoooooooa....', 'aooooooooa...', 'gagagagaga...', 'g.g.g.g.g....', 'g.g.g.g.g....']);
addIcon('i_bow', ['.rrr.....rrr.', '.rrrrr.rrrrr.', '.rrRrrrrrRrr.', '.rrRRrrrRRrr.', '.rrRrrrrrRrr.', '.rrrrr.rrrrr.', '.rrr.rrr.rrr.', '....rr.rr....', '...rr...rr...', '..rr.....rr..']);
addIcon('i_dryer', ['gggggggggggg', 'wwwwwwwwwwww', 'woooooooooow', 'wouuuuuuuuow', 'wouuuwwuuuow', 'wouuuuuwuuow', 'wouwwuuwuuow', 'wouuuwwuuuow', 'wouuuuuuuuow', 'woooooooooow', 'wnwywwwGGGww']); // 드라이룸이 모자랄 때
addIcon('i_tub', ['wwwwwwwwwwww', 'wUuuuuuuuuUw', 'wuuuuuuuuuuw', 'wwwwwwwwwwww', '.aoowoowooO.', '.aowooooooO.', '.aoowwwwooO.', '..aoowwooO..', '...OOOOOO...', '...ww..ww...']);
addIcon('i_surprise', ['rrr', 'rrr', 'rrr', 'rrr', 'rr.', '...', 'rr.', 'rr.']);
addIcon('bi_bath', ['...w...w...w..', '..ww..ww..ww..', '..w...w...w...', '..ww..ww..ww..', '...w...w...w..', '.oooooooooooo.', 'oooowoowooooOO'.slice(0, 14), 'ooowowwowoooOO'.slice(0, 14), 'oooowwwwooooOO'.slice(0, 14), 'ooowwwwwwoooOO'.slice(0, 14), '.oooowwoooooO.', '..OOOOOOOOOO..']);

// ───── 샴푸 ─────
// 병(또는 비누)의 모양과 가운데 그림은 mix.js의 나만의 샴푸와 같고, 색은 여기서 더 여러 가지로 칠한다 [이름, 모양, 그림, 밝은 색, 그늘]
for (const [name, shape, deco, x, X] of [
  ['f_purebar', 'bar', 'paw', '#fff7ea', '#cfd2d9'], ['f_barley', 'round', null, '#e9c48e', '#b98d63'], ['f_berryshampoo', 'round', 'heart', '#f7a8a0', '#e07a78'], ['f_lemonbar', 'bar', 'star', '#ffe27a', '#e0a520'],
  ['f_teashampoo', 'long', 'flower', '#a9d99a', '#66ad5c'], ['f_milkrinse', 'long', 'drop', '#fffaf2', '#e2d6c4'], ['f_lavender', 'round', 'flower', '#cbb6ec', '#9c82cf'], ['f_mudpack', 'bar', null, '#a98463', '#6b4329'],
  ['f_honeyshampoo', 'long', 'star', '#ffb93c', '#cf7a10'], ['f_starfoam', 'round', 'star', '#6d7fc4', '#39446b'],
]) put(name, bottle(shape, deco, { 1: 'x', 2: 'X', 3: 'W' }), { pal: { x, X, W: '#ffffff' } });

export const BATH_ART = ART;

// ───── 씻는 동물의 모습 ─────
// 꾸질꾸질(dirty) → 쭈글쭈글(wet) → 뽀송(fluff). 종마다 새로 그리지 않고, 지금 있는 그림(sprites.js의 PET_ROWS와 PET_LEGS)의 털 칸을 고쳐서 만든다.
// body: 몸 11줄, legs: 다리(짧은 종은 2줄, 보통 3줄, 긴 종은 4줄). 글자는 sprites.js의 동물 그림과 같은 역할이다(g G l s w가 털).
const isFur = ch => 'gGlsw'.includes(ch);
const HEAD_X = 6; // 이 칸부터 오른쪽이 머리
const join = grid => grid.map(r => r.join(''));
const pad = (rows, l, r, t) => { const w = rows[0].length + l + r; return [...Array(t).fill('.'.repeat(w)), ...rows.map(x => '.'.repeat(l) + x + '.'.repeat(r))]; };

// 산책하고 온 모습: 발과 배와 등에 흙이 묻었다. b와 B는 흙이다.
const MUD = [[6, 3], [7, 2], [7, 3], [7, 4], [8, 3], [8, 4], [8, 5], [9, 1], [9, 6], [9, 7], [10, 1], [10, 2], [10, 4], [10, 5], [10, 6], [10, 8], [10, 9], [3, 8], [3, 9], [4, 8], [7, 12], [7, 13], [6, 13], [8, 12]];
export function dirty(body, legs) {
  const grid = body.map(r => [...r]);
  for (const [y, x] of MUD) if (isFur(grid[y][x])) grid[y][x] = (x + y) % 3 ? 'b' : 'B';
  return [...join(grid), ...legs.map(r => r.replace(/[fq]/g, 'b').replace(/F/g, 'B'))];
}
// 젖은 모습: 털이 붙어서 머리와 몸이 홀쭉해지고 꼬리를 감춘다.
export function wet(body, legs) {
  const grid = body.map(r => [...r]);
  for (const row of grid) {
    const xs = row.map((ch, x) => (x > HEAD_X && isFur(ch) ? x : -1)).filter(x => x >= 0);
    if (xs.length && xs.at(-1) - xs[0] >= 5) row[xs[0]] = row[xs.at(-1)] = '.';
  }
  for (let x = 0; x <= HEAD_X; x++) {
    for (let y = 0; y < 7; y++) if (isFur(grid[y][x])) grid[y][x] = '.';
    if (isFur(grid[7][x]) && x < 5) grid[7][x] = '.';
  }
  for (const x of [8, 10, 12]) if (grid[10][x] === '.') grid[10][x] = 'G'; // 턱에서 떨어지는 털 가닥
  return [...join(grid), ...legs];
}
// 뽀송한 모습: 털이 한 겹 부풀고 끝이 몽실몽실하다. 털이 많은 종(more)은 머리와 몸이 공처럼 둥글어진다. 23×18
export function fluff(body, legs, more) {
  let grid = pad([...body, ...legs], 4, 3, 4).map(r => [...r]);
  const ring = keep => {
    const out = grid.map(r => [...r]);
    for (let y = 0; y <= 14; y++) for (let x = 0; x < grid[0].length; x++) {
      if (grid[y][x] !== '.') continue;
      const near = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => grid[y + dy]?.[x + dx]).filter(ch => ch && isFur(ch));
      if (near.length && keep(x, y)) out[y][x] = near[0] === 'G' && !'gG'.includes(near[1] || 'g') ? 'g' : near[0];
    }
    grid = out;
  };
  const inHead = (x, y) => ((x - 14) / 6.9) ** 2 + ((y - 9) / 6.6) ** 2 <= 1; // 머리가 둥글게 남도록 옆으로 삐져나온 털은 뺀다
  ring((x, y) => x < 9 || inHead(x, y));
  if (more) ring((x, y) => (x < 9 ? (x + y) % 2 === 0 : inHead(x, y)));
  ring((x, y) => (x + y * 2) % 5 === 0 && (y < 10 || x < 8)); // 몽실한 끝
  return join(grid);
}
export const MORE_FUR = ['pome', 'bichon', 'poodle', 'maltese', 'golden', 'schnauzer', 'cocker'];
// 머리만(욕조와 드라이룸 안). 13×10
export const headOf = rows => pad(rows.slice(0, 10).map(r => r.slice(5, 16)), 1, 1, 0);
