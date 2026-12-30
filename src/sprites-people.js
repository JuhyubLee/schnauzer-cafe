// 손님 그림: 저마다 다른 열두 명. sprites.js가 cust<번호>_<자세>로 atlas에 넣는다.
// 번호(look)는 저장(손님 도감)에 남고, 이름은 data.js의 GUEST_NAMES에서 같은 번호를 쓴다. 그래서 순서와 번호의 뜻을 바꾸지 않는다.
// 16칸 폭이다. 머리 10줄(꼬마는 9줄), 윗몸 5줄(꼬마는 4줄), 그 아래에 다리(LEGS)를 붙인다.
// 앞모습의 눈은 모두 6번 줄의 5, 10번 칸에 있다. 표정(sprites.js의 FACES)이 그 자리에 덧그린다.
// 글자: h H 머리카락과 윤기, s 피부, p 볼, e 눈, v V 윗옷, j J 아래옷, K 신발, x X z Z q 그 사람만의 색
const EMPTY = '................';

// 다리. 앞뒤로 걷기 a b, 앉기 sit, 옆으로 걷기 side_a(벌림) side_b(모음), 옆을 보고 앉기 side_sit
const LEGS = {
  pants: {
    a: ['....jjjjjjjj....', '....jjj..jjj....', '....KKK..jjj....', '.........KKK....', EMPTY],
    b: ['....jjjjjjjj....', '....jjj..jjj....', '....jjj..KKK....', '....KKK.........', EMPTY],
    sit: ['...jjjjjjjjjj...', '...jjjj..jjjj...', '....KKK..KKK....', EMPTY],
    side_a: ['.....jjjjjj.....', '....jjjj.jjj....', '...jjj....jjj...', '...KKK....KKKK..', EMPTY],
    side_b: ['.....jjjjjj.....', '......jjjj......', '......jjjj......', '......KKKKK.....', EMPTY],
    side_sit: ['.....jjjjjjjj...', '.....jjjjjjjj...', '..........jjj...', '..........KKKK..', EMPTY],
  },
  skirt: { // 치마: 다리가 보인다
    a: ['...jjjjjjjjjj...', '...jJjjJjjJjj...', '....KKK..ss.....', '.........KKK....', EMPTY],
    b: ['...jjjjjjjjjj...', '...jjJjjJjjJj...', '.....ss..KKK....', '....KKK.........', EMPTY],
    sit: ['...jjjjjjjjjj...', '....ss....ss....', '....KK....KK....', EMPTY],
    side_a: ['....jjjjjjjj....', '....jJjjJjjJ....', '....ss...ss.....', '...KKK....KKK...', EMPTY],
    side_b: ['....jjjjjjjj....', '....jjJjjJjj....', '......sss.......', '......KKKK......', EMPTY],
    side_sit: ['....jjjjjjjjj...', '....jJjjJjjJj...', '..........ss....', '..........KKKK..', EMPTY],
  },
  kid: { // 꼬마: 다리가 짧다
    a: ['....jjjjjjjj....', '....KKK..ss.....', '.........KKK....', EMPTY],
    b: ['....jjjjjjjj....', '.....ss..KKK....', '....KKK.........', EMPTY],
    sit: ['....jjjjjjjj....', '....KKK..KKK....', EMPTY],
    side_a: ['.....jjjjjj.....', '....ss...ss.....', '...KKK....KKK...', EMPTY],
    side_b: ['.....jjjjjj.....', '......sss.......', '......KKKK......', EMPTY],
    side_sit: ['.....jjjjjjj....', '.....jjjjsss....', '..........KKK...', EMPTY],
  },
};

// 여럿이 같이 쓰는 몸: 옆모습 윗몸(팔은 V)과 짧은 머리의 옆모습
const SIDE_BODY = ['.....vvvvvv.....', '....vvvVVvvv....', '....vvvVVvvv....', '....vvvssvvv....', '.....VVVVVV.....'];
const SIDE_SHORT = [
  EMPTY,
  '.....hhhhhh.....',
  '....hhHHhhhh....',
  '...hhhhhhhhhh...',
  '...hhhhhhhsss...',
  '...hhhhhsssss...',
  '...hhhhsssess...',
  '...hhhsssspss...',
  '....hhsssssss...',
  '.....ssssss.....',
];

// head·side: 앞과 옆의 머리, body·back·sideBody: 앞·뒤·옆의 윗몸(back이 없으면 body), legs: 다리 종류(없으면 바지)
// hat: 모자나 머리띠를 썼는지(산 모자를 쓰면 벗는다), specs: 안경
const PEOPLE = [
  { // 0 줄무늬 티
    pal: { h: '#4a3328', H: '#6b4c3b', v: '#66ad5c', V: '#3f7a45', j: '#3d4a6b', x: '#fff7ea' },
    head: [
      EMPTY,
      '.....hhhhhh.....',
      '....hHHhhhhh....',
      '...hhHhhhhhhh...',
      '...hhhshssshh...',
      '...hssssssssh...',
      '...hsessssesh...',
      '...sspsssspss...',
      '....ssssssss....',
      '.....ssssss.....',
    ],
    side: SIDE_SHORT,
    body: ['....vvvvvvvv....', '...vvvvvvvvvv...', '...sxxxxxxxxs...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    sideBody: ['.....vvvvvv.....', '....vvvVVvvv....', '....xxxVVxxx....', '....vvvssvvv....', '.....VVVVVV.....'],
  },
  { // 1 긴 생머리와 카디건
    pal: { h: '#2b2530', H: '#4b4358', v: '#6aa0e0', V: '#3f6fb3', j: '#5f626e', x: '#fff7ea' },
    head: [
      EMPTY,
      '.....hhhhhh.....',
      '....hhHHHhhh....',
      '...hhhhhhhhhh...',
      '..hhhhsssshhhh..',
      '..hhsssssssshh..',
      '..hhsesssseshh..',
      '..hhspsssspshh..',
      '..hhhsssssshhh..',
      '..hh.ssssss.hh..',
    ],
    side: [
      EMPTY,
      '.....hhhhhh.....',
      '....hhHHhhhh....',
      '...hhhhhhhhhh...',
      '..hhhhhhhhsss...',
      '..hhhhhhsssss...',
      '..hhhhhsssess...',
      '..hhhhhssspss...',
      '..hhhhhssssss...',
      '..hhhhhssss.....',
    ],
    body: ['..hhvvvxxvvvhh..', '..hvvvvxxvvvvh..', '...vvvvxxvvvv...', '...svvvxxvvvs...', '....VVVVVVVV....'],
    back: ['..hhhhhhhhhhhh..', '..hhhhhhhhhhhh..', '...vhhhhhhhhv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    sideBody: ['..hhhhvvvvv.....', '..hhhvvVVvvv....', '..hhvvvVVvvv....', '....vvvssvvv....', '.....VVVVVV.....'],
  },
  { // 2 동그란 안경
    pal: { h: '#8a5a34', H: '#b07b48', v: '#b48be0', V: '#8560b8', j: '#6b4329', x: '#5a3a26', X: '#d99a3a', z: '#fff7ea' }, specs: true,
    head: [
      EMPTY,
      '......hhhhh.....',
      '....hhhhhHhh....',
      '...hhhhhhhHhh...',
      '...hhhhsssssh...',
      '...hXXXssXXXh...',
      '...hXeXXXXeXh...',
      '...sXXXssXXXs...',
      '....ssssssss....',
      '.....ssssss.....',
    ],
    side: [
      EMPTY,
      '......hhhhh.....',
      '....hhhhhHhh....',
      '...hhhhhhhhhh...',
      '...hhhhhhhsss...',
      '...hhhhhsXXXs...',
      '...hhhxxxXeXs...',
      '...hhhsssXXXs...',
      '....hhsssssss...',
      '.....ssssss.....',
    ],
    body: ['....vvzzzzvv....', '...vvvvzzvvvv...', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    back: ['....vvvvvvvv....', '...vvvvvvvvvv...', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
  },
  { // 3 양갈래 머리
    pal: { h: '#e3b04b', H: '#f5cf7a', v: '#fff7ea', V: '#cfd2d9', j: '#e07a78', J: '#c25d5c', x: '#e2432c' }, legs: 'skirt',
    head: [
      EMPTY,
      '.....hhhhhh.....',
      '....hhhHHhhh....',
      '...hhhhhhhhhh...',
      '...hhhhsshhhh...',
      '..xhsssssssshx..',
      '.hhhsesssseshhh.',
      '.hhsspsssspsshh.',
      '.hh.ssssssss.hh.',
      '..h..ssssss..h..',
    ],
    side: [
      EMPTY,
      '.....hhhhhh.....',
      '....hhHHhhhh....',
      '...hhhhhhhhhh...',
      '...hhhhhhhsss...',
      '..xhhhhhsssss...',
      '.hhxhhhsssess...',
      '.hhhhhsssspss...',
      '.hhh.hsssssss...',
      '..hh.ssssss.....',
    ],
    body: ['....vvvxxvvv....', '...vvvvvvvvvv...', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    back: ['....vvvvvvvv....', '...vvvvvvvvvv...', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
  },
  { // 4 비니와 후드티
    pal: { h: '#7a4a6e', H: '#9a668d', v: '#ffd34d', V: '#e0a520', j: '#5f626e', x: '#63b3a0', X: '#3f8a78', z: '#fff7ea' }, hat: true,
    head: [
      EMPTY,
      '.....xxxxxx.....',
      '....xxxxxxxx....',
      '...xxxxxxxxxx...',
      '...XXXXXXXXXX...',
      '...hhsssssshh...',
      '...hsessssesh...',
      '...sspsssspss...',
      '....ssssssss....',
      '...vvssssssvv...',
    ],
    side: [
      EMPTY,
      '.....xxxxxx.....',
      '....xxxxxxxx....',
      '...xxxxxxxxxx...',
      '...XXXXXXXXXX...',
      '...hhhhhsssss...',
      '...hhhhsssess...',
      '...hhhsssspss...',
      '....hhsssssss...',
      '...vvvsssss.....',
    ],
    body: ['...vvvzvvzvvv...', '...vvvzvvzvvv...', '...vvvvvvvvvv...', '...svVVVVVVvs...', '....VVVVVVVV....'],
    back: ['...vVVVVVVVVv...', '...vvVVVVVVvv...', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    sideBody: ['...vvvvvvvv.....', '....vvvVVvvv....', '....vvvVVvvv....', '....vvvssvvv....', '.....VVVVVV.....'],
  },
  { // 5 만두머리와 원피스
    pal: { h: '#c2552d', H: '#dd7a50', v: '#f7a8a0', V: '#e07a78', j: '#f7a8a0', J: '#e07a78', x: '#fff7ea' }, legs: 'skirt', hat: true,
    head: [
      EMPTY,
      '..hhh......hhh..',
      '..hHhhhhhhhHhh..',
      '...hhhhhhhhhh...',
      '...hhhsssshhh...',
      '...hssssssssh...',
      '...hsessssesh...',
      '...sspsssspss...',
      '....ssssssss....',
      '.....ssssss.....',
    ],
    side: [
      EMPTY,
      '....hhh.........',
      '....hHhhhhhh....',
      '...hhhhhhhhhh...',
      '...hhhhhhhsss...',
      '...hhhhhsssss...',
      '...hhhhsssess...',
      '...hhhsssspss...',
      '....hhsssssss...',
      '.....ssssss.....',
    ],
    body: ['....vvxxxxvv....', '...vvvvvvvvvv...', '...svvvvvvvvs...', '...svxvvxvvvs...', '....vvvvvvvv....'],
    back: ['....vvvvvvvv....', '...vvvvvvvvvv...', '...svvvvvvvvs...', '...svVVVVVVvs...', '....vvvvvvvv....'],
  },
  { // 6 파마머리 할머니
    pal: { h: '#b7b2be', H: '#dcd8e0', v: '#9a7fc4', V: '#7a5fa6', j: '#7d5a4a', J: '#644638', x: '#ffd34d', z: '#fff7ea' }, legs: 'skirt',
    head: [
      EMPTY,
      '....hhhhhhhh....',
      '..hhHhhHhhHhhh..',
      '..hhhhhhhhhhhh..',
      '..hHhhsssshhHh..',
      '..hhsssssssshh..',
      '..hhsesssseshh..',
      '...hspsssspsh...',
      '....ssssssss....',
      '.....ssssss.....',
    ],
    side: [
      EMPTY,
      '....hhhhhhh.....',
      '...hhHhhHhhhh...',
      '..hhhhhhhhhhh...',
      '..hHhhHhhhsss...',
      '..hhhhhhsssss...',
      '..hhHhhsssess...',
      '...hhhsssspss...',
      '....hhsssssss...',
      '.....ssssss.....',
    ],
    body: ['....vvzzzzvv....', '...vvvvzzvvvv...', '...vxvvzzvvxv...', '...svvxzzxvvs...', '....VVVVVVVV....'],
    back: ['....vvvvvvvv....', '...vvvvvvvvvv...', '...vxvvvxvvxv...', '...svvxvvvxvs...', '....VVVVVVVV....'],
  },
  { // 7 중절모 할아버지
    pal: { h: '#e9e4dc', H: '#ffffff', v: '#fff7ea', V: '#cfd2d9', j: '#5f626e', x: '#9a6842', X: '#6b4329', z: '#a8654a', Z: '#85492f' }, hat: true,
    head: [
      EMPTY,
      '.....xxxxxx.....',
      '....xxxxxxxx....',
      '....XXXXXXXX....',
      '..xxxxxxxxxxxx..',
      '...hssssssssh...',
      '...hsessssesh...',
      '...sspsssspss...',
      '....shhhhhhs....',
      '.....ssssss.....',
    ],
    side: [
      EMPTY,
      '.....xxxxxx.....',
      '....xxxxxxxx....',
      '....XXXXXXXX....',
      '..xxxxxxxxxxxx..',
      '...hhhhhsssss...',
      '...hhhhsssess...',
      '...hhhsssspss...',
      '....hhsssshhh...',
      '.....ssssss.....',
    ],
    body: ['....vzzvvzzv....', '...vvzzvvzzvv...', '...vvzzzzzzvv...', '...svzzzzzzvs...', '....ZZZZZZZZ....'],
    back: ['....vzzzzzzv....', '...vvzzzzzzvv...', '...vvzzzzzzvv...', '...svzzzzzzvs...', '....ZZZZZZZZ....'],
    sideBody: ['.....zzzzzz.....', '....zzzVVzzz....', '....zzzVVzzz....', '....zzzsszzz....', '.....ZZZZZZ.....'],
  },
  { // 8 유치원 꼬마
    pal: { h: '#6b4c3b', H: '#8a6650', v: '#8cc4ee', V: '#5b9bd8', j: '#3d4a6b', x: '#ffd34d', X: '#e0a520', z: '#fff7ea' }, legs: 'kid', hat: true,
    head: [
      EMPTY,
      '.....xxxxxx.....',
      '....xxxxxxxx....',
      '...xxxxxxxxxx...',
      '..XXXXXXXXXXXX..',
      '...hssssssssh...',
      '...hsessssesh...',
      '...sspsssspss...',
      '....ssssssss....',
    ],
    side: [
      EMPTY,
      '.....xxxxxx.....',
      '....xxxxxxxx....',
      '...xxxxxxxxxx...',
      '...XXXXXXXXXXX..',
      '...hhhhhsssss...',
      '...hhhhsssess...',
      '...hhhsssspss...',
      '....hhsssssss...',
    ],
    body: ['....vvzzzzvv....', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    back: ['....vvvvvvvv....', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    sideBody: ['.....vvvvvv.....', '....vvvVVvvv....', '....vvvssvvv....', '.....VVVVVV.....'],
  },
  { // 9 단발머리 교복
    pal: { h: '#3a2c3d', H: '#5c4860', v: '#fff7ea', V: '#cfd2d9', j: '#3d4a6b', J: '#2c3650', x: '#3d4a6b', q: '#e2432c' }, legs: 'skirt',
    head: [
      EMPTY,
      '.....hhhhhh.....',
      '....hhHHHhhh....',
      '...hhhhhhhhhh...',
      '..hhhhhhhhhhhh..',
      '..hhsssssssshh..',
      '..hhsesssseshh..',
      '..hhspsssspshh..',
      '..hhsssssssshh..',
      '...h.ssssss.h...',
    ],
    side: [
      EMPTY,
      '.....hhhhhh.....',
      '....hhHHhhhh....',
      '...hhhhhhhhhh...',
      '..hhhhhhhhhhh...',
      '..hhhhhhsssss...',
      '..hhhhhsssess...',
      '..hhhhhssspss...',
      '..hhhhhssssss...',
      '...hhhsssss.....',
    ],
    body: ['....xvqqqqvx....', '...vvxvqqvxvv...', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    back: ['....xxxxxxxx....', '...vvxxxxxxvv...', '...vvvvvvvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    sideBody: ['.....xxxxqq.....', '....vvvVVvvv....', '....vvvVVvvv....', '....vvvssvvv....', '.....VVVVVV.....'],
  },
  { // 10 운동하고 온 청년
    pal: { h: '#2b2530', H: '#4b4358', s: '#e0a878', p: '#cf7f5e', v: '#e2432c', V: '#a82a1c', j: '#3b2b2b', x: '#fff7ea' }, hat: true,
    head: [
      EMPTY,
      '.....hhhhhh.....',
      '....hhhhhhhh....',
      '...hhhhhhhhhh...',
      '...xxxxxxxxxx...',
      '...hssssssssh...',
      '...hsessssesh...',
      '...sspsssspss...',
      '....ssssssss....',
      '.....ssssss.....',
    ],
    side: [
      EMPTY,
      '.....hhhhhh.....',
      '....hhhhhhhh....',
      '...hhhhhhhhhh...',
      '..xxxxxxxxxxx...',
      '...hhhhhsssss...',
      '...hhhhsssess...',
      '...hhhsssspss...',
      '....hhsssssss...',
      '.....ssssss.....',
    ],
    body: ['....vvvxxvvv....', '...xvvvxxvvvx...', '...xvvvxxvvvx...', '...svvvxxvvvs...', '....VVVVVVVV....'],
    back: ['....vvvvvvvv....', '...xvvvvvvvvx...', '...xvvvvvvvvx...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    sideBody: ['.....vvvvvv.....', '....vvvxxvvv....', '....vvvxxvvv....', '....vvvssvvv....', '.....VVVVVV.....'],
  },
  { // 11 퇴근한 회사원
    pal: { h: '#3b2b2b', H: '#5f4a42', v: '#7a8296', V: '#565d70', j: '#565d70', x: '#fff7ea', z: '#3f6fb3' },
    head: [
      EMPTY,
      '.....hhhhhh.....',
      '....hHHhhhhh....',
      '...hhhhhhhhhh...',
      '...hsshhhhhhh...',
      '...hssssssssh...',
      '...hsessssesh...',
      '...sspsssspss...',
      '....ssssssss....',
      '.....ssssss.....',
    ],
    side: SIDE_SHORT,
    body: ['....vvxzzxvv....', '...vvvxzzxvvv...', '...vvvvzzvvvv...', '...svvvvvvvvs...', '....VVVVVVVV....'],
    back: ['....vvvvvvvv....', '...vvvvvvvvvv...', '...vvvvVVvvvv...', '...svvvVVvvvs...', '....VVVVVVVV....'],
    sideBody: ['.....vvvxzx.....', '....vvvVVvvv....', '....vvvVVvvv....', '....vvvssvvv....', '.....VVVVVV.....'],
  },
];
export const CUSTOMER_LOOKS = PEOPLE.length;
// 앞모습 a b sit, 뒷모습 back_(cheer는 두 팔을 번쩍 든 모습), 옆모습 side_(오른쪽을 본다)
export const PERSON_POSES = ['a', 'b', 'sit', 'back_a', 'back_b', 'back_sit', 'back_cheer', 'side_a', 'side_b', 'side_sit'];

// 뒷머리: 얼굴 줄(4~8)의 피부·눈·볼과 안경을 머리카락으로 덮고, 뒤통수에 윤기(H)를 준다. 모자 챙과 머리띠는 뒤에서도 보인다.
const SHINE = { 5: [6, 'HHHH'], 6: [5, 'HH'] };
const backHead = ({ head, specs, hat }) => head.map((r, y) => {
  if (y < 4 || y > 8) return r;
  if (hat && y === 4 && /[xX]{8}/.test(r)) return r;
  const row = r.replace(specs ? /[sepX]/g : /[sep]/g, 'h'), [at, shine] = SHINE[y] || [0, ''];
  return row.slice(0, at) + shine + row.slice(at + shine.length);
});
// 산 모자를 쓴 머리: 위의 세 줄이 모자(1)와 챙(2)이 된다. 쓰고 있던 모자는 벗어서 그 아래에 머리카락이 보인다.
const CAP = { front: ['.....111111.....', '....11111111....', '...2222222222...'], side: ['.....111111.....', '....11111111....', '...11111122222..'] };
const BARE = { front: '...hhsssssshh...', back: '...hhhhhhhhhh...', side: '...hhhhhhhsss...' };
const capped = (head, view, hat) => [head[0], ...CAP[view === 'side' ? 'side' : 'front'], hat ? BARE[view] : head[4], ...head.slice(5)];
// 산 윗옷을 입은 윗몸: 무늬와 덧옷(그 사람만의 색)을 산 옷의 색으로 덮는다. 긴 머리는 그대로 둔다.
const plain = body => body.map(r => r.replace(/[xzq]/g, 'v').replace(/[XZ]/g, 'V'));
export const bustOf = look => PEOPLE[look].head.length + PEOPLE[look].body.length; // 머리와 윗몸의 높이(px). 꼬마는 두 줄 낮다
export const skinOf = look => PEOPLE[look].pal.s || '#f8cfa6'; // 피부색(안 적은 사람은 sprites.js의 PAL.s)
export const darker = hex => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.78).toString(16).padStart(2, '0')).join('');

// look번 손님이 pose를 한 그림 { rows, pal }. worn은 산 옷(data.js의 worn): top [밝은 색, 어두운 색], bottom 바지 색, skirt 치마 색, cap [모자, 챙]
export function person(look, pose, worn = {}) {
  const p = PEOPLE[look], [view, move] = /^(back|side)_/.test(pose) ? pose.split('_') : ['front', pose];
  let head = view === 'side' ? p.side : view === 'back' ? backHead(p) : p.head;
  let body = view === 'side' ? p.sideBody || SIDE_BODY : view === 'back' ? p.back || p.body : p.body;
  const pal = { J: darker(p.pal.j), ...p.pal };
  if (worn.top) { body = plain(body); [pal.v, pal.V] = worn.top; }
  if (worn.bottom || worn.skirt) { pal.j = worn.bottom || worn.skirt; pal.J = darker(pal.j); }
  if (worn.cap) { head = capped(head, view, p.hat); [pal[1], pal[2]] = worn.cap; }
  const kind = p.legs === 'kid' ? 'kid' : worn.bottom ? 'pants' : worn.skirt ? 'skirt' : p.legs || 'pants';
  const top = [...head, ...body], legs = LEGS[kind][view === 'side' ? pose : move === 'cheer' ? 'sit' : move];
  // 만세: 소매와 손이 머리 양옆으로 올라간다
  const rows = move === 'cheer' ? top.map((r, y) => { const arm = y < 4 ? 'ss' : 'vv'; return y < 2 || y > 10 ? r : r[0] + arm + r.slice(3, 13) + arm + r[15]; }) : top;
  return { rows: [...rows, ...legs], pal };
}
