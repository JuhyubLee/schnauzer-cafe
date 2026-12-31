// 3호점 옷가게(2.7.0)의 그림: 가구, 말풍선, 선물 상자. sprites.js가 읽어서 등록한다. 글자와 색의 짝은 sprites.js의 PAL을 따른다. 사람과 강아지가 입는 옷은 sprites-wear.js에 있다.
import { icon } from './sprites-furn.js';
import { RACK } from './sprites-wear.js';
import { TINTS } from './data.js';

const EMPTY = '................', WIDE = EMPTY + EMPTY;
const ART = [];
const add = (name, rows, opts = {}) => ART.push([name, rows, opts]);
const addIcon = (name, lines, opts = {}) => ART.push([name, icon(lines), opts]);
const GLASS = { z: '#cfe6f4' };

// ───── 거울 ─────

// 앞에 선 손님이 비친다. MIRROR, MIRROR3: 유리의 자리 [가로, 세로, 폭, 높이](render-clothes.js가 여기에 손님을 비춘다)
const glass = (w, shine) => Array.from({ length: w }, (_, x) => (x === shine ? 'w' : 'z')).join('');
add('mirror', [
  EMPTY, '.....bbbbbb.....', '...bbyyyyyybb...', '..bbzzzzzzzzbb..',
  ...Array.from({ length: 21 }, (_, y) => `.b${glass(12, y > 1 && y < 6 ? 11 - y : y > 14 && y < 19 ? 23 - y : -1)}b.`),
  '.bbbbbbbbbbbbbb.', '..bb........bb..', EMPTY,
], { pal: GLASS });
export const MIRROR = [2, 3, 12, 22];
// 삼면 거울(두 칸): 앞모습과 양옆 모습이 한꺼번에 비친다
add('mirror3', [
  WIDE, '...........YYYYYYYYYY...........', '.........YYyyyyyyyyyyYY.........', '.YYYYYYYYYyzzzzzzzzzzyYYYYYYYYY.',
  ...Array.from({ length: 21 }, (_, y) => `.Y${glass(7, y > 2 && y < 6 ? 8 - y : -1)}Y${glass(12, y > 1 && y < 6 ? 12 - y : -1)}Y${glass(7, y > 12 && y < 16 ? 18 - y : -1)}Y.`),
  `.${'Y'.repeat(30)}.`, '..YY.....YY..........YY.....YY..', WIDE,
], { pal: GLASS });
export const MIRROR3 = { front: [10, 3, 12, 22], left: [2, 4, 7, 21], right: [23, 4, 7, 21] };

// ───── 탈의실 ─────

// 닫힘(고리와 주름), 활짝 열림, 얼굴만 내밀 만큼 열림
const CURTAIN = '.bpPppPppPppPpb.', TOP = [EMPTY, '.bbbbbbbbbbbbbb.', '.byyyyyyyyyyyyb.'], FEET = ['.b............b.', '.b............b.', EMPTY];
add('fitting', [...TOP, ...Array(17).fill(CURTAIN), ...FEET]);
add('fitting_open', [...TOP, '.bpPpiiiiiipPpb.', ...Array(16).fill('.bpPiiiiiiiiPpb.'), '.bIIIIIIIIIIIIb.', '.bIIIIIIIIIIIIb.', EMPTY], { pal: { i: '#f1dcbc', I: '#d9b98c' } });
add('fitting_peek', [...TOP, ...Array(4).fill(CURTAIN), ...Array(10).fill('.bpPpiiiiiipPpb.'), '.bpPppiiiippPpb.', '.bpPppPiiPppPpb.', CURTAIN, ...FEET], { pal: { i: '#6b3a40' } });

// ───── 옷걸이 ─────

// 가게에서는 빈 틀에 만들어 둔 옷이 걸린다(sprites.js의 rackSprite). 목록과 다른 가게에서는 이 그림이다.
const RACK_FULL = [
  ...RACK.slice(0, 2), '.G.l..l..l..l.G.', '.Grwru.uBwBn.nG.', '.GrrruuubBbnNnG.', '.GrrrwwwbBbnNnG.', '.GRRRuuuBBBNNNG.', '.G...uUubBb...G.', '.G...uuubBb...G.', '.G...UUUBBB...G.', RACK[10],
  RACK[11], '.G.yy.ppppr.r.G.', '.GyyyYpwpwrrrrG.', ...RACK.slice(14),
];
const GOLD = { pal: { G: '#e0a520' } };
add('rack', RACK_FULL);
add('rack_gold', RACK_FULL, GOLD);
add('rack_empty', RACK);
add('rack_gold_empty', RACK, GOLD);
// 강아지 옷걸이: 뼈다귀 간판 아래 작은 옷 세 벌
add('petrack', [
  EMPTY, '...ww......ww...', '...wwwwwwwwww...', '...ww......ww...', '......bbbb......', '.tttttttttttttt.', '.t.l...ll...l.t.', '.trwr.yyyy.uwut.', '.trrrryyyyuuuut.', '.trrrryooyuuuut.', '.trRRryYYyuUUut.', '.tr..ry..yu..ut.',
  '.t............t.', '.tttttttttttttt.', '.tbbbwbwbwbbbbt.', '.tbbbbwwwbbbbbt.', '.tttttttttttttt.', '.BB..........BB.', EMPTY,
]);

// ───── 일하는 책상과 소파 ─────

// 포장대: 리본 세 두루마리와 상자
add('wraptable', [
  EMPTY, '.bbbbbbbbbbbbbb.', '.brrrbyyybmmmbb.', '.brwrbywybmwmbb.', '.brrrbyyybmmmbb.', '.b.r...y...m..b.', '.b.r...y...m..b.', '.b.....r.r.m..b.', '.b...wwrrrww..b.', '.b...rrrrrrr..b.', '.b...wwwrwww..b.', '.b...wwwrwww..b.',
  '.tttttttttttttt.', '.TTTTTTTTTTTTTT.', '.bbbbbbbbbbbbbb.', '.bBBBBbbbBBBBbb.', '.bBypBbbbBpyBbb.', '.bBBBBbbbBBBBbb.', '.bbbbbbbbbbbbbb.', '..BB........BB..', EMPTY,
]);
// 수선대: 토마토 바늘꽂이, 단추가 든 병, 하트를 덧댄 천
add('mendtable', [
  EMPTY, '....l.l.........', '....l.l..kkkkk..', '...nnnnn.lwwwl..', '..rrnrnrrlwrwl..', '..rrrrrrrluwyl..', '..RrrrrrRlwywl..', '...RRRRR.lrwul..', '.tttttttttttttt.', '.TTTTTTTTTTTTTT.', '.tuuuuuuuuuuuut.', '.tuuuurruurruut.', '.tuuuurrrrrruut.', '.tuuuuurrrruuut.', '.tuuuuuurruuuut.',
  '.tt..........tt.', '.bb..........bb.', EMPTY,
]);
// 벨벳 소파(두 칸): 둘이 온 손님 가운데 한 명이 앉아 기다린다
add('velvet', [
  WIDE, '......vvvvvvvvvvvvvvvvvvvv......', '....vvvvvvvvvvvvvvvvvvvvvvvv....', '...vvvvyvvvvvyvvvvvyvvvvvyvvv...', '...vvvvvvvvvvvvvvvvvvvvvvvvvv...', '...vVVVVVVVVVVVVVVVVVVVVVVVVv...', '.vvvvvvvvvvvvvvvvvvvvvvvvvvvvvv.', '.vwvvVwwvvvvvvvvvvvvvvvvvvVvvwv.', '.vvvvVvvvvvvvvvvvvvvvvvvvvVvvvv.',
  '.vvvvVVVVVVVVVVVVVVVVVVVVVVvvvv.', '.VvvVVVVVVVVVVVVVVVVVVVVVVVVvvV.', '.VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV.', '...YY......................YY...', '...YY......................YY...', WIDE,
], { pal: { v: TINTS.purple[1], V: TINTS.purple[2] } });
// 런웨이 카펫(깔개, 두 칸): 무늬 없이 금빛 테두리만 두른다. 가장자리에 작은 불이 한 줄씩 있다
const PLAIN = `Y${'c'.repeat(30)}Y`, LAMPS = 'YcycccycccycccycccycccycccycccyY', SEAM = `Yc${'C'.repeat(28)}cY`;
add('runway', ['Y'.repeat(32), LAMPS, PLAIN, SEAM, ...Array(8).fill(PLAIN), SEAM, PLAIN, LAMPS, 'Y'.repeat(32)], { outline: false, pal: { c: '#fdeed6', C: '#f3d9b0' } });
// 선물 상자(손님이 안고 간다)
add('giftbox', ['..............', '....rr..rr....', '...r..rr..r...', '....rrrrrr....', '.wwwwwrrwwwww.', '.wwwwwrrwwwww.', '.rrrrrrrrrrrr.', '.wwwwwrrwwwww.', '.lwwwwrrwwwwl.', '..............']);

// ───── 말풍선 그림(2~14번 줄이 보인다) ─────

addIcon('i_pick', ['...oooooo...', '..oo....oo..', '........oo..', '......ooo...', '.....oo.....', '............', '.....oo.....', '............', 'rrr..yyy.uuu', 'rrr..yyy.uuu', 'RRR..YYY.UUU'], { outline: false, pal: { o: '#cf6410' } });
addIcon('i_wow', ['...oooo...', '.oozzzzoo.', 'ozzwzzzzzo', 'ozwzzzzzzo', 'ozzzzzzzzo', 'ozzzzzzwzo', '.oozzzzoo.', '...oooo...', '....oo....', '....oo....', '....OO....'], { pal: GLASS });
addIcon('i_size', ['...........N..', '..........NNN.', '.........NNNNN', '.oo..oo....N..', 'oooccooo...N..', 'oooooooo...N..', 'o.oooo.o...N..', '..oooo.....N..', '..oooo.....N..', '..OOOO.....N..']);
addIcon('i_wrap', ['.rrr......rrr.', 'rrRrrr..rrrRrr', 'rrRRrrrrrrRRrr', 'rrRrrrRRrrrRrr', '.rrr.rRRr.rrr.', '....rrrrrr....', '...rrr..rrr...', '..rrr....rrr..', '..rr......rr..']);
addIcon('i_dogwear', ['.........c..c.', '.........cccc.', 'c........cKcK.', 'c........ccccc', '.crrrrrrrrwwK.', '.rrrwrwrrrcc..', '.rrrrwrrrrr...', '.rrrrrrrrrr...', '.RRRRRRRRRR...', '.cc.cc..cc.cc.'], { pal: { c: '#e9c48e' } });
addIcon('i_mend', ['............ll', '...........ll.', '.rrr..rrr.ll..', 'rrrrrrrrrll...', 'rwrrrrrrllr...', 'rrrrrrrllrr...', '.rrrrrllrr....', '..rrrllrr.....', '...rwlrr......', '....www.......', '...ww.www.....']);
addIcon('i_hat', ['....yyyyyy....', '...yyyyyyyy...', '...yyyyyyyy...', '...rrrrrrrr...', '...rrrrrrrr...', 'yyyyyyyyyyyyyy', 'YYYYYYYYYYYYYY']);
addIcon('i_shoe', ['rr..........', 'rrr.........', 'rrrr........', 'rrrrrr......', 'rrrrrrrrr...', 'rr.rrrrrrrrr', 'RR..RRRRRRRR', 'RR..........']);

export const CLOTHES_ART = ART;
