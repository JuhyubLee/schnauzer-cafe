// 게임 수치. 메뉴·가구·가격을 바꾸려면 이 파일만 고치면 된다.

// time: 조리 시간(초), n: 한 번에 나오는 그릇 수, price: 한 그릇 값, lv: 열리는 레벨
// shop: 이 메뉴를 파는 가게(SHOP_TYPES의 이름). 안 적으면 분식. 가게마다 수치의 크기는 같게 둔다(지갑이 따로라서).
// 이름은 실제 상표와 겹치지 않는 흔한 말로 쓴다.
// id는 저장 데이터에 들어가므로 이름을 바꿔도 id는 그대로 둔다. 가게끼리도 겹치지 않게 짓는다.
// hot: 매운 정도(1 매움, 2 아주 매움). 분식 손님이 먹다가 불을 뿜는다(care.js). pan: 떡볶이 철판에서 끓는 것
// steam: 식탁 위에서 김이 나는 것, noodle: 면(가닥이 늘어진다), drink: 마시는 것(다 마시면 빈 접시가 아니라 빈 잔이 남는다), foam: 목욕탕의 샴푸로 나는 거품의 색(sprites-bath.js의 FOAMS)
export const RECIPES = [
  { id: 'americano', name: '아이스 아메리카노', icon: 'f_americano', lv: 1, cost: 8, time: 15, n: 4, price: 5, xp: 3, drink: true },
  { id: 'riceball', name: '참치 주먹밥', icon: 'f_riceball', lv: 1, cost: 20, time: 40, n: 5, price: 9, xp: 5 },
  { id: 'tteok', name: '매운 떡볶이', icon: 'f_tteok', lv: 2, cost: 55, time: 120, n: 8, price: 15, xp: 12, hot: 1, pan: true, steam: true },
  { id: 'coolpis', name: '복숭아 주스', icon: 'f_coolpis', lv: 2, cost: 12, time: 30, n: 6, price: 5, xp: 4, drink: true },
  { id: 'buldak', name: '매콤 볶음면', icon: 'f_buldak', lv: 3, cost: 90, time: 300, n: 8, price: 24, xp: 22, hot: 2, steam: true, noodle: true },
  { id: 'egg', name: '폭신 계란찜', icon: 'f_egg', lv: 4, cost: 70, time: 480, n: 6, price: 28, xp: 26, steam: true },
  { id: 'rose', name: '로제 파스타', icon: 'f_rose', lv: 5, cost: 160, time: 900, n: 10, price: 36, xp: 45, steam: true, noodle: true },
  { id: 'cream', name: '크림 파스타', icon: 'f_cream', lv: 6, cost: 220, time: 1800, n: 12, price: 42, xp: 70, steam: true, noodle: true },
  { id: 'cheesetteok', name: '치즈 폭탄 떡볶이', icon: 'f_cheesetteok', lv: 7, cost: 300, time: 3600, n: 14, price: 50, xp: 110, hot: 1, pan: true, steam: true },
  { id: 'buldakpasta', name: '매콤 크림 파스타', icon: 'f_buldakpasta', lv: 8, cost: 420, time: 10800, n: 16, price: 64, xp: 200, hot: 2, steam: true, noodle: true },
  { id: 'latte', name: '카페라테', icon: 'f_latte', lv: 1, cost: 8, time: 15, n: 4, price: 5, xp: 3, shop: 'cafe', steam: true, drink: true },
  { id: 'cookie', name: '버터 쿠키', icon: 'f_cookie', lv: 1, cost: 20, time: 40, n: 5, price: 9, xp: 5, shop: 'cafe' },
  { id: 'croissant', name: '크루아상', icon: 'f_croissant', lv: 2, cost: 55, time: 120, n: 8, price: 15, xp: 12, shop: 'cafe' },
  { id: 'lemonade', name: '레몬에이드', icon: 'f_lemonade', lv: 2, cost: 12, time: 30, n: 6, price: 5, xp: 4, shop: 'cafe', drink: true },
  { id: 'muffin', name: '초코 머핀', icon: 'f_muffin', lv: 3, cost: 90, time: 300, n: 8, price: 24, xp: 22, shop: 'cafe' },
  { id: 'pudding', name: '커스터드 푸딩', icon: 'f_pudding', lv: 4, cost: 70, time: 480, n: 6, price: 28, xp: 26, shop: 'cafe' },
  { id: 'tart', name: '과일 타르트', icon: 'f_tart', lv: 5, cost: 160, time: 900, n: 10, price: 36, xp: 45, shop: 'cafe' },
  { id: 'cheesecake', name: '치즈 케이크', icon: 'f_cheesecake', lv: 6, cost: 220, time: 1800, n: 12, price: 42, xp: 70, shop: 'cafe' },
  { id: 'tiramisu', name: '티라미수', icon: 'f_tiramisu', lv: 7, cost: 300, time: 3600, n: 14, price: 50, xp: 110, shop: 'cafe' },
  { id: 'shortcake', name: '딸기 생크림 케이크', icon: 'f_shortcake', lv: 8, cost: 420, time: 10800, n: 16, price: 64, xp: 200, shop: 'cafe' },
  // wear: 산 손님이 입은 모습. shape: 옷의 모양(GARMENTS), tints: 나오는 색(TINTS의 이름. 첫째가 그림의 색), ink: 그림에서 그 색으로 물드는 글자 [밝은 쪽, 그늘](한복은 치마의 둘이 더 있다)
  { id: 'socks', name: '양말', icon: 'f_socks', lv: 1, cost: 8, time: 15, n: 4, price: 5, xp: 3, shop: 'clothes', wear: { shape: 'socks', ink: 'rR', tints: ['red', 'sky', 'yellow', 'green', 'pink'] } },
  { id: 'hanky', name: '손수건', icon: 'f_hanky', lv: 1, cost: 20, time: 40, n: 5, price: 9, xp: 5, shop: 'clothes', wear: { shape: 'hanky', ink: 'uU', tints: ['sky', 'red', 'yellow', 'green', 'pink'] } },
  { id: 'tshirt', name: '티셔츠', icon: 'f_tshirt', lv: 2, cost: 55, time: 120, n: 8, price: 15, xp: 12, shop: 'clothes', wear: { shape: 'tee', ink: 'oO', tints: ['orange', 'sky', 'yellow', 'pink', 'green', 'red'] } },
  { id: 'cap', name: '야구 모자', icon: 'f_cap', lv: 2, cost: 12, time: 30, n: 6, price: 5, xp: 4, shop: 'clothes', wear: { shape: 'cap', ink: 'rR', tints: ['red', 'navy', 'green', 'yellow', 'black'] } },
  { id: 'totebag', name: '에코백', icon: 'f_totebag', lv: 3, cost: 90, time: 300, n: 8, price: 24, xp: 22, shop: 'clothes', wear: { shape: 'tote', ink: 'cC', tints: ['cream', 'sky', 'pink', 'yellow', 'mint'] } },
  { id: 'vest', name: '니트 조끼', icon: 'f_vest', lv: 4, cost: 70, time: 480, n: 6, price: 28, xp: 26, shop: 'clothes', wear: { shape: 'vest', ink: 'nN', tints: ['green', 'red', 'navy', 'brown', 'purple', 'yellow'] } },
  { id: 'jeans', name: '청바지', icon: 'f_jeans', lv: 5, cost: 160, time: 900, n: 10, price: 36, xp: 45, shop: 'clothes', wear: { shape: 'jeans', ink: 'Uu', tints: ['sky', 'navy', 'black', 'cream', 'brown'] } },
  { id: 'dress', name: '원피스', icon: 'f_dress', lv: 6, cost: 220, time: 1800, n: 12, price: 42, xp: 70, shop: 'clothes', wear: { shape: 'dress', ink: 'pP', tints: ['pink', 'yellow', 'sky', 'mint', 'purple', 'red'] } },
  { id: 'coat', name: '코트', icon: 'f_coat', lv: 7, cost: 300, time: 3600, n: 14, price: 50, xp: 110, shop: 'clothes', wear: { shape: 'coat', ink: 'bB', tints: ['brown', 'navy', 'red', 'green', 'black', 'pink'] } },
  { id: 'hanbok', name: '한복', icon: 'f_hanbok', lv: 8, cost: 420, time: 10800, n: 16, price: 64, xp: 200, shop: 'clothes', wear: { shape: 'hanbok', ink: 'yYrR', tints: ['yellow', 'pink', 'green', 'sky'] } },
  // 편의점(4호점). keep: 놓이는 곳. 'cold'는 냉장고·냉동고에, 안 적은 것은 진열대에 놓인다.
  { id: 'water', name: '생수', icon: 'f_water', lv: 1, cost: 8, time: 15, n: 4, price: 5, xp: 3, shop: 'conv', keep: 'cold' },
  { id: 'samgak', name: '삼각김밥', icon: 'f_samgak', lv: 1, cost: 20, time: 40, n: 5, price: 9, xp: 5, shop: 'conv' },
  { id: 'cupnoodle', name: '컵라면', icon: 'f_cupnoodle', lv: 2, cost: 55, time: 120, n: 8, price: 15, xp: 12, shop: 'conv' },
  { id: 'bananamilk', name: '바나나 우유', icon: 'f_bananamilk', lv: 2, cost: 12, time: 30, n: 6, price: 5, xp: 4, shop: 'conv', keep: 'cold' },
  { id: 'icebar', name: '막대 아이스크림', icon: 'f_icebar', lv: 3, cost: 90, time: 300, n: 8, price: 24, xp: 22, shop: 'conv', keep: 'cold' },
  { id: 'chips', name: '감자칩', icon: 'f_chips', lv: 4, cost: 70, time: 480, n: 6, price: 28, xp: 26, shop: 'conv' },
  { id: 'sandwich', name: '샌드위치', icon: 'f_sandwich', lv: 5, cost: 160, time: 900, n: 10, price: 36, xp: 45, shop: 'conv', keep: 'cold' },
  { id: 'chocobar', name: '초콜릿', icon: 'f_chocobar', lv: 6, cost: 220, time: 1800, n: 12, price: 42, xp: 70, shop: 'conv' },
  { id: 'dosirak', name: '도시락', icon: 'f_dosirak', lv: 7, cost: 300, time: 3600, n: 14, price: 50, xp: 110, shop: 'conv', keep: 'cold' },
  { id: 'snackbox', name: '과자 선물 상자', icon: 'f_snackbox', lv: 8, cost: 420, time: 10800, n: 16, price: 64, xp: 200, shop: 'conv' },
  // PC방(5호점, 2.2.0). 자리로 가져다주는 값(PC_REQUEST_BONUS)이 더 붙는다(game.js의 priceOf).
  { id: 'ramen', name: '얼큰 라면', icon: 'f_ramen', lv: 1, cost: 8, time: 15, n: 4, price: 5, xp: 3, shop: 'pc' },
  { id: 'corndog', name: '케첩 핫도그', icon: 'f_corndog', lv: 1, cost: 20, time: 40, n: 5, price: 9, xp: 5, shop: 'pc' },
  { id: 'cheeseramen', name: '치즈 계란 라면', icon: 'f_cheeseramen', lv: 2, cost: 55, time: 120, n: 8, price: 15, xp: 12, shop: 'pc' },
  { id: 'fries', name: '감자튀김', icon: 'f_fries', lv: 2, cost: 12, time: 30, n: 6, price: 5, xp: 4, shop: 'pc' },
  { id: 'friedrice', name: '김치볶음밥', icon: 'f_friedrice', lv: 3, cost: 90, time: 300, n: 8, price: 24, xp: 22, shop: 'pc' },
  { id: 'skewer', name: '소시지 떡꼬치', icon: 'f_skewer', lv: 4, cost: 70, time: 480, n: 6, price: 28, xp: 26, shop: 'pc' },
  { id: 'jjajang', name: '계란 짜장 라면', icon: 'f_jjajang', lv: 5, cost: 160, time: 900, n: 10, price: 36, xp: 45, shop: 'pc' },
  { id: 'katsudon', name: '돈가스 덮밥', icon: 'f_katsudon', lv: 6, cost: 220, time: 1800, n: 12, price: 42, xp: 70, shop: 'pc' },
  { id: 'chicken', name: '양념 치킨', icon: 'f_chicken', lv: 7, cost: 300, time: 3600, n: 14, price: 50, xp: 110, shop: 'pc' },
  { id: 'pizza', name: '치즈 피자', icon: 'f_pizza', lv: 8, cost: 420, time: 10800, n: 16, price: 64, xp: 200, shop: 'pc' },
  // 목욕탕(6호점, 2.4.0). 하나로 한 마리를 씻긴다. 손님이 다른 가게의 절반쯤 와서 오래 머무르므로, 한 번에 절반만 나오고 값은 1.7배쯤이다(나만의 샴푸는 tierIn).
  { id: 'purebar', name: '순한 비누', icon: 'f_purebar', lv: 1, cost: 8, time: 15, n: 2, price: 10, xp: 3, shop: 'bath', foam: 'white' },
  { id: 'barley', name: '보리 샴푸', icon: 'f_barley', lv: 1, cost: 20, time: 40, n: 3, price: 14, xp: 5, shop: 'bath', foam: 'honey' },
  { id: 'berryshampoo', name: '딸기 샴푸', icon: 'f_berryshampoo', lv: 2, cost: 55, time: 120, n: 4, price: 26, xp: 12, shop: 'bath', foam: 'pink' },
  { id: 'lemonbar', name: '레몬 비누', icon: 'f_lemonbar', lv: 2, cost: 12, time: 30, n: 3, price: 9, xp: 4, shop: 'bath', foam: 'lemon' },
  { id: 'teashampoo', name: '녹차 샴푸', icon: 'f_teashampoo', lv: 3, cost: 90, time: 300, n: 4, price: 42, xp: 22, shop: 'bath', foam: 'mint' },
  { id: 'milkrinse', name: '우유 린스', icon: 'f_milkrinse', lv: 4, cost: 70, time: 480, n: 3, price: 48, xp: 26, shop: 'bath', foam: 'white' },
  { id: 'lavender', name: '라벤더 샴푸', icon: 'f_lavender', lv: 5, cost: 160, time: 900, n: 5, price: 62, xp: 45, shop: 'bath', foam: 'purple' },
  { id: 'mudpack', name: '진흙 팩', icon: 'f_mudpack', lv: 6, cost: 220, time: 1800, n: 6, price: 72, xp: 70, shop: 'bath', foam: 'choco' },
  { id: 'honeyshampoo', name: '꿀 샴푸', icon: 'f_honeyshampoo', lv: 7, cost: 300, time: 3600, n: 7, price: 86, xp: 110, shop: 'bath', foam: 'honey' },
  { id: 'starfoam', name: '별빛 거품', icon: 'f_starfoam', lv: 8, cost: 420, time: 10800, n: 8, price: 110, xp: 200, shop: 'bath', foam: 'star' },
];
export const RECIPE = Object.fromEntries(RECIPES.map(r => [r.id, r]));

// 나만의 메뉴: 이름과 그림은 자유, 수치는 세 등급 중에서 고른다. (기본 메뉴와 같은 수치라 균형이 안 깨진다)
// 등급 이름은 가게마다 다르다(SHOP_TYPES의 custom.tiers).
export const CUSTOM_TIERS = {
  quick: { lv: 1, cost: 15, time: 30, n: 5, price: 6, xp: 4 },
  meal: { lv: 3, cost: 90, time: 300, n: 8, price: 24, xp: 22 },
  special: { lv: 6, cost: 220, time: 1800, n: 12, price: 42, xp: 70 },
};
// 그 가게에서 쓰는 등급의 수치. 목욕탕은 기본 샴푸처럼 절반만 나오고 값이 1.7배다.
const BATH_TIERS = Object.fromEntries(Object.entries(CUSTOM_TIERS).map(([id, t]) => [id, { ...t, n: Math.ceil(t.n / 2), price: Math.round(t.price * 1.7) }]));
export const tierIn = (shopType, tier) => (SHOP_TYPES[shopType].bath ? BATH_TIERS : CUSTOM_TIERS)[tier];
export const MAX_CUSTOM = 6;
export const CUSTOM_NAME_MAX = 10;

// 옷의 색(옷가게): [이름, 밝은 색, 그늘]. 앞의 여덟은 나만의 옷(mix.js)에서도 고른다.
export const TINTS = {
  orange: ['주황', '#f58a1f', '#cf6410'], red: ['빨강', '#e2432c', '#a82a1c'], yellow: ['노랑', '#ffd34d', '#e0a520'], green: ['초록', '#66ad5c', '#3f7a45'],
  sky: ['하늘', '#8cc4ee', '#5b9bd8'], pink: ['분홍', '#f7a8a0', '#e07a78'], cream: ['하양', '#fff7ea', '#cfd2d9'], brown: ['갈색', '#9a6842', '#6b4329'],
  navy: ['남색', '#4f6296', '#37466f'], purple: ['보라', '#b48be0', '#8560b8'], mint: ['민트', '#9bdccb', '#63b3a0'], black: ['먹색', '#57506a', '#3a3448'],
};
// 한복 저고리의 색마다 어울리는 치마(바지)의 색
export const HANBOK_SKIRT = {
  yellow: 'red', pink: 'navy', green: 'pink', sky: 'purple', orange: 'navy', red: 'navy', cream: 'red', brown: 'cream', navy: 'pink', purple: 'yellow', mint: 'pink', black: 'red',
};
// 옷의 모양. room: 탈의실에 들어가 갈아입는다(안 적으면 그 자리에서 걸쳐 본다), dog: 강아지에게도 입힐 수 있다, gown: 치마라서 GOWN_LOOKS의 손님만 산다
export const GARMENTS = {
  tee: { room: true, dog: true }, vest: { dog: true }, dress: { room: true, dog: true, gown: true }, coat: { dog: true }, overall: { room: true, dog: true },
  hanbok: { room: true, dog: true }, jeans: { room: true }, cap: { dog: true }, hanky: { dog: true }, socks: {}, tote: {}, dye: { room: true }, // dye: 직접 그린 옷. 지금 입은 옷의 색만 바뀐다
};

// 계절 한정: 그 달(1~12)에만 살 수 있다. 사 둔 것은 언제든 쓸 수 있다. 달은 기기 시계를 따른다.
export const SEASONS = {
  spring: { name: '봄', months: [3, 4, 5] },
  summer: { name: '여름', months: [6, 7, 8] },
  autumn: { name: '가을', months: [9, 10, 11] },
  winter: { name: '겨울', months: [12, 1, 2] },
  xmas: { name: '크리스마스', months: [11, 12] },
  newyear: { name: '설날', months: [1, 2] },
};
// 계절 한정이 아니거나(season 없음) 지금이 그 계절이면 살 수 있다.
export const onSale = (thing, date = new Date()) => !thing.season || SEASONS[thing.season].months.includes(date.getMonth() + 1);
// 되팔기: 코인으로 산 가구와 옷은 산 값에 이 비율을 곱한 값에 판다. 도장으로 받은 것은 값이 없어서 팔 수 없다(0).
export const SELL_RATE = 0.5;
export const sellPrice = thing => (thing.stamps || !thing.price ? 0 : Math.floor(thing.price * SELL_RATE));

// 설정에서 고르는 배경 노래. 곡과 '계절에 맞춰'의 규칙은 music.js에 있다.
export const SONG_CHOICES = {
  auto: '계절에 맞춰', main: '오르골 왈츠', spring: '봄', summer: '여름', autumn: '가을', winter: '겨울', xmas: '크리스마스',
};

// 꾸미기 목록의 분류 [이름, 그림]. here는 지금 가게에서 일을 하는 것과 그 가게만의 물건, theme는 어울리는 것끼리 모은 목록이고, 나머지는 가구의 group이다.
// 만드는 기구와 계산대 같은 주방 가구(group이 kitchen)는 here에만 나온다. here의 그림은 지금 가게의 그림을 쓴다.
export const FURN_CATS = {
  here: ['이 가게', null], theme: ['테마', 'moonlamp'], seat: ['의자', 'stool'], deco: ['장식', 'plant'],
  light: ['조명', 'lamp'], mat: ['깔개', 'rug'], wall: ['벽', 'clock'], season: ['계절', 'blossom'],
};
// 어울리는 가구 모음(가구의 theme)
export const THEMES = { pets: '친구 놀이터', garden: '정원', sea: '바다', night: '별밤', retro: '레트로', hanok: '한옥', cozy: '포근한 집' };
// 테마 완성: 한 가게에 같은 테마의 가구를 THEME_NEED가지 놓으면 완성이다. 테마마다 처음 완성했을 때 한 번 도장을 THEME_STAMPS개 받는다.
export const THEME_NEED = 5;
export const THEME_STAMPS = 3;

// group: 위의 분류, block: 지나갈 수 없음, charm: 분위기 점수(손님이 더 자주 오고 팁을 준다)
// table: 옆에 의자(sits)를 붙이면 손님 자리가 되는 가구, light: 밤에 둘레를 밝히는 빛의 색
// season: 계절 한정(SEASONS의 이름), blink: 번갈아 보여 줄 두 번째 그림
// stamps: 코인으로는 못 사고 도장 가게에서 이만큼의 도장으로 받는 것(price가 없다)
// shop: 이 가구가 딸린 가게(안 적으면 분식). lv는 그 가게의 레벨이다. 열린 뒤에는 어느 가게에서든 사고 놓는다.
// stove는 어느 가게에서나 '요리하는 기구'다. 가게마다 이름과 그림이 다르다(SHOP_TYPES의 maker).
// goods: 편의점에서 손님이 직접 물건을 집는 가구. 'shelf'(진열대)나 'cold'(냉장고·냉동고). 물건이 찬 만큼 그림이 달라진다(이름 뒤에 _0, _1, _2).
// till: 계산대. fixed: 가게마다 하나씩 처음부터 놓여 있고, 옮기기만 할 수 있다(사거나 보관하거나 팔 수 없다).
// w: 가로로 차지하는 칸 수(안 적으면 1). under: 러그처럼 바닥에 깔려서 다른 가구가 그 위에 올라갈 수 있는 것.
// wall: 벽에 거는 것. 'hang'은 벽의 빈 자리와 작은 액자 자리에, 'window'는 창문 자리에 건다. 저장에는 y가 -1인 가구로 들어간다.
// use: 동물 친구가 다가가서 쓰는 가구. in 안에서 낮잠, top 위에 올라앉기, eat 밥 먹기, toy 장난감 놀이, swim 물놀이. who: 쓰는 친구(cat 고양이만, dog 개만)
// station: 목욕탕에서 손님 동물이 들어가는 곳. 'tub' 욕조, 'basin' 고양이 대야, 'spa' 온천탕, 'dryer' 드라이룸, 'brush' 빗질, 'ribbon' 리본, 'photo' 사진(bath.js). 한 번에 한 마리씩 쓴다.
// rest: 목욕탕에서 주인이 앉아 기다리는 자리 수(sits인 의자는 하나로 친다)
// note: 고르면 나오는 설명. theme: 어울리는 모음(THEMES).
// like: 1.9.0부터 더한 것에 꼭 적는다(벽에 거는 것은 빼고). 이 가구를 모르는 예전 앱이 내 가게를 구경할 때 대신 보여 줄 닮은 예전 가구다(visit.js).
export const FURN = {
  stool: { name: '주황 스툴', sprite: 'stool', group: 'seat', price: 25, lv: 1, block: true, sits: 'stool', note: '테이블 옆에 붙이면 손님 자리가 돼요' },
  table: { name: '원목 테이블', sprite: 'table', group: 'seat', price: 60, lv: 1, block: true, table: true },
  table_white: { name: '하얀 테이블', sprite: 'table_white', group: 'seat', price: 90, lv: 2, block: true, table: true, charm: 1 },
  table_orange: { name: '주황 테이블', sprite: 'table_orange', group: 'seat', price: 110, lv: 3, block: true, table: true, charm: 1 },
  table_check: { name: '체크 식탁보 테이블', sprite: 'table_check', group: 'seat', price: 160, lv: 5, block: true, table: true, charm: 2 },
  stove: { name: '화구', sprite: 'stove', group: 'kitchen', price: 250, lv: 1, block: true },
  plant: { name: '초록 화분', sprite: 'plant', group: 'deco', price: 40, lv: 1, block: true, charm: 2 },
  flower: { name: '주황 꽃 화분', sprite: 'flower', group: 'deco', price: 70, lv: 3, block: true, charm: 3 },
  shelf: { name: '책장', sprite: 'shelf', group: 'deco', price: 180, lv: 5, block: true, charm: 5 },
  aquarium: { theme: 'sea', name: '수족관', sprite: 'aquarium', blink: 'aquarium_b', group: 'deco', price: 1500, lv: 6, block: true, charm: 8 },
  fountain: { theme: 'garden', name: '분수', sprite: 'fountain', blink: 'fountain_b', group: 'deco', price: 4000, lv: 10, block: true, charm: 12 },
  statue: { name: '황금 슈나우저 동상', sprite: 'statue', blink: 'statue_b', group: 'deco', price: 8000, lv: 12, block: true, charm: 15 },
  musicbox: { name: '오르골', sprite: 'musicbox', blink: 'musicbox_b', group: 'deco', stamps: 15, lv: 1, block: true, charm: 8, role: 'song', note: '카페 손님이 노래를 청하면 틀어 줘요' },
  trophy: { name: '단골 트로피', sprite: 'trophy', group: 'deco', stamps: 25, lv: 1, block: true, charm: 10 },
  candle: { name: '양초', sprite: 'candle', group: 'light', price: 50, lv: 1, block: true, charm: 1, light: '#ffc46e' },
  lantern: { name: '랜턴', sprite: 'lantern', group: 'light', price: 90, lv: 2, block: true, charm: 2, light: '#ffd76e' },
  lamp_mush: { name: '버섯 무드등', sprite: 'lamp_mush', group: 'light', price: 150, lv: 3, block: true, charm: 3, light: '#ff9c8c' },
  lamp: { name: '스탠드 조명', sprite: 'lamp', group: 'light', price: 120, lv: 4, block: true, charm: 4, light: '#ffba6e' },
  lamp_mint: { name: '민트 스탠드 조명', sprite: 'lamp_mint', group: 'light', price: 200, lv: 6, block: true, charm: 4, light: '#9bdccb' },
  fireplace: { theme: 'cozy', name: '벽난로', sprite: 'fireplace', blink: 'fireplace_b', group: 'light', price: 2500, lv: 8, block: true, charm: 10, light: '#ff9a4c' },
  vending: { name: '자판기', sprite: 'vending', blink: 'vending_b', group: 'light', price: 5000, lv: 11, block: true, charm: 12, light: '#cfe8ff' },
  rug: { name: '주황 러그', sprite: 'rug', group: 'mat', price: 30, lv: 2, block: false, under: true, charm: 1 },
  dogbed: { name: '폭신 방석', sprite: 'dogbed', group: 'mat', price: 90, lv: 2, block: false, charm: 2, theme: 'pets', note: '친구가 올라가서 낮잠을 자요' },
  xmas_tree: { name: '크리스마스 트리', sprite: 'xmas_tree', blink: 'xmas_tree_b', group: 'season', season: 'xmas', price: 300, lv: 1, block: true, charm: 6, light: '#ffd76e' },
  gift: { name: '선물 상자', sprite: 'gift', group: 'season', season: 'xmas', price: 80, lv: 1, block: true, charm: 2 },
  snowman: { name: '눈사람', sprite: 'snowman', group: 'season', season: 'winter', price: 120, lv: 1, block: true, charm: 3 },
  blossom: { name: '벚꽃 화분', sprite: 'blossom', group: 'season', season: 'spring', price: 90, lv: 1, block: true, charm: 3 },
  fan: { name: '선풍기', sprite: 'fan', group: 'season', season: 'summer', price: 100, lv: 1, block: true, charm: 2 },
  pumpkin: { name: '호박 장식', sprite: 'pumpkin', group: 'season', season: 'autumn', price: 60, lv: 1, block: true, charm: 2 },
  // 분식(1호점, 2.3.0). role: 그 가게에서 맡는 일의 이름(SHOP_TYPES의 roles에 있는 가게에서만 일한다). 손님(GUESTS)과 부탁(REQUESTS)이 이 이름으로 가구를 찾는다.
  // sits: 테이블 옆에 붙이면 손님 자리가 되는 의자의 종류(스툴은 'stool'). 'bench'에는 둘이 온 손님이 나란히 앉고, 'arm'에는 책 읽는 손님이 앉는다.
  waterer: { name: '정수기', sprite: 'waterer', group: 'kitchen', price: 60, lv: 1, block: true, role: 'water', shop: 'bunsik', like: 'plant', note: '매워하는 손님에게 물을 가져다줘요' },
  radishbar: { name: '단무지 통', sprite: 'radishbar', group: 'kitchen', price: 90, lv: 2, block: true, charm: 1, role: 'radish', shop: 'bunsik', like: 'plant', note: '손님이 찾는 단무지를 여기서 덜어 줘요' },
  menuwall: { name: '벽 메뉴판', sprite: 'menuwall', group: 'wall', wall: 'hang', price: 80, lv: 2, charm: 2, shop: 'bunsik' },
  longstool: { name: '긴 의자', sprite: 'longstool', group: 'seat', price: 120, lv: 3, block: true, sits: 'bench', shop: 'bunsik', like: 'stool', note: '테이블 옆에 붙이면 친구 둘이 와서 나란히 앉아요' },
  eomuk: { name: '어묵 통', sprite: 'eomuk', group: 'kitchen', price: 300, lv: 4, block: true, charm: 3, role: 'eomuk', shop: 'bunsik', like: 'showcase', note: '서서 어묵을 먹는 손님이 와요. 먹은 꼬치만큼 돈을 내요' },
  walltv: { name: '벽걸이 TV', sprite: 'walltv', blink: 'walltv_b', group: 'wall', wall: 'hang', price: 350, lv: 5, charm: 3, role: 'tv', shop: 'bunsik', note: 'TV를 보며 두 그릇씩 먹는 손님이 와요' },
  togoshelf: { name: '포장 선반', sprite: 'togoshelf', group: 'kitchen', price: 450, lv: 6, block: true, charm: 4, role: 'togo', shop: 'bunsik', like: 'shelf', note: '두 그릇씩 포장해 가는 손님이 와요' },
  tteokpan: { name: '떡볶이 철판', sprite: 'tteokpan', blink: 'tteokpan_b', group: 'kitchen', price: 1200, lv: 7, block: true, w: 2, charm: 7, role: 'pan', shop: 'bunsik', like: 'showcase', note: '만들어 둔 떡볶이가 여기서 끓어요. 매운맛 손님이 더 와요' },
  table_marble: { name: '대리석 테이블', sprite: 'table_marble', group: 'seat', price: 120, lv: 2, block: true, table: true, charm: 2, shop: 'cafe' },
  menuboard: { name: '메뉴 칠판', sprite: 'menuboard', group: 'deco', price: 80, lv: 1, block: true, charm: 3, role: 'menu', shop: 'cafe', note: '나만의 메뉴를 만들면 칠판에 그려져요' },
  petboard: { name: '직원 소개판', sprite: 'petboard', group: 'deco', price: 90, lv: 2, block: true, charm: 2, role: 'board', shop: 'cafe', like: 'menuboard', note: '친구들의 얼굴이 차례로 나와요. 친구 보러 온 손님이 더 와요' },
  armchair: { name: '안락의자', sprite: 'armchair', group: 'seat', price: 110, lv: 2, block: true, sits: 'arm', charm: 2, shop: 'cafe', like: 'stool', note: '테이블 옆에 붙이면 책 읽는 손님이 와요' },
  showcase: { name: '케이크 진열장', sprite: 'showcase', group: 'deco', price: 400, lv: 3, block: true, charm: 6, role: 'cakes', shop: 'cafe', note: '케이크 구경하는 손님이 와요. 한 입 맛보면 제일 좋은 것을 시켜요' },
  outlet: { name: '콘센트 조명', sprite: 'outlet', group: 'light', price: 200, lv: 3, block: true, charm: 3, light: '#ffe9a0', role: 'outlet', shop: 'cafe', like: 'lamp', note: '작업하는 손님이 와요. 배터리가 떨어지면 충전기를 꽂아 줘요' },
  blankets: { name: '담요 바구니', sprite: 'blankets', group: 'deco', price: 160, lv: 4, block: true, charm: 2, role: 'blanket', shop: 'cafe', like: 'plant', note: '책을 읽다가 조는 손님에게 담요를 덮어 줘요' },
  neon: { name: '네온 간판', sprite: 'neon', blink: 'neon_b', group: 'light', price: 600, lv: 5, block: true, charm: 6, light: '#ff9ad2', shop: 'cafe' },
  lattebar: { name: '라테 아트 바', sprite: 'lattebar', group: 'deco', price: 600, lv: 6, block: true, charm: 4, role: 'artbar', shop: 'cafe', like: 'showcase', note: '커피에 나뭇잎부터 그려져요. 친구가 가져다줄 때도 그래요' },
  longcase: { name: '긴 진열장', sprite: 'longcase', group: 'deco', price: 1400, lv: 7, block: true, w: 2, charm: 7, role: 'cakes', shop: 'cafe', like: 'showcase', note: '만들어 둔 디저트가 여섯 자리에 보여요. 케이크 구경하는 손님이 와요' },
  piano: { name: '피아노', sprite: 'piano', group: 'deco', price: 3000, lv: 8, block: true, charm: 12, role: 'song', shop: 'cafe', note: '손님이 노래를 청하면 연주해요. 기다리던 손님들도 기분이 풀려요' },
  // 옷가게(3호점). rack: 손님이 그 옆에 서서 물건을 고르는 가구(옷가게에서는 이것이 손님 자리다)
  rack: { name: '옷걸이', sprite: 'rack', group: 'seat', price: 60, lv: 1, block: true, rack: true, shop: 'clothes', note: '손님 한 명이 옆에 서서 골라요. 만들어 둔 옷이 걸려요' },
  rack_gold: { name: '금빛 옷걸이', sprite: 'rack_gold', group: 'seat', price: 200, lv: 5, block: true, rack: true, charm: 2, shop: 'clothes', note: '손님 한 명이 옆에 서서 골라요. 만들어 둔 옷이 걸려요' },
  mirror: { name: '전신 거울', sprite: 'mirror', group: 'deco', price: 150, lv: 2, block: true, charm: 3, role: 'mirror', shop: 'clothes', note: '새 옷을 입은 손님이 비춰 보고 어울리는지 물어봐요' },
  // show: 파는 것 하나를 걸어 둘 수 있는 가구(걸어 둔 것은 저장의 item.show). fit: 손님이 들어가 옷을 입어 보는 가구
  mannequin: { name: '마네킹', sprite: 'mannequin', group: 'deco', price: 300, lv: 1, block: true, charm: 5, show: true, shop: 'clothes', note: '입혀 둔 옷이 더 잘 팔려요. 그 옷을 보고 오는 손님도 있어요' },
  fitting: { name: '탈의실', sprite: 'fitting', group: 'deco', price: 500, lv: 2, block: true, charm: 8, fit: true, shop: 'clothes', note: '티셔츠, 바지, 원피스, 한복 같은 옷은 여기서 갈아입어요' },
  petrack: { name: '강아지 옷걸이', sprite: 'petrack', group: 'deco', price: 110, lv: 2, block: true, charm: 2, role: 'petrack', shop: 'clothes', like: 'rack', note: '강아지와 온 손님이 와요. 똑같은 옷을 입혀 줘요' },
  wraptable: { name: '포장대', sprite: 'wraptable', group: 'deco', price: 260, lv: 3, block: true, charm: 3, role: 'wrap', shop: 'clothes', like: 'mirror', note: '선물 사러 온 손님이 와요. 리본을 묶어 줘요' },
  mendtable: { name: '수선대', sprite: 'mendtable', group: 'deco', price: 320, lv: 4, block: true, charm: 3, role: 'mend', shop: 'clothes', like: 'mirror', note: '구멍 난 옷을 고치러 와요. 만들어 둔 옷이 없어도 돼요' },
  velvet: { name: '벨벳 소파', sprite: 'velvet', group: 'deco', price: 420, lv: 5, block: true, w: 2, charm: 5, role: 'bench', shop: 'clothes', like: 'plant', note: '둘이 온 손님이 와요. 한 명은 여기 앉아서 기다려요' },
  mirror3: { name: '삼면 거울', sprite: 'mirror3', group: 'deco', price: 1400, lv: 7, block: true, w: 2, charm: 8, role: 'mirror', shop: 'clothes', like: 'mirror', note: '앞모습과 옆모습이 한꺼번에 비쳐요' },
  runway: { name: '런웨이 카펫', sprite: 'runway', group: 'mat', price: 900, lv: 8, block: false, under: true, w: 2, charm: 5, role: 'runway', shop: 'clothes', like: 'rug', note: '옷 입은 우리 친구가 가끔 패션쇼를 해요. 이어 깔면 길어져요' },
  // 편의점(4호점)
  gshelf: { name: '진열대', sprite: 'gshelf', group: 'seat', price: 60, lv: 1, block: true, goods: 'shelf', shop: 'conv', note: '창고의 물건을 채워 두면 손님이 집어 가요' },
  fridge: { name: '음료 냉장고', sprite: 'fridge', group: 'seat', price: 80, lv: 1, block: true, goods: 'cold', shop: 'conv', note: '냉장 상품을 채워요' },
  freezer: { name: '아이스크림 냉동고', sprite: 'freezer', group: 'seat', price: 250, lv: 4, block: true, goods: 'cold', charm: 2, shop: 'conv', note: '냉장 상품을 채워요' },
  gshelf_wood: { name: '원목 진열대', sprite: 'gshelf_wood', group: 'seat', price: 200, lv: 5, block: true, goods: 'shelf', charm: 2, shop: 'conv', note: '창고의 물건을 채워 두면 손님이 집어 가요' },
  counter: { name: '계산대', sprite: 'counter', group: 'kitchen', lv: 1, block: true, till: true, fixed: true, shop: 'conv' },
  standsign: { name: '입간판', sprite: 'standsign', group: 'deco', price: 80, lv: 1, block: true, charm: 3, shop: 'conv' },
  parasol: { name: '파라솔 테이블', sprite: 'parasol', group: 'deco', price: 400, lv: 3, block: true, charm: 6, shop: 'conv' },
  sign24: { name: '24시 간판', sprite: 'sign24', blink: 'sign24_b', group: 'light', price: 600, lv: 5, block: true, charm: 6, light: '#9fe0ff', shop: 'conv' },
  tubeman: { name: '춤추는 풍선 인형', sprite: 'tubeman', blink: 'tubeman_b', group: 'deco', price: 3000, lv: 8, block: true, charm: 12, shop: 'conv' },
  pcdesk: { name: '관리 데스크', sprite: 'pcdesk', group: 'kitchen', price: 120, lv: 1, block: true, pcDesk: true, shop: 'pc', note: '헤드셋을 빌려주는 곳이에요' },
  pcseat: { name: '일반 PC석', sprite: 'pcseat', group: 'seat', price: 100, lv: 1, block: true, pcSeat: 'any', shop: 'pc', note: '누구나 앉는 기본 자리예요' },
  pcseat_comfort: { name: '편안한 PC석', sprite: 'pcseat_comfort', group: 'seat', price: 180, lv: 2, block: true, pcSeat: 'comfort', charm: 2, shop: 'pc', note: '영상 보는 손님이 좋아해요' },
  pcseat_power: { name: '고성능 PC석', sprite: 'pcseat_power', group: 'seat', price: 300, lv: 4, block: true, pcSeat: 'power', charm: 3, shop: 'pc', note: '게임하는 손님이 좋아해요' },
  pcseat_quiet: { name: '조용한 작업석', sprite: 'pcseat_quiet', group: 'seat', price: 260, lv: 5, block: true, pcSeat: 'quiet', charm: 3, shop: 'pc', note: '작업하는 손님이 좋아해요' },
  pcseat_pair: { name: '커플 PC석', sprite: 'pcseat_pair', group: 'seat', price: 500, lv: 6, block: true, pcSeat: 'pair', charm: 5, shop: 'pc', note: '둘이 온 손님이 앉는 자리예요. 이 자리가 있어야 와요' },
  pcshelf: { name: '간식 선반', sprite: 'pcshelf', group: 'deco', price: 100, lv: 1, block: true, pcService: 'snack', shop: 'pc', note: '손님이 찾는 간식을 여기에 채워 둬요' },
  pcfridge: { name: '음료 냉장고', sprite: 'pcfridge', group: 'deco', price: 180, lv: 3, block: true, pcService: 'drink', charm: 2, shop: 'pc', note: '손님이 찾는 음료를 여기에 채워 둬요' },
  pcsofa: { name: '폭신 소파', sprite: 'pcsofa', group: 'seat', price: 220, lv: 2, block: true, charm: 3, rest: 1, shop: 'pc' },
  pcpartition: { name: '방음 파티션', sprite: 'pcpartition', group: 'deco', price: 260, lv: 5, block: true, charm: 3, shop: 'pc' },

  // ── 1.9.0에서 더한 것 ──
  pccharger: { name: '충전대', sprite: 'pccharger', group: 'light', price: 900, lv: 7, block: true, charm: 5, light: '#a8e6a0', shop: 'pc', like: 'pcshelf' },
  pcneon: { name: '게임패드 네온', sprite: 'pcneon', blink: 'pcneon_b', group: 'light', price: 2000, lv: 8, block: true, charm: 7, light: '#8ce0ff', shop: 'pc', like: 'neon' },
  pcposter: { name: '로켓 포스터', sprite: 'pcposter', group: 'wall', wall: 'hang', price: 500, lv: 8, charm: 3, shop: 'pc' },
  pcseat_premium: { name: '프리미엄 PC석', sprite: 'pcseat_premium', group: 'seat', price: 1500, lv: 9, block: true, pcSeat: 'premium', charm: 6, shop: 'pc', like: 'pcseat_power', note: '게임, 영상, 작업 손님이 모두 좋아해요' },
  pcserver: { name: '서버 선반', sprite: 'pcserver', blink: 'pcserver_b', group: 'light', price: 4500, lv: 10, block: true, charm: 9, light: '#8ce0ff', shop: 'pc', like: 'vending' },
  pcscreen: { name: '대형 화면', sprite: 'pcscreen', blink: 'pcscreen_b', group: 'light', price: 8000, lv: 11, block: true, w: 2, charm: 13, light: '#9fd0ff', shop: 'pc', like: 'neon' },
  statue_pc: { name: '황금 헤드셋 동상', sprite: 'statue_pc', blink: 'statue_pc_b', group: 'deco', price: 15000, lv: 12, block: true, charm: 15, shop: 'pc', like: 'statue' },
  roaster: { name: '커피 로스터', sprite: 'roaster', blink: 'roaster_b', group: 'deco', price: 2000, lv: 9, block: true, charm: 8, role: 'aroma', shop: 'cafe', like: 'showcase', note: '구수한 향이 나서 손님이 더 오래 기다려 줘요' },
  cakestand: { name: '3단 케이크 탑', sprite: 'cakestand', group: 'deco', price: 2800, lv: 10, block: true, charm: 9, role: 'bday', shop: 'cafe', like: 'showcase', note: '생일 손님이 가끔 와요. 촛불을 끄면 모두가 박수를 쳐요' },
  lamp_crystal: { name: '크리스털 조명', sprite: 'lamp_crystal', group: 'light', price: 4500, lv: 11, block: true, charm: 11, light: '#fff0c0', shop: 'cafe', like: 'lamp' },
  statue_cup: { name: '황금 커피잔', sprite: 'statue_cup', blink: 'statue_cup_b', group: 'deco', price: 8000, lv: 12, block: true, charm: 15, shop: 'cafe', like: 'statue' },
  hatstand: { name: '모자 나무', sprite: 'hatstand', group: 'deco', price: 1800, lv: 9, block: true, charm: 8, role: 'hats', shop: 'clothes', like: 'mirror', note: '새 옷을 입은 손님이 모자도 써 보고 싶어 해요' },
  shoecase: { name: '구두 진열장', sprite: 'shoecase', group: 'deco', price: 2600, lv: 10, block: true, charm: 9, role: 'shoes', shop: 'clothes', like: 'shelf', note: '새 옷을 입은 손님이 구두도 신어 보고 싶어 해요' },
  spotlight: { name: '런웨이 조명', sprite: 'spotlight', blink: 'spotlight_b', group: 'light', price: 4200, lv: 11, block: true, charm: 11, light: '#ffe6b0', role: 'flash', shop: 'clothes', like: 'lamp', note: '우리 친구가 런웨이 끝에서 돌 때 찰칵 번쩍여요' },
  statue_dress: { name: '황금 원피스', sprite: 'statue_dress', blink: 'statue_dress_b', group: 'deco', price: 8000, lv: 12, block: true, charm: 15, shop: 'clothes', like: 'statue' },
  softserve: { name: '아이스크림 기계', sprite: 'softserve', group: 'deco', price: 1800, lv: 9, block: true, charm: 8, shop: 'conv', like: 'vending' },
  hotbar: { name: '따끈한 어묵 솥', sprite: 'hotbar', blink: 'hotbar_b', group: 'deco', price: 2600, lv: 10, block: true, charm: 9, shop: 'conv', like: 'showcase' },
  locker: { name: '택배 보관함', sprite: 'locker', group: 'deco', price: 4200, lv: 11, block: true, charm: 11, shop: 'conv', like: 'shelf' },
  statue_samgak: { name: '황금 삼각김밥', sprite: 'statue_samgak', blink: 'statue_samgak_b', group: 'deco', price: 8000, lv: 12, block: true, charm: 15, shop: 'conv', like: 'statue' },

  // 목욕탕(6호점, 2.4.0)
  bathtub: { name: '욕조', sprite: 'bathtub', group: 'kitchen', price: 100, lv: 1, block: true, station: 'tub', shop: 'bath', like: 'aquarium', note: '손님 동물을 한 마리씩 씻겨요' },
  dryroom: { name: '드라이룸', sprite: 'dryroom', group: 'kitchen', price: 150, lv: 1, block: true, station: 'dryer', shop: 'bath', like: 'vending', note: '젖은 털을 말려요. 욕조 두 개에 하나가 알맞아요' },
  towelrack: { name: '수건장', sprite: 'towelrack', group: 'kitchen', price: 90, lv: 2, block: true, charm: 1, role: 'towel', shop: 'bath', like: 'shelf', note: '젖은 손님에게 수건을 씌워 줘요' },
  bathsign: { name: '목욕탕 간판', sprite: 'bathsign', group: 'wall', wall: 'hang', price: 80, lv: 2, charm: 2, shop: 'bath' },
  duckbasket: { name: '오리 바구니', sprite: 'duckbasket', group: 'kitchen', price: 120, lv: 3, block: true, charm: 2, role: 'duck', shop: 'bath', like: 'plant', note: '물이 무서운 손님이 와요. 고무 오리를 띄워 주면 안심해요' },
  shampooshelf: { name: '샴푸 진열장', sprite: 'shampooshelf', group: 'deco', price: 200, lv: 3, block: true, charm: 4, role: 'shampoo', shop: 'bath', like: 'shelf', note: '만들어 둔 샴푸를 놓아둬요' },
  brushtable: { name: '빗질 테이블', sprite: 'brushtable', group: 'kitchen', price: 300, lv: 4, block: true, charm: 2, station: 'brush', shop: 'bath', like: 'shelf', note: '털이 엉킨 손님이 와요. 누르면 빗겨 줘요' },
  ribbondesk: { name: '리본대', sprite: 'ribbondesk', group: 'kitchen', price: 350, lv: 5, block: true, charm: 3, station: 'ribbon', shop: 'bath', like: 'shelf', note: '약속 있는 손님이 와요. 누르면 리본을 달아 줘요' },
  catbasin: { name: '고양이 대야', sprite: 'catbasin', group: 'kitchen', price: 400, lv: 6, block: true, charm: 2, station: 'basin', shop: 'bath', like: 'plant', note: '목욕이 싫은 고양이가 와요. 도망치면 눌러서 잡아요' },
  milkfridge: { name: '바나나 우유 냉장고', sprite: 'milkfridge', group: 'deco', price: 450, lv: 6, block: true, charm: 4, role: 'milk', shop: 'bath', like: 'vending', note: '나가는 손님이 가끔 하나씩 사 가요' },
  hotspring: { name: '온천탕', sprite: 'hotspring', group: 'kitchen', price: 1200, lv: 7, block: true, w: 2, charm: 6, station: 'spa', shop: 'bath', like: 'fountain', note: '온천 손님이 와요. 오래 머물고 많이 내요' },
  photozone: { name: '포토존', sprite: 'photozone', group: 'kitchen', price: 900, lv: 8, block: true, w: 2, charm: 6, station: 'photo', shop: 'bath', like: 'shelf', note: '뽀송해진 모습을 찍고 가는 손님이 와요' },
  bubbler: { name: '비눗방울 기계', sprite: 'bubbler', blink: 'bubbler_b', group: 'deco', price: 1500, lv: 9, block: true, charm: 8, role: 'bubble', shop: 'bath', like: 'musicbox', note: '비눗방울이 퐁퐁 올라와요' },
  whale: { name: '고래 분수', sprite: 'whale', blink: 'whale_b', group: 'deco', price: 2800, lv: 10, block: true, charm: 9, shop: 'bath', like: 'fountain' },
  stonelamp: { name: '달빛 석등', sprite: 'stonelamp', group: 'light', price: 4500, lv: 11, block: true, charm: 11, light: '#ffe9a0', shop: 'bath', like: 'lamp' },
  statue_duck: { name: '황금 오리', sprite: 'statue_duck', blink: 'statue_duck_b', group: 'deco', price: 8000, lv: 12, block: true, charm: 15, shop: 'bath', like: 'statue' },

  cactus: { name: '꼬마 선인장', sprite: 'cactus', group: 'deco', price: 60, lv: 1, block: true, charm: 2, like: 'plant' },
  sunflower: { name: '해바라기 화분', sprite: 'sunflower', group: 'deco', price: 110, lv: 3, block: true, charm: 3, theme: 'garden', like: 'flower' },
  bench: { name: '나무 벤치', sprite: 'bench', group: 'deco', price: 260, lv: 4, block: true, w: 2, charm: 5, theme: 'garden', rest: 2, like: 'plant' },
  birdcage: { name: '파랑새 새장', sprite: 'birdcage', blink: 'birdcage_b', group: 'deco', price: 520, lv: 6, block: true, charm: 5, theme: 'garden', like: 'flower' },
  pond: { name: '잉어 연못', sprite: 'pond', blink: 'pond_b', group: 'deco', price: 3200, lv: 10, block: true, w: 2, charm: 12, theme: 'garden', like: 'fountain' },
  palm: { name: '야자수', sprite: 'palm', group: 'deco', price: 240, lv: 4, block: true, charm: 4, theme: 'sea', like: 'plant' },
  surfboard: { name: '서핑보드', sprite: 'surfboard', group: 'deco', price: 320, lv: 5, block: true, charm: 4, theme: 'sea', like: 'plant' },
  globe: { name: '지구본', sprite: 'globe', group: 'deco', price: 220, lv: 4, block: true, charm: 4, theme: 'night', like: 'shelf' },
  telescope: { name: '망원경', sprite: 'telescope', group: 'deco', price: 700, lv: 7, block: true, charm: 6, theme: 'night', like: 'shelf' },
  moonlamp: { name: '달 조명', sprite: 'moonlamp', group: 'light', price: 380, lv: 5, block: true, charm: 5, light: '#ffe9a0', theme: 'night', like: 'lamp_mush' },
  turntable: { name: '턴테이블', sprite: 'turntable', blink: 'turntable_b', group: 'deco', price: 350, lv: 5, block: true, charm: 5, role: 'song', theme: 'retro', like: 'shelf', note: '카페 손님이 노래를 청하면 틀어 줘요' },
  tv_retro: { name: '브라운관 TV', sprite: 'tv_retro', blink: 'tv_retro_b', group: 'deco', price: 480, lv: 6, block: true, charm: 5, theme: 'retro', like: 'shelf' },
  arcade: { name: '오락기', sprite: 'arcade', blink: 'arcade_b', group: 'light', price: 1800, lv: 8, block: true, charm: 9, light: '#c9b2ff', theme: 'retro', like: 'vending' },
  jukebox: { name: '주크박스', sprite: 'jukebox', blink: 'jukebox_b', group: 'light', price: 2600, lv: 9, block: true, charm: 10, light: '#ffc46e', role: 'song', theme: 'retro', like: 'vending', note: '카페 손님이 노래를 청하면 틀어 줘요' },
  table_soban: { name: '나무 소반', sprite: 'table_soban', group: 'seat', price: 140, lv: 4, block: true, table: true, charm: 2, theme: 'hanok', like: 'table' },
  cheongsa: { name: '청사초롱', sprite: 'cheongsa', group: 'light', price: 260, lv: 5, block: true, charm: 4, light: '#ff9c8c', theme: 'hanok', like: 'lamp' },
  moonjar: { name: '달항아리', sprite: 'moonjar', group: 'deco', price: 600, lv: 6, block: true, charm: 6, theme: 'hanok', like: 'flower' },
  screen_fold: { name: '네 폭 병풍', sprite: 'screen_fold', group: 'deco', price: 900, lv: 7, block: true, w: 2, charm: 8, theme: 'hanok', like: 'shelf' },
  table_long: { name: '긴 식탁', sprite: 'table_long', group: 'seat', price: 180, lv: 4, block: true, w: 2, table: true, charm: 2, theme: 'cozy', like: 'table', note: '두 칸짜리 식탁이라 스툴을 더 많이 붙일 수 있어요' },
  sofa: { name: '초록 소파', sprite: 'sofa', group: 'deco', price: 420, lv: 6, block: true, w: 2, charm: 7, theme: 'cozy', rest: 2, role: 'bench', like: 'plant', note: '옷가게에 놓으면 둘이 온 손님이 와요. 한 명은 여기서 기다려요' },

  doghouse: { name: '빨간 지붕 개집', sprite: 'doghouse', group: 'deco', price: 350, lv: 3, block: true, charm: 4, theme: 'pets', use: 'in', who: 'dog', like: 'plant', note: '강아지가 들어가서 낮잠을 자요' },
  cattower: { name: '캣타워', sprite: 'cattower', group: 'deco', price: 480, lv: 4, block: true, charm: 5, theme: 'pets', use: 'top', who: 'cat', like: 'shelf', note: '고양이가 꼭대기에 올라앉아요' },
  petbowl: { name: '친구 밥그릇', sprite: 'petbowl', group: 'deco', price: 80, lv: 1, block: false, charm: 1, theme: 'pets', use: 'eat', like: 'rug', note: '하루 첫 밥을 먹으면 친밀도가 올라요' },
  toybox: { name: '장난감 상자', sprite: 'toybox', group: 'deco', price: 220, lv: 2, block: true, charm: 3, theme: 'pets', use: 'toy', like: 'plant', note: '친구가 혼자서도 놀아요. 가게에서 누르면 같이 놀 수 있어요' },
  petpool: { name: '친구 물놀이장', sprite: 'petpool', group: 'deco', price: 1200, lv: 7, block: true, w: 2, charm: 8, theme: 'pets', use: 'swim', like: 'fountain', note: '친구가 들어가서 첨벙거려요' },

  rug_flower: { name: '꽃밭 러그', sprite: 'rug_flower', group: 'mat', price: 45, lv: 3, block: false, under: true, charm: 1, theme: 'garden', like: 'rug' },
  rug_wave: { name: '파도 러그', sprite: 'rug_wave', group: 'mat', price: 45, lv: 4, block: false, under: true, charm: 1, theme: 'sea', like: 'rug' },
  rug_star: { name: '별밤 러그', sprite: 'rug_star', group: 'mat', price: 60, lv: 4, block: false, under: true, charm: 1, theme: 'night', like: 'rug' },
  rug_check: { name: '체크 러그', sprite: 'rug_check', group: 'mat', price: 45, lv: 2, block: false, under: true, charm: 1, theme: 'cozy', like: 'rug' },
  rug_mat: { name: '돗자리', sprite: 'rug_mat', group: 'mat', price: 40, lv: 3, block: false, under: true, charm: 1, theme: 'hanok', like: 'rug' },

  clock: { name: '벽시계', sprite: 'clock', group: 'wall', wall: 'hang', price: 90, lv: 2, charm: 2, theme: 'cozy', note: '지금 시각을 가리켜요' },
  poster_food: { name: '떡볶이 포스터', sprite: 'poster_food', group: 'wall', wall: 'hang', price: 70, lv: 2, charm: 1, theme: 'retro' },
  garland: { name: '알록달록 가랜드', sprite: 'garland', group: 'wall', wall: 'hang', price: 120, lv: 3, charm: 2, theme: 'cozy' },
  wallshelf: { name: '벽 선반', sprite: 'wallshelf', group: 'wall', wall: 'hang', price: 150, lv: 4, charm: 2, theme: 'garden' },
  painting_sea: { name: '바다 그림', sprite: 'painting_sea', group: 'wall', wall: 'hang', price: 200, lv: 5, charm: 3, theme: 'sea' },
  stringlight: { name: '꼬마전구 줄', sprite: 'stringlight', blink: 'stringlight_b', group: 'wall', wall: 'hang', price: 220, lv: 5, charm: 3, light: '#ffd76e', theme: 'night' },
  wheel: { name: '배 키', sprite: 'wheel', group: 'wall', wall: 'hang', price: 260, lv: 6, charm: 3, theme: 'sea' },
  neonheart: { name: '하트 네온', sprite: 'neonheart', blink: 'neonheart_b', group: 'wall', wall: 'hang', price: 450, lv: 7, charm: 4, light: '#ff9ad2', theme: 'retro' },
  window_blue: { name: '파란 커튼 창문', sprite: 'window_blue', group: 'wall', wall: 'window', price: 200, lv: 3, charm: 2, theme: 'sea' },
  window_pink: { name: '분홍 커튼 창문', sprite: 'window_pink', group: 'wall', wall: 'window', price: 200, lv: 3, charm: 2, theme: 'cozy' },
  window_white: { name: '하얀 격자 창문', sprite: 'window_white', group: 'wall', wall: 'window', price: 260, lv: 4, charm: 2, theme: 'night' },
  window_hanok: { name: '한옥 창살 창문', sprite: 'window_hanok', group: 'wall', wall: 'window', price: 350, lv: 6, charm: 3, theme: 'hanok' },

  strawberry: { name: '딸기 화단', sprite: 'strawberry', group: 'season', season: 'spring', price: 130, lv: 1, block: true, charm: 3, like: 'blossom' },
  watermelon: { name: '시원한 수박', sprite: 'watermelon', group: 'season', season: 'summer', price: 90, lv: 1, block: true, charm: 2, like: 'fan' },
  tube: { name: '물놀이 튜브', sprite: 'tube', group: 'season', season: 'summer', price: 120, lv: 1, block: true, charm: 3, like: 'fan' },
  maple: { name: '단풍 화분', sprite: 'maple', group: 'season', season: 'autumn', price: 90, lv: 1, block: true, charm: 3, like: 'plant' },
  scarecrow: { name: '허수아비', sprite: 'scarecrow', group: 'season', season: 'autumn', price: 150, lv: 1, block: true, charm: 3, like: 'pumpkin' },
  heater: { name: '주전자 난로', sprite: 'heater', blink: 'heater_b', group: 'season', season: 'winter', price: 280, lv: 1, block: true, charm: 5, light: '#ff9a4c', like: 'snowman' },
  tangerine: { name: '귤 한 상자', sprite: 'tangerine', group: 'season', season: 'winter', price: 80, lv: 1, block: true, charm: 2, like: 'snowman' },
  wreath: { name: '크리스마스 리스', sprite: 'wreath', group: 'season', wall: 'hang', season: 'xmas', price: 120, lv: 1, charm: 2 },
  kite: { name: '방패연', sprite: 'kite', group: 'season', wall: 'hang', season: 'newyear', price: 120, lv: 1, charm: 2 },
};
// 가로로 차지하는 칸 수
export const widthOf = type => FURN[type].w || 1;

// 동물 친구. id는 sprites.js의 PET_PAL과 같아야 한다.
// hatDy: 머리 높이가 달라서 모자를 몇 줄 내려(+) 또는 올려(-) 씌울지. nick: 이름을 안 지었을 때 쓰는 이름
// fav: 좋아하는 간식(TREATS의 이름). 주면 친밀도가 두 배로 오른다. cat: 고양이(꼬리를 느긋하게 흔든다)
// 종을 더할 때: 그림은 sprites.js의 PET_PAL(같은 id), 목소리는 sfx.js의 VOICES. 고르는 창에는 여기 적은 차례로 나온다.
// like: 1.5.0에서 더한 종에 적는다. 이 종을 모르는 예전 앱(1.4.0까지)이 내 가게를 구경할 때 대신 보여 줄 닮은 종이다.
// (예전 앱은 모르는 종이 든 초대장을 아예 못 읽는다. 그래서 초대장에는 like를 적고 진짜 종은 뒤에 덧붙인다. visit.js)
export const PETS = {
  schnauzer: { name: '슈나우저', hatDy: 0, nick: '슈슈', fav: 'jerky' },
  maltese: { name: '말티즈', hatDy: 0, nick: '몽이', fav: 'cake' },
  shiba: { name: '시바견', hatDy: 1, nick: '콩이', fav: 'biscuit' },
  poodle: { name: '푸들', hatDy: -1, nick: '초코', fav: 'cake' },
  cocker: { name: '코카스파니엘', hatDy: 0, nick: '코코', fav: 'jerky', like: 'poodle' },
  corgi: { name: '웰시코기', hatDy: 1, nick: '식빵', fav: 'biscuit', like: 'shiba' },
  pome: { name: '포메라니안', hatDy: 0, nick: '솜이', fav: 'cake', like: 'shiba' },
  bichon: { name: '비숑', hatDy: -1, nick: '구름이', fav: 'cake', like: 'maltese' },
  golden: { name: '골든 리트리버', hatDy: 0, nick: '보리', fav: 'jerky', like: 'poodle' },
  beagle: { name: '비글', hatDy: 0, nick: '호두', fav: 'biscuit', like: 'schnauzer' },
  jindo: { name: '진돗개', hatDy: 1, nick: '백구', fav: 'jerky', like: 'shiba' },
  cheese: { name: '치즈 고양이', hatDy: 1, nick: '치즈', fav: 'jerky', cat: true },
  tuxedo: { name: '턱시도 고양이', hatDy: 1, nick: '턱시', fav: 'biscuit', cat: true },
  graycat: { name: '회색 고양이', hatDy: 1, nick: '구름', fav: 'cake', cat: true },
};
// n번째 친구를 데려오는 조건 (첫 친구는 가게를 열 때 고른다). 레벨은 내 가게들 가운데 가장 높은 레벨을 본다.
export const PET_SLOTS = [{ lv: 1, price: 0 }, { lv: 4, price: 600 }, { lv: 8, price: 2500 }, { lv: 12, price: 6000 }, { lv: 12, price: 12000 }];
// 점장: 친구를 한 가게에 두면, 내가 다른 가게에 있는 동안(게임이 켜져 있을 때) 그 가게에 진열된 것을 천천히 판다.
// 직접 장사할 때 손님이 오는 속도에 이 값을 곱한 속도로 판다. 친밀도 단계마다 하나씩이다(BONDS와 같은 순서).
export const MANAGER_RATE = [0.15, 0.2, 0.25, 0.3, 0.35];
export const PET_NAME_MAX = 6;

// 친밀도 단계. 친밀도(love)가 이 값 이상이면 그 단계다. perk는 그 단계부터 생기는 일(game.js가 실제로 한다).
export const BONDS = [
  { love: 0, name: '서먹서먹' },
  { love: 15, name: '친구', perk: '손님을 반겨서, 손님이 주문을 더 오래 기다려 줘요' },
  { love: 50, name: '단짝', perk: '가끔 작은 선물을 물어 와요' },
  { love: 120, name: '가족', perk: '쓰다듬으면 두 배로 오래 신나요' },
  { love: 300, name: '영혼의 단짝', perk: '평소에도 더 빨리 서빙해요' },
];
export const bondOf = love => {
  let stage = 0;
  while (stage + 1 < BONDS.length && love >= BONDS[stage + 1].love) stage++;
  return stage;
};

// 간식. 코인으로 사서 바로 준다. love: 오르는 친밀도(좋아하는 간식이면 두 배).
export const TREATS = {
  biscuit: { name: '바삭 과자', icon: 't_biscuit', price: 30, love: 2 },
  jerky: { name: '쫀득 육포', icon: 't_jerky', price: 90, love: 6 },
  cake: { name: '미니 케이크', icon: 't_cake', price: 250, love: 16 },
};
export const TREATS_PER_DAY = 3; // 친구 한 마리가 하루에 먹는 간식 수

// 놀기: 공 던지기(개)와 낚싯대(고양이). 하루 PLAYS_PER_DAY번까지 친밀도가 오르고, 그 뒤로도 놀 수는 있다.
export const PLAY_LOVE = 3;
export const PLAYS_PER_DAY = 5;
// 재주: 느낌표가 떴을 때 눌러 주면 한 번 해낸 것이고, need번 해내면 배운다. bond: 배울 수 있는 친밀도 단계(BONDS의 순서).
// 배운 재주는 가게에서 기다리는 손님에게 가끔 보여 준다: 손님이 SHOW_CALM초 더 기다려 주고 재주 값을 조금 받는다.
export const TRICKS = {
  sit: { name: '앉아', need: 3, bond: 0 },
  paw: { name: '손', need: 5, bond: 1 },
  spin: { name: '돌아', need: 7, bond: 2 },
  bang: { name: '빵야', need: 10, bond: 3 },
  dance: { name: '춤추기', need: 12, bond: 4 },
};
export const TRAINS_PER_DAY = 10; // 친구 한 마리가 하루에 해낼 수 있는 연습 수
export const SHOW_EVERY = 25; // 재주를 보여 주는 일 사이의 간격(초)
export const SHOW_CALM = 8;
export const MEAL_LOVE = 3; // 밥그릇에서 하루 첫 밥을 먹으면 오르는 친밀도

// 오늘의 주문: 날마다 이 가운데 DAILY_COUNT가지가 온다. 목표 수는 base + perLv × 레벨.
// 하나 끝낼 때마다 도장 1개, 그날 것을 다 끝내면 1개 더.
export const DAILY = {
  sell: { text: n => `손님에게 ${n}번 팔기`, base: 15, perLv: 3 },
  cook: { text: n => `${n}번 만들기`, base: 3, perLv: 0.5 },
  serve: { text: n => `손님에게 직접 ${n}번 가져다주기`, base: 8, perLv: 1 },
  pet: { text: n => `친구 ${n}번 쓰다듬기`, base: 5, perLv: 0 },
  treat: { text: n => `친구에게 간식 ${n}번 주기`, base: 1, perLv: 0 },
  earn: { text: n => `코인 ${n}개 벌기`, base: 150, perLv: 50 },
  pcSell: { text: n => `PC방 손님 ${n}명 받기`, base: 8, perLv: 1, shop: 'pc' },
  pcRequest: { text: n => `PC방 손님 부탁 ${n}번 들어주기`, base: 4, perLv: 0.5, shop: 'pc' },
  pcHappy: { text: n => `만족한 PC방 손님 ${n}명 만들기`, base: 3, perLv: 0.25, shop: 'pc' },
  bathWash: { text: n => `목욕탕 손님 ${n}마리 씻기기`, base: 6, perLv: 0.75, shop: 'bath' },
  bathHelp: { text: n => `목욕탕 손님 부탁 ${n}번 들어주기`, base: 6, perLv: 0.75, shop: 'bath' },
  bathFoam: { text: n => `거품을 문질러 왕관 ${n}번 만들기`, base: 2, perLv: 0.2, shop: 'bath' },
};
export const DAILY_COUNT = 3;

// 이번 주의 목표. 일일 주문과 달리 한 주 동안 누적하고, 목표 하나마다 도장을 줘요.
export const WEEKLY = {
  sell: { text: n => `이번 주 손님 ${n}명 받기`, need: 60 },
  earn: { text: n => `이번 주 코인 ${n}개 벌기`, need: 800 },
  alleyVisit: { text: n => `이번 주 친구 가게 ${n}곳 구경하기`, need: 2 },
};
export const WEEKLY_COUNT = 3;

// 손님 도감. 얼굴 하나가 한 사람이고, 여섯 가게 어디서나 같은 이름이다. GUEST_NAMES의 차례가 손님 그림의 번호(sprites-people.js의 PEOPLE)라서 바꾸지 않는다.
// 이름과 보상은 개인정보가 아니라 게임 안에서만 쓰는 고정 목록이다.
export const GUEST_NAMES = ['모카', '두부', '구름', '보리', '코코', '호두', '라떼', '밤이', '구슬', '토리', '콩이', '소금'];
export const GUEST_BOOK_MAX = GUEST_NAMES.length;
// 옷가게(3호점)에서 쓰는 그 사람의 취향. GUEST_TINTS: 좋아하는 색(TINTS의 이름. 지금 입은 옷이 힌트다), GOWN_LOOKS: 원피스와 치마 한복을 입는 얼굴(나머지는 바지 한복)
export const GUEST_TINTS = ['green', 'sky', 'purple', 'red', 'yellow', 'pink', 'purple', 'brown', 'yellow', 'navy', 'red', 'navy'];
export const GOWN_LOOKS = [1, 3, 5, 6, 9];
// '단골'은 카페·PC방·목욕탕에서 끝까지 잘 챙긴 손님을 부르는 말이라 여기서는 쓰지 않는다.
export const GUEST_MILESTONES = [
  { visits: 1, name: '얼굴 익은 손님', stamps: 0 },
  { visits: 3, name: '다시 온 손님', stamps: 1 },
  { visits: 6, name: '자주 오는 손님', stamps: 2 },
  { visits: 10, name: '가게 친구', stamps: 5 },
];

// 오늘 날짜를 저장에 적는 글. 날짜가 바뀌었는지 볼 때 쓴다(기기 시계 기준).
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

// 놀러 가기: 친구 가게를 구경하고 오면 받는 코인. 가게마다 하루 한 번, 하루에 GIFTS_PER_DAY번까지.
export const VISIT_GIFT = 30;
export const GIFTS_PER_DAY = 3;
export const MAX_PINNED_FRIENDS = 3;

// 앱 정보. 버전은 스토어에 올릴 때마다 올린다(android/app/build.gradle, ios 프로젝트와 같이).
export const APP_VERSION = '2.7.0';
// 웹 버전이 있는 주소. 초대장 링크와 개인정보 처리방침이 여기에 있다. 바꾸면 이미 보낸 초대장이 안 열린다.
export const SITE_URL = 'https://juhyublee.github.io/schnauzer-cafe/';
export const PRIVACY_URL = `${SITE_URL}privacy.html`;
// 가게 모습을 맡아 두는 서버(Supabase). 이 키는 앱에 넣어 쓰라고 나온 공개 키다. 가게 표는 직접 읽거나 쓸 수 없고 server/schema.sql의 함수로만 다룬다.
export const SERVER_URL = 'https://pvqzntzwcuymnizcxkxz.supabase.co';
export const SERVER_KEY = 'sb_publishable_OTD7C59V_E078KTx5ITbeg_joyFOWdS';

// 옷. slot마다 하나씩 입는다. 그림은 sprites.js의 wear_<id>.
// season: 계절 한정, stamps: 도장 가게에서만 받는 것(FURN과 같다)
// late: 2.0.0부터 더한 옷. 예전 앱은 모르는 옷이 든 초대장을 못 읽어서, 초대장에는 따로 덧붙인다(visit.js). 새 옷에는 꼭 적는다.
export const WEAR_SLOTS = { hat: '모자', face: '얼굴', neck: '목', body: '옷', back: '등' };
export const WEAR = {
  hat_ribbon: { name: '주황 리본', slot: 'hat', price: 80 },
  hat_chef: { name: '요리사 모자', slot: 'hat', price: 150 },
  hat_straw: { name: '밀짚모자', slot: 'hat', price: 200 },
  hat_beret: { name: '빨간 베레모', slot: 'hat', price: 250 },
  hat_crown: { name: '왕관', slot: 'hat', price: 800 },
  hat_flower: { name: '꽃 화관', slot: 'hat', stamps: 5 },
  face_glasses: { name: '동그란 안경', slot: 'face', price: 150 },
  face_sun: { name: '선글라스', slot: 'face', price: 300 },
  neck_scarf: { name: '주황 스카프', slot: 'neck', price: 60 },
  neck_bow: { name: '나비넥타이', slot: 'neck', price: 120 },
  neck_bell: { name: '방울 목걸이', slot: 'neck', price: 180 },
  body_apron: { name: '하얀 앞치마', slot: 'body', price: 100 },
  body_stripe: { name: '줄무늬 티', slot: 'body', price: 150 },
  body_sweater: { name: '분홍 스웨터', slot: 'body', price: 250 },
  body_raincoat: { name: '노란 우비', slot: 'body', price: 300 },
  back_bag: { name: '빨간 책가방', slot: 'back', price: 200 },
  back_balloon: { name: '빨간 풍선', slot: 'back', price: 250 },
  back_wings: { name: '천사 날개', slot: 'back', stamps: 10 },
  hat_cap: { name: '파란 야구모자', slot: 'hat', price: 180, late: true },
  hat_party: { name: '생일 고깔', slot: 'hat', price: 160, late: true },
  hat_bear: { name: '곰돌이 모자', slot: 'hat', price: 280, late: true },
  hat_gat: { name: '선비 갓', slot: 'hat', price: 320, late: true },
  hat_halo: { name: '천사 고리', slot: 'hat', stamps: 8, late: true },
  face_heart: { name: '하트 안경', slot: 'face', price: 240, late: true },
  neck_pearl: { name: '진주 목걸이', slot: 'neck', price: 220, late: true },
  body_hanbok: { name: '색동 한복', slot: 'body', price: 350, late: true },
  body_hoodie: { name: '초록 후드', slot: 'body', price: 260, late: true },
  body_tee: { name: '남색 하트 티셔츠', slot: 'body', price: 160, late: true },
  body_knit: { name: '보라 니트 조끼', slot: 'body', price: 240, late: true },
  body_dress: { name: '민트 원피스', slot: 'body', price: 280, late: true },
  body_coat: { name: '먹색 코트', slot: 'body', price: 340, late: true },
  back_cape: { name: '영웅 망토', slot: 'back', price: 300, late: true },
  back_bee: { name: '꿀벌 날개', slot: 'back', price: 280, late: true },
  hat_santa: { name: '산타 모자', slot: 'hat', price: 200, season: 'xmas' },
  hat_antler: { name: '루돌프 머리띠', slot: 'hat', price: 180, season: 'xmas' },
  body_santa: { name: '산타 옷', slot: 'body', price: 300, season: 'xmas' },
};

// 레벨별 화구 최대 개수: [레벨, 개수]
export const STOVE_LIMITS = [[1, 1], [2, 2], [4, 3], [6, 4], [9, 5]];
// 화구 강화: 단계별 조리 시간 배수와 다음 단계 비용
export const STOVE_SPEED = [1, 0.85, 0.7];
export const STOVE_UPGRADE_COST = [300, 900];

export const FLOORS = {
  wood: { name: '나무 바닥', price: 0, lv: 1 },
  tile: { name: '크림 타일', price: 3, lv: 1 },
  check: { name: '주황 체크', price: 4, lv: 2 },
  mint: { name: '민트 타일', price: 5, lv: 4 },
  parquet: { name: '쪽마루 바닥', price: 6, lv: 2, shop: 'cafe' },
  carpet: { name: '와인색 카펫', price: 6, lv: 2, shop: 'clothes' },
  vinyl: { name: '하얀 장판', price: 6, lv: 2, shop: 'conv' },
  // 1.9.0에서 더한 바닥과 벽지. like는 가구와 같다(예전 앱에 대신 보여 줄 것)
  stone: { name: '돌바닥', price: 6, lv: 5, like: 'tile' },
  sand: { name: '모래사장', price: 6, lv: 4, like: 'wood' },
  grass: { name: '잔디밭', price: 7, lv: 6, like: 'mint' },
  maru: { name: '대청마루', price: 7, lv: 5, like: 'wood' },
  marble: { name: '대리석 바닥', price: 9, lv: 8, like: 'tile' },
  pccarpet: { name: '남색 카펫', price: 6, lv: 2, shop: 'pc', like: 'carpet' },
  bathtile: { name: '목욕탕 타일', price: 6, lv: 2, shop: 'bath', like: 'tile' },
};

export const WALLS = {
  cream: { name: '크림 벽지', price: 0, lv: 1 },
  orange: { name: '주황 줄무늬', price: 150, lv: 2 },
  gingham: { name: '분홍 체크', price: 200, lv: 3 },
  tile: { name: '하얀 타일', price: 250, lv: 3 },
  brick: { name: '빨간 벽돌', price: 300, lv: 4 },
  mint: { name: '민트 도트', price: 300, lv: 5 },
  plank: { name: '나무 판벽', price: 450, lv: 6 },
  flower: { name: '꽃무늬 벽지', price: 600, lv: 7 },
  navy: { name: '남색 별무늬', price: 900, lv: 9 },
  gold: { name: '금빛 별무늬', price: 1500, lv: 12 },
  sage: { name: '세이지 줄무늬', price: 400, lv: 3, shop: 'cafe' },
  lilac: { name: '연보라 줄무늬', price: 400, lv: 3, shop: 'clothes' },
  sky: { name: '하늘색 줄무늬', price: 400, lv: 3, shop: 'conv' },
  hanji: { name: '한지 창호', price: 400, lv: 5, like: 'cream' },
  wave: { name: '파도 벽지', price: 450, lv: 5, like: 'mint' },
  cloud: { name: '뭉게구름', price: 500, lv: 6, like: 'mint' },
  forest: { name: '숲속 벽지', price: 600, lv: 7, like: 'mint' },
  cherry: { name: '벚꽃 벽지', price: 700, lv: 8, like: 'flower' },
  pcgrid: { name: '네온 격자', price: 600, lv: 3, shop: 'pc', like: 'navy' },
  galaxy: { name: '은하수 벽지', price: 2500, lv: 12, shop: 'pc', like: 'navy' },
  bathwall: { name: '욕실 타일 벽', price: 400, lv: 3, shop: 'bath', like: 'mint' },
  bubbles: { name: '비눗방울 벽지', price: 1200, lv: 10, shop: 'bath', like: 'mint' },
};

// 벽 액자에 거는 사진의 크기(픽셀). 고른 사진을 이 크기로 줄여서 저장한다.
export const PHOTO_W = 22;
export const PHOTO_H = 18;
export const PHOTO_MAX_CHARS = 12000;

// 가게 종류. 적은 순서가 1호점, 2호점이다. 저장의 맨 위에는 언제나 첫 가게(FIRST_SHOP)를 둔다. 예전 버전이 그 모양만 읽을 수 있어서다.
// 다른 가게의 값은 저장의 others에 들어간다(game.js의 '가게 여러 개').
// icon: 골목 화면에서 가게를 나타내는 그림, navIcon: 아래 첫 단추의 그림(안 적으면 icon)
// maker: 만드는 기구의 이름과 그림. 이름 뒤에 _on이 붙은 것은 만드는 중(_on_b가 있으면 번갈아), _done은 다 만든 모습이다.
//   pan: 기구 위에 만드는 음식이 보인다(render.js의 panFood), cloth: 만드는 옷의 색으로 물들인다, foam: 만드는 샴푸의 거품 색으로 물들인다
// look: 처음 벽지와 바닥, eat: 손님이 앉아서 먹는 가게에서 한 그릇을 먹는 시간(초), roles: 이 가게에서 일하는 가구의 role
// seats: 이 가게에서만 따로 쓰는 의자의 종류(가구의 sits). 다른 가게에 놓으면 보통 스툴과 같다
// make: 만드는 일을 부르는 말, unit: 물건을 세는 말
// stand: 손님이 앉지 않고 옷걸이(rack) 옆에 서서 고르는 가게. 처음에 테이블 대신 옷걸이가 놓인다.
// stay: 손님이 한 번 먹고 가지 않고 머물며 하트를 하나씩 채우는 가게(아래 STAY_ROUNDS, cafe.js).
// self: 손님이 진열대와 냉장고(goods인 가구)를 돌며 직접 골라 담고, 계산대(till) 앞에 줄을 서는 가게(아래 '편의점').
//   만든 것(발주한 것)은 창고(stock)에 들어가고, 진열대에 채워야(가구의 hold) 손님이 집는다.
// words: 만드는 일을 그 가게에서 부르는 말. 안 적으면 { done: '완성', take: '꺼내기', stocked: '진열했어요', first: '만들어' }
// bath: 손님이 맡긴 동물을 씻기는 가게(bath.js). 손님(주인)은 의자에 앉아 기다린다.
// trait: 그 가게만의 재미를 골목 화면에서 알려 주는 글. 카드의 좁은 칸에 두 줄로 들어가게 짧게 쓴다.
// opens: 여는 조건. after 가게가 lv 레벨이 되면 그 가게의 지갑에서 price를 내고 연다.
// custom: 나만의 메뉴를 그 가게에서 부르는 말. item: 파는 것을 부르는 말, own: 직접 만드는 것을 부르는 말(안 적으면 item), sample: 이름 예시,
//   tiers: 등급(CUSTOM_TIERS) 이름, templates: 고를 수 있는 밑그림(sprites.js의 ICON_TEMPLATES). 첫째가 처음에 깔려 있다.
//   mix: 고르기만 하면 그림과 이름이 저절로 나오는 것(mix.js의 MIXES). 밑그림(templates)도 있는 가게에서는 직접 그리기와 골라서 쓴다.
const FOOD_TIERS = { quick: '간단 메뉴', meal: '든든 메뉴', special: '특별 메뉴' };
export const SHOP_TYPES = {
  bunsik: {
    name: '분식', icon: 'f_tteok', make: '요리', unit: '그릇', maker: { name: '화구', sprite: 'stove', pan: true }, look: { wall: 'orange', floor: 'tile' }, awning: ['#f58a1f', '#fff7ea', '#cf6410'],
    eat: 16, roles: ['water', 'radish', 'eomuk', 'tv', 'togo', 'pan'], seats: ['bench'],
    trait: '손님마다 사정이 달라요. 매워하면 물을, 찾으면 단무지를 챙겨 줘요.',
    custom: { item: '메뉴', sample: '마라탕', tiers: FOOD_TIERS, mix: 'tteok', templates: ['bowl', 'plate', 'cup', 'blank'] },
  },
  cafe: {
    name: '카페', icon: 'f_latte', make: '요리', unit: '개', stay: true, maker: { name: '커피 머신', sprite: 'espresso' }, look: { wall: 'sage', floor: 'parquet' }, awning: ['#c98a7a', '#fff1ea', '#a56a5c'],
    eat: 6, roles: ['menu', 'board', 'cakes', 'outlet', 'blanket', 'artbar', 'song', 'aroma', 'bday'], seats: ['arm'],
    trait: '손님이 우리 친구를 찾아요. 부르면 달려가서 곁에 앉아요.',
    custom: { item: '메뉴', sample: '딸기 라테', tiers: FOOD_TIERS, mix: 'drink', templates: ['cup', 'plate', 'bowl', 'blank'] },
    opens: { after: 'bunsik', lv: 12, price: 15000 },
  },
  clothes: {
    name: '옷가게', icon: 'f_tshirt', make: '만들기', unit: '벌', stand: true, display: true, maker: { name: '재봉틀', sprite: 'sewing', cloth: true }, look: { wall: 'lilac', floor: 'carpet' }, awning: ['#9a7fc4', '#f4ecff', '#7a5fa6'],
    roles: ['petrack', 'wrap', 'mend', 'bench', 'mirror', 'hats', 'shoes', 'runway', 'flash'],
    trait: '손님이 입어 보고 어울리는지 물어봐요. 색도 골라 달래요.',
    custom: { item: '옷', sample: '멜빵바지', tiers: { quick: '간단한 옷', meal: '멋진 옷', special: '특별한 옷' }, mix: 'clothes', templates: ['shirt', 'dress', 'blank'] },
    opens: { after: 'cafe', lv: 12, price: 20000 },
  },
  conv: {
    name: '편의점', icon: 'f_samgak', make: '발주', unit: '개', stand: true, self: true, maker: { name: '발주대', sprite: 'orderdesk' }, look: { wall: 'sky', floor: 'vinyl' }, awning: ['#5b9bd8', '#f1f8ff', '#3f6fb3'],
    trait: '손님이 직접 골라 담아요. 진열대를 채우고 계산해 줘요.',
    words: { done: '도착', take: '받기', stocked: '창고에 넣었어요', first: '주문해' },
    custom: { item: '상품', sample: '옛날 과자', tiers: { quick: '간단 상품', meal: '인기 상품', special: '특별 상품' }, templates: ['blank', 'cup', 'bowl'] },
    opens: { after: 'clothes', lv: 12, price: 30000 },
  },
  pc: {
    name: 'PC방', icon: 'pi_pc', navIcon: 'f_ramen', make: '요리', unit: '개', pc: true, look: { wall: 'pcgrid', floor: 'pccarpet' }, awning: ['#4a5ab8', '#dfe6ff', '#333f86'],
    maker: { name: '라면 조리기', sprite: 'cooker' },
    trait: '손님을 자리에 앉히고 라면을 끓여 줘요. 잘 챙긴 손님은 단골이 돼요.',
    words: { stocked: '만들어 뒀어요' },
    custom: { item: '메뉴', own: '라면', tiers: { quick: '간단 라면', meal: '든든 라면', special: '특별 라면' }, mix: 'ramen' },
    opens: { after: 'conv', lv: 12, price: 40000 },
  },
  bath: {
    name: '목욕탕', icon: 'bi_bath', navIcon: 'f_berryshampoo', make: '만들기', unit: '개', bath: true, look: { wall: 'bathwall', floor: 'bathtile' }, awning: ['#63b3a0', '#effbf6', '#3f8a78'],
    maker: { name: '샴푸 솥', sprite: 'soappot', foam: true }, roles: ['towel', 'duck', 'shampoo', 'milk', 'bubble'],
    trait: '흙투성이 손님을 씻기고 말려요. 뽀송하게 부풀면 데려가요.',
    words: { stocked: '만들어 뒀어요' },
    custom: { item: '샴푸', tiers: { quick: '간단 샴푸', meal: '고운 샴푸', special: '특별 샴푸' }, mix: 'shampoo' },
    opens: { after: 'pc', lv: 12, price: 50000 },
  },
};
export const shopWords = type => ({ done: '완성', take: '꺼내기', stocked: '진열했어요', first: '만들어', ...SHOP_TYPES[type].words });
// 직접 만드는 것을 그 가게에서 부르는 말(메뉴, 옷, 라면)
export const ownWord = type => SHOP_TYPES[type].custom.own || SHOP_TYPES[type].custom.item;
export const FIRST_SHOP = 'bunsik';
// 머무는 가게(stay)의 손님 한 명이 채우는 하트 수: [분위기, 하트]. 분위기가 그 값 이상이면 그만큼 머문다.
export const STAY_ROUNDS = [[0, 2], [15, 3], [40, 4]];
export const stayRounds = charm => STAY_ROUNDS.reduce((n, [need, rounds]) => (charm >= need ? rounds : n), 1);
export const STAY_REST = 8; // 다 먹고 다음 것을 시킬 때까지 쉬는 시간(초)
// 하트마다 하는 일: order 시키기, own 온 까닭에 맞는 부탁(GUESTS.cafe의 own), any 누구나 하는 부탁(커피, 친구 부르기, 신청곡)
export const HEART_SLOTS = { 2: ['order', 'own'], 3: ['order', 'own', 'order'], 4: ['order', 'own', 'order', 'any'] };
// 단골: 시킨 것과 부탁한 것을 끝까지 다 받고 나간 손님. REGULAR_EVERY명마다 감사 선물(코인)을 받는다.
export const REGULAR_EVERY = 10;
// 목욕탕에서는 단골이 빨리 늘어서(한 번에 한 마리씩 다 챙기면 단골이다) 선물을 절반만 받는다.
export const regularGift = (lv, shopType) => Math.round((20 + 10 * lv) * (SHOP_TYPES[shopType].bath ? 0.5 : 1));
// 진열하는 가게(display): 마네킹(show인 가구)에 걸어 둔 것은 손님이 더 자주 찾고(DISPLAY_PULL의 확률로 그 가운데서 고른다) 값을 더 받는다.
export const DISPLAY_PULL = 0.5;
export const DISPLAY_BONUS = 1.15;
// 옷가게(clothes.js)의 시간(초). browse: 옷걸이에서 고르기(AGAIN의 비율은 다른 옷걸이도 again초 본다), gaze: 마네킹 보기, fit: 탈의실 안, reveal: 커튼이 열리고, dress: 그 자리에서 걸치기,
//   look: 거울 보기, twirl: 빙글 돌며 뽐내기, wrap: 상자에 리본 묶기, sew: 수선, admire: 고친 옷 보기
export const CLOTHES_TIME = { browse: 6, again: 5, gaze: 5, fit: 5.5, reveal: 0.7, dress: 1, look: 2.2, twirl: 2.6, wrap: 3, sew: 4.5, admire: 1.6 };
export const BROWSE_AGAIN = 0.6;
// 손님이 오는 간격(초). 분위기가 좋을수록 자주 온다. 다른 가게는 game.js의 paceOf를 쓴다(옷가게 손님은 두 배쯤 오래 머문다).
export const clothesGap = charm => Math.max(6.3, 10.5 - charm * 0.15);
export const WEAR_TIP = 0.18; // 입어 보고 산 손님은 옷값의 이만큼을 꼭 팁으로 준다
export const CLOTHES_CARE_TIP = 0.14; // 부탁을 들어주고 받는 팁(옷값에 대한 비율)
export const FAVORITE_TIP = 1.5; // 좋아하는 색을 골라 주면 팁이 이만큼 커진다(배)
export const mendFee = lv => 2 + 2 * lv; // 수선값
export const FAVORITE_PULL = 0.5; // 스스로 고르는 손님이 좋아하는 색을 집는 비율
export const SIZE_CHANCE = 0.25; // 탈의실에서 큰 치수를 부탁할 확률
export const MIRROR_CHANCE = 0.8; // 거울 앞에서 부탁할 확률
export const MIRROR_ASKS = { wow: 2, hat: 1, shoe: 1 }; // 거울 앞에서 하는 부탁의 비율. 모자와 구두는 모자 나무와 구두 진열장이 있을 때만
// 우리 친구 패션쇼(런웨이 카펫): 쇼 사이의 간격(초)과, 받는 팁(입힌 것 하나마다, 보고 있는 손님 한 명마다)
export const RUNWAY_FIRST = 45, RUNWAY_EVERY = 170;
export const RUNWAY_TIP = { worn: 4, guest: 3 };
// 손님이 온 까닭(care.js). 가게 종류마다 따로 있고, 여기에 없는 가게의 손님은 모두 같다. PC방은 PC_PURPOSES를 쓴다.
// seat: 앉거나 서는 자리의 종류(의자의 sits나, 곁에 서는 가구의 role), needs: 놓여 있어야 오는 가구의 role, weight: 오는 비율
// again: 한 그릇 더 시킨다, two: 둘이 같이 와서 나란히 앉는다. 가구를 놓을 때마다 손님이 한 종류씩 는다.
// 카페(cafe)에서는 own이 그 손님이 꼭 하는 부탁(REQUESTS)이고, both는 둘이 테이블을 사이에 두고 마주 앉는 손님이다.
// 옷가게(clothes)의 손님이 밟는 차례는 clothes.js에 있다.
// 목욕탕(bath)에서는 needs가 가구의 role이나 station이고, course가 그 손님의 동물이 차례로 들르는 곳(station)이다.
// looks: 그 까닭에 어울리는 얼굴들(GUEST_NAMES의 번호). 안 적으면 누구나 온다
export const GUESTS = {
  clothes: {
    shop: { label: '옷 사러 온 손님', weight: 2.6 },
    pick: { label: '색을 못 고르는 손님', weight: 2.6 },
    window: { label: '마네킹 보고 온 손님', weight: 1.6 },
    duo: { label: '강아지와 온 손님', needs: 'petrack', weight: 1.6 },
    gift: { label: '선물 사러 온 손님', needs: 'wrap', weight: 1.5 },
    mend: { label: '수선 맡기는 손님', needs: 'mend', weight: 1.2 },
    pair: { label: '둘이 온 손님', needs: 'bench', weight: 1.4 },
  },
  cafe: {
    rest: { label: '쉬러 온 손님', seat: 'stool', weight: 3, own: 'coffee' },
    fan: { label: '친구 보러 온 손님', seat: 'stool', weight: 2.5, own: 'pet' },
    pair: { label: '수다 떠는 둘', seat: 'stool', both: true, weight: 2, own: 'half' },
    read: { label: '책 읽는 손님', seat: 'arm', weight: 2.5, own: 'blanket' },
    work: { label: '작업하는 손님', seat: 'stool', needs: 'outlet', weight: 1.8, own: 'plug' },
    taste: { label: '케이크 구경하는 손님', seat: 'stool', needs: 'cakes', weight: 1.6, own: 'taste' },
    bday: { label: '생일 손님', seat: 'stool', needs: 'bday', weight: 0.7, own: 'candle', looks: [0, 1, 2, 3, 6, 9, 11] }, // 고깔을 쓰므로 모자를 안 쓴 사람
  },
  bunsik: {
    meal: { label: '한 끼 먹으러 온 손님', seat: 'stool', weight: 4 },
    spicy: { label: '매운맛에 도전하는 손님', seat: 'stool', weight: 3 },
    pair: { label: '하굣길 친구 둘', seat: 'bench', weight: 3, two: true, looks: [0, 1, 2, 3, 4, 5, 9] },
    eomuk: { label: '어묵 먹으러 온 손님', seat: 'eomuk', weight: 1 },
    solo: { label: '혼자 와서 TV 보는 손님', seat: 'stool', needs: 'tv', weight: 2, again: true },
    togo: { label: '포장하러 온 손님', seat: 'togo', weight: 1.2 },
  },
  bath: {
    walk: { label: '산책하고 온 손님', weight: 4, course: ['tub', 'dryer'] },
    scared: { label: '물이 무서운 손님', needs: 'duck', weight: 2, course: ['tub', 'dryer'] },
    tangle: { label: '털이 엉킨 손님', needs: 'brush', weight: 2, course: ['tub', 'dryer', 'brush'] },
    date: { label: '약속 있는 손님', needs: 'ribbon', weight: 2, course: ['tub', 'dryer', 'ribbon'] },
    cat: { label: '목욕이 싫은 고양이', needs: 'basin', weight: 1.8, course: ['basin', 'dryer'] },
    spa: { label: '온천 하러 온 손님', needs: 'spa', weight: 1.2, course: ['spa', 'dryer'] },
    photo: { label: '사진 남기는 손님', needs: 'photo', weight: 1.8, course: ['tub', 'dryer', 'photo'] },
  },
};
// 손님이 하는 부탁. from: 가져오는 가구의 role(없으면 그 자리에서 해 준다. 'maker'는 만드는 기구), icon: 말풍선 그림(친구를 부를 때는 그 친구의 얼굴), hint: 처음 배울 때 보여 주는 글
// by: 가져오지는 않지만 눌러도 들어준 것으로 치는 가구의 role
export const REQUESTS = {
  water: { from: 'water', icon: 'i_water', hint: '손님이 매워해요! 손님을 누르면 물을 가져다줘요' },
  radish: { from: 'radish', icon: 'i_radish', hint: '단무지를 찾아요. 손님을 누르면 가져다줘요' },
  bill: { from: null, icon: 'pay', hint: '다 먹었대요. 손님을 누르면 꼬치를 세고 돈을 받아요' },
  // 카페(cafe.js)
  coffee: { from: 'maker', by: 'artbar', icon: 'i_coffee', hint: '커피 말풍선을 꾹 누르면 그림이 그려져요' },
  pet: { from: null, icon: null, hint: '우리 친구를 찾아요! 손님을 누르면 친구가 달려가요' },
  half: { from: null, icon: 'i_half', hint: '둘이 나눠 먹고 싶대요. 누르면 반으로 잘라 줘요' },
  blanket: { from: 'blanket', icon: 'i_blanket', hint: '책을 읽다가 잠들었어요. 누르면 담요를 덮어 줘요' },
  plug: { from: 'outlet', icon: 'i_plug', hint: '배터리가 다 됐대요. 누르면 충전기를 꽂아 줘요' },
  taste: { from: null, by: 'cakes', icon: 'i_taste', hint: '맛보고 싶대요. 누르면 한 입 줘요' },
  candle: { from: 'bday', icon: 'i_candle', hint: '오늘이 생일이래요! 누르면 축하해 줘요' },
  song: { from: 'song', icon: 'i_song', hint: '노래를 듣고 싶대요. 누르면 틀어 줘요' },
  // 옷가게(clothes.js). wait: 친구가 대신 나서기까지 기다리는 시간(초). 안 적으면 care.js의 HELP_AFTER. 고르는 것은 직접 할 틈을 더 준다
  pick: { from: null, icon: 'i_pick', wait: 6, hint: '색을 못 고르겠대요. 누르고 하나 골라 줘요' },
  wow: { from: null, icon: 'i_wow', hint: '어울리는지 물어봐요. 누르면 박수를 쳐요' },
  size: { from: 'rack', icon: 'i_size', hint: '옷이 작대요. 누르면 큰 치수를 가져다줘요' },
  wrap: { from: null, icon: 'i_wrap', hint: '선물할 거래요. 누르면 리본을 묶어 줘요' },
  dog: { from: 'petrack', icon: 'i_dogwear', hint: '강아지도 입고 싶대요. 누르면 입혀 줘요' },
  mend: { from: null, icon: 'i_mend', hint: '옷에 구멍이 났대요. 누르면 고쳐 줘요' },
  hat: { from: 'hats', icon: 'i_hat', hint: '모자도 써 보고 싶대요. 누르면 씌워 줘요' },
  shoe: { from: 'shoes', icon: 'i_shoe', hint: '구두도 신고 싶대요. 누르면 가져다줘요' },
};
// 그 가게에 놓으면 새로 오는 손님(누구나 앉는 스툴은 빼고). 그런 가구가 아니면 undefined
export const guestOf = (shopType, { role, sits, station }) => Object.values(GUESTS[shopType] || {}).find(k => [k.seat, k.needs].some(x => x && x !== 'stool' && (x === role || x === sits || x === station)));
export const ASK_TIME = 18; // 부탁을 들어줄 때까지 기다려 주는 시간(초). 못 들어줘도 하던 것을 마저 한다
export const ASK_TIP = 0.15; // 부탁을 들어주면 음식값의 이만큼을 더 받는다
export const EOMUK_PRICE = 2; // 어묵 꼬치 하나의 값
// 카페 운영(cafe.js). 시간은 모두 초
// 라테 아트: 커피 말풍선을 누르고 있던 시간(at)에 따라 그려지는 것과 더 받는 값(음식값의 비율). 마지막 것은 저절로 끝난다
export const LATTE = [{ at: 0, art: 'heart', tip: 0.1 }, { at: 0.55, art: 'leaf', tip: 0.18 }, { at: 1.3, art: 'face', tip: 0.3 }];
export const PAT_TIME = 7; // 부른 친구를 쓰다듬는 시간
export const PATS_PER_DAY = 5; // 손님이 쓰다듬어서 친밀도가 오르는 횟수(친구마다 하루)
export const SONG_TIME = 12; // 신청곡을 연주하는 시간. 기다리던 손님은 SONG_CALM만큼 더 기다려 준다
export const SONG_CALM = 8;
export const PARTY_TIME = 6.5; // 생일 축하
export const AROMA_CALM = 1.25; // 커피 로스터가 있으면 손님이 이만큼 더 오래 기다려 준다
export const BOARD_PULL = 1.6; // 직원 소개판이 있으면 친구 보러 온 손님이 이만큼 더 온다
// 장면 앨범: 처음 보는 장면이면 사진이 찍히고 도장을 SCENE_STAMPS개 받는다. icon: 사진이 없을 때 보여 주는 그림, how: 아직 못 본 장면에 적는 글
export const SCENE_STAMPS = 1;
export const SCENES = {
  fire: { shop: 'bunsik', name: '불 뿜는 손님', icon: 'f_buldak', how: '매운 음식을 내 보세요' },
  share: { shop: 'bunsik', name: '둘이서 한 그릇', icon: 'longstool', how: '긴 의자를 테이블 옆에 놓아 보세요' },
  sticks: { shop: 'bunsik', name: '꼬치 세기', icon: 'eomuk', how: '어묵 통을 놓아 보세요' },
  tv: { shop: 'bunsik', name: 'TV 보며 후루룩', icon: 'walltv', how: '벽걸이 TV를 걸어 보세요' },
  togo: { shop: 'bunsik', name: '봉지 들고 집으로', icon: 'togobag', how: '포장 선반을 놓아 보세요' },
  pan: { shop: 'bunsik', name: '보글보글 철판', icon: 'f_tteok', how: '떡볶이 철판을 놓고 떡볶이를 만들어 두세요' },
  cuddle: { shop: 'cafe', name: '쓰담쓰담', icon: 'petboard', how: '친구를 찾는 손님을 눌러 보세요' },
  latteface: { shop: 'cafe', name: '우리 친구 라테', icon: 'i_coffee', how: '커피 말풍선을 끝까지 꾹 눌러 보세요' },
  halves: { shop: 'cafe', name: '케이크 반쪽씩', icon: 'i_half', how: '의자를 마주 놓고 디저트를 만들어 두세요' },
  doze: { shop: 'cafe', name: '담요 덮고 쿨쿨', icon: 'i_blanket', how: '안락의자와 담요 바구니를 놓아 보세요' },
  encore: { shop: 'cafe', name: '신청곡', icon: 'i_song', how: '피아노나 턴테이블을 놓아 보세요' },
  birthday: { shop: 'cafe', name: '생일 축하', icon: 'i_candle', how: '3단 케이크 탑을 놓아 보세요' },
  wow: { shop: 'clothes', name: '어울려요?', icon: 'i_wow', how: '거울 앞에서 묻는 손님을 눌러 보세요' },
  match: { shop: 'clothes', name: '딱 제 색이에요', icon: 'i_pick', how: '손님이 좋아하는 색을 골라 주세요' },
  twins: { shop: 'clothes', name: '강아지랑 똑같이', icon: 'i_dogwear', how: '강아지 옷걸이를 놓아 보세요' },
  ribbon: { shop: 'clothes', name: '리본 선물', icon: 'i_wrap', how: '포장대를 놓아 보세요' },
  patch: { shop: 'clothes', name: '하트 덧대기', icon: 'i_mend', how: '수선대를 놓아 보세요' },
  runway: { shop: 'clothes', name: '우리 친구 패션쇼', icon: 'spotlight', how: '친구에게 옷을 입히고 런웨이 카펫을 깔아 보세요' },
  win: { shop: 'pc', name: '이겼다!', icon: 'pcscr_win_0', how: '게임하는 손님을 지켜보세요' },
  lose: { shop: 'pc', name: '책상에 엎드리기', icon: 'pcscr_lose_0', how: '게임하는 손님을 지켜보세요' },
  lol: { shop: 'pc', name: 'ㅋㅋㅋ', icon: 'rx_lol', how: '영상 보는 손님을 지켜보세요' },
  idea: { shop: 'pc', name: '번뜩!', icon: 'rx_idea', how: '작업하는 손님을 지켜보세요' },
  duo: { shop: 'pc', name: '둘이 나란히', icon: 'pi_seat_pair', how: '커플 PC석을 놓아 보세요' },
  noodles: { shop: 'pc', name: '자리에서 라면', icon: 'f_ramen', how: '라면을 끓여 두고 손님에게 가져다주세요' },
  crown: { shop: 'bath', name: '거품 왕관', icon: 'bathtub', how: '거품이 난 손님을 끝까지 문질러 보세요' },
  pop: { shop: 'bath', name: '뽀송 펑!', icon: 'dryroom', how: '드라이룸의 문을 열어 보세요' },
  furball: { shop: 'bath', name: '털 뭉치', icon: 'brushtable', how: '빗질 테이블을 놓아 보세요' },
  foamcat: { shop: 'bath', name: '거품 고양이', icon: 'catbasin', how: '고양이 대야를 놓아 보세요' },
  sheep: { shop: 'bath', name: '양머리 온천', icon: 'hotspring', how: '온천탕과 수건장을 놓아 보세요' },
  portrait: { shop: 'bath', name: '포토존 찰칵', icon: 'photozone', how: '포토존을 놓아 보세요' },
};
// 편의점(self인 가게)
export const SHELF_CAP = 8; // 진열대나 냉장고 하나에 놓이는 물건 수
export const PICK_TIME = 1.5; // 손님이 진열대 앞에서 하나를 고르는 시간(초)
export const EMPTY_WAIT = 8; // 빈 진열대 앞에서 채워지기를 기다려 주는 시간(초)
export const QUEUE_MAX = 4; // 계산대 앞에 서는 줄의 길이
// PC방 운영(pc.js)
export const PC_USE_TIME = 44; // 손님 한 명의 기본 이용 시간(초). 부탁을 기다리는 동안에는 시간이 멈춘다
export const PC_FIRST_TIME = 26; // 처음 배우는 동안에는 짧게 쓰고 가서, 이용료를 받는 것까지 금방 보여 준다
export const PC_REQUEST_TIME = 25; // 부탁을 들어줄 때까지 기다려 주는 시간(초)
export const PC_REQUEST_BONUS = 8; // 부탁을 들어줬을 때 받는 코인
export const PC_BASE_PRICE = 35; // 일반 PC석의 이용료
export const PC_CLEAN_TIP = 2; // 먹고 간 자리를 직접 치웠을 때 받는 코인
export const PC_HEARTS = 2; // 하트를 이만큼 채우고 나가는 손님은 팁을 주고 단골이 된다
export const PC_FIX_TAPS = 3; // 멈춘 컴퓨터를 고칠 때 두드리는 횟수
export const PC_STOCK_MAX = 20;
export const PC_ORDER_N = 5;
export const PC_ORDER_COST = { snack: 10, drink: 12 };
export const PC_FOOD_PULL = 0.55; // 만들어 둔 음식이 있을 때, 아직 안 먹은 손님이 부탁할 차례에 음식을 시킬 확률
// 자리(가구의 pcSeat)마다 이용료에 더하는 코인과, 이용을 마친 손님이 주는 경험치. 부탁을 들어주면 PC_REQUEST_XP를 더 얻고, 음식을 만들 때도 오른다.
export const PC_SEATS = {
  any: { price: 0, xp: 1 }, comfort: { price: 5, xp: 1 }, power: { price: 12, xp: 2 },
  quiet: { price: 8, xp: 2 }, pair: { price: 25, xp: 3 }, premium: { price: 20, xp: 3 },
};
export const PC_REQUEST_XP = 1;
// 손님이 온 까닭. likes: 좋아하는 자리(없으면 아무 데나), time: 이용 시간에 더하는 초, asks: 이용 시간의 어디쯤에서 부탁하는지, wants: 부탁하는 것
export const PC_PURPOSES = {
  quick: { label: '잠깐 들른 손님', likes: null, time: -14, asks: [0.45], wants: ['snack', 'drink', 'fix'] },
  video: { label: '영상 보러 온 손님', likes: 'comfort', time: 6, asks: [0.3, 0.7], wants: ['snack', 'drink', 'headset'] },
  game: { label: '게임하러 온 손님', likes: 'power', time: 0, asks: [0.3, 0.7], wants: ['fix', 'headset', 'snack', 'drink'] },
  work: { label: '작업하러 온 손님', likes: 'quiet', time: 4, asks: [0.3, 0.7], wants: ['drink', 'fix', 'headset'] },
  pair: { label: '둘이 온 손님', likes: 'pair', time: 6, asks: [0.3, 0.7], wants: ['snack', 'drink', 'fix'] },
};
// 프리미엄 PC석은 혼자 온 손님의 까닭을 모두 맞춰 준다.
export const pcSuits = (purpose, kind) => {
  const { likes } = PC_PURPOSES[purpose];
  return !!likes && (kind === likes || (kind === 'premium' && likes !== 'pair'));
};
// 이용하다가 하는 부탁. from: 가져오는 곳(desk 관리 데스크, snack 간식 선반, drink 음료 냉장고, cook 라면 조리기), icons: 말풍선 그림
// snack과 drink는 재고(pcStock)를 하나 쓰고, food는 만들어 둔 음식(stock)을 하나 쓴다. 음식 그림은 시킨 메뉴의 것이고, 까닭과 상관없이 누구나 시킨다.
// fix는 컴퓨터가 멈춘 것이라 가져올 것이 없고, 그 자리를 두드려 고친다.
export const PC_REQUESTS = {
  food: { from: 'cook', icons: [], hint: '손님이 배고파요. 누르면 음식을 가져다줘요' },
  snack: { from: 'snack', icons: ['f_chips', 'f_chocobar', 'f_samgak'], hint: '간식을 찾아요. 손님을 누르면 가져다줘요' },
  drink: { from: 'drink', icons: ['f_coolpis', 'f_bananamilk', 'f_water'], hint: '음료를 찾아요. 손님을 누르면 가져다줘요' },
  headset: { from: 'desk', icons: ['pi_headset'], hint: '헤드셋을 찾아요. 손님을 누르면 가져다줘요' },
  fix: { from: null, icons: ['pi_fix'], hint: '컴퓨터가 멈췄어요! 톡톡 세 번 눌러 고쳐 주세요' },
};
// 목욕탕 운영(bath.js). 시간은 모두 초
export const BATH_WASHERS = ['tub', 'basin', 'spa']; // 씻는 가구(station)
export const BATH_WASH_TIME = 12; // 거품을 내고 헹굴 때까지
export const BATH_SOAK_TIME = 20; // 온천에 몸을 담그는 시간
export const BATH_DRY_TIME = 13; // 드라이룸에서 부푸는 시간
export const BATH_ASK_TIME = 16; // 부탁을 들어줄 때까지 기다려 주는 시간. 못 들어줘도 다음으로 넘어간다
export const BATH_RUBS = [40, 110, 210]; // 거품이 모자, 뿔, 왕관이 될 때까지 문지른 거리(가게의 픽셀)
export const BATH_FOAM_BONUS = 0.04; // 거품이 한 단계 커질 때마다 값에 더하는 비율
export const BATH_WATER_PRICE = 4; // 샴푸 없이 맹물로 씻었을 때의 값
export const BATH_SPA_PRICE = 70; // 온천 손님이 내는 값
export const BATH_MILK_PRICE = 8; // 나가면서 사 가는 바나나 우유
export const BATH_XP = [1, 2, 2, 3]; // 한 마리를 보낼 때 오르는 경험치(거품의 단계마다)
export const BATH_OWN_LOVE = 5; // 우리 친구를 씻기면 오르는 친밀도(하루 한 번)
// 손님 동물이 하는 부탁. from: 가져오는 가구('stove' 샴푸 솥이나 role), icon: 말풍선 그림(샴푸는 그 샴푸의 그림), tip: 들어주면 바로 받는 비율(그 손님이 내는 값의)
export const BATH_REQUESTS = {
  duck: { from: 'duck', icon: 'i_duck', tip: 0.06, hint: '물이 무섭대요. 누르면 고무 오리를 띄워 줘요' },
  soap: { from: 'stove', icon: null, tip: 0, hint: '말풍선이 뜬 손님을 누르면 샴푸를 줘요' },
  towel: { from: 'towel', icon: 'i_towel', tip: 0, hint: '누르면 수건을 씌워 줘요' },
  catch: { from: null, icon: 'pi_fix', tip: 0.12, hint: '고양이가 도망쳤어요! 눌러서 잡아 주세요' },
  door: { from: null, icon: 'i_fluff', tip: 0, hint: '다 말랐어요! 드라이룸을 누르면 문이 열려요' },
  brush: { from: null, icon: 'i_comb', tip: 0.1, hint: '누르면 엉킨 털을 빗겨 줘요' },
  ribbon: { from: null, icon: 'i_bow', tip: 0.1, hint: '누르면 리본을 달아 줘요' },
  photo: { from: null, icon: 'i_oneshot', tip: 0.12, hint: '누르면 사진을 찍어 줘요' },
};
// 손님 한 명이 들르는 진열대 수: [진열대·냉장고 수, 들르는 곳]. 들르는 곳마다 하나씩 담는다.
export const BASKET_STOPS = [[0, 1], [3, 2], [6, 3]];
export const basketStops = fixtures => BASKET_STOPS.reduce((n, [need, stops]) => (fixtures >= need ? stops : n), 1);
// 묶음 덤: 바구니에 서로 다른 것이 이만큼 들어 있으면 값에 곱한다(1가지, 2가지, 3가지 이상).
export const BUNDLE_BONUS = [1, 1, 1.1, 1.2];
export const bundleBonus = kinds => BUNDLE_BONUS[Math.min(kinds, BUNDLE_BONUS.length - 1)];
export const keepOf = recipe => recipe.keep || 'shelf';
// 메뉴·가구·바닥·벽지가 딸린 가게
export const shopOf = item => item.shop || FIRST_SHOP;
export const SHOP_NAME_MAX = 12;
// 가게마다 파는 메뉴
export const SHOP_RECIPES = Object.fromEntries(Object.keys(SHOP_TYPES).map(type => [type, RECIPES.filter(r => shopOf(r) === type)]));
// 그 가게에서 본 가구 정보. 요리 기구(stove)만 가게마다 이름과 그림이 다르다.
const MAKERS = Object.fromEntries(Object.entries(SHOP_TYPES).map(([type, shop]) => [type, { ...FURN.stove, ...shop.maker }]));
export const furnIn = (shopType, id) => (id === 'stove' ? MAKERS[shopType] : FURN[id]);
// 제 몫이 있는 가구(만드는 기구, 손님 자리, 진열대 같은 것)가 그 가게에서 일을 하는지. 다른 가게에 놓으면 장식일 뿐이다(false).
// 어디에 놓든 꾸미기만 하는 가구면 null.
export function worksIn(shopType, id) {
  const f = FURN[id], shop = SHOP_TYPES[shopType];
  if (id === 'stove') return true;
  if (f.station) return !!shop.bath;
  if (shop.bath && restsOf(id)) return true;
  if (f.role) return !!shop.roles?.includes(f.role) || (f.shop ? false : null); // 어느 가게 것도 아닌 가구(턴테이블)는 다른 가게에서 그냥 장식이다
  if (f.sits || f.table) return !shop.stand && !shop.pc && !shop.bath;
  if (f.rack || f.show || f.fit) return !!shop.display;
  if (f.goods || f.till) return !!shop.self;
  if (f.pcSeat || f.pcDesk || f.pcService) return !!shop.pc;
  return null;
}

// 목욕탕에서 그 가구에 앉아 기다릴 수 있는 주인의 수
export const restsOf = id => FURN[id].rest || (FURN[id].sits ? 1 : 0);
// 고르면 나오는 설명. 의자는 목욕탕에서 하는 일이 다르고(다른 가게에서는 테이블 옆에 붙여야 자리가 된다), 긴 의자와 안락의자는 제 가게가 아니면 보통 의자다.
export const noteOf = (shopType, id) => (SHOP_TYPES[shopType].bath && restsOf(id) ? `주인이 앉아서 기다리는 자리예요${restsOf(id) > 1 ? `. ${restsOf(id)}명이 앉아요` : ''}`
  : FURN[id].sits && FURN[id].shop && FURN[id].shop !== shopType ? '테이블 옆에 붙이면 손님이 앉아요' : FURN[id].note);

// 처음 가게의 크기와 문 자리(왼쪽에서 0부터 센 칸)
export const START_ROWS = 6;
export const START_COLS = 8;
export const START_DOOR = 6;
// 위아래로 넓히기: 현재 줄 수 → 다음 줄을 여는 조건
export const EXPANSIONS = {
  6: { lv: 2, price: 200 },
  7: { lv: 3, price: 500 },
  8: { lv: 5, price: 1200 },
  9: { lv: 7, price: 3000 },
  10: { lv: 9, price: 7000 },
};
// 옆으로 넓히기: 현재 칸 수 → 다음 칸을 여는 조건. 가게 전체가 폰 화면에 한 번에 들어오도록 두 칸까지만 늘린다.
export const WIDENINGS = {
  8: { lv: 6, price: 2500 },
  9: { lv: 10, price: 8000 },
};
export const EXPAND_DIRS = { up: '위로', down: '아래로', left: '왼쪽으로', right: '오른쪽으로' };

// 누적 경험치 기준. LEVEL_XP[i] 이상이면 레벨 i+1. 메뉴·가구·넓히기는 이 표의 마지막 레벨(TOP_LEVEL)까지에서 다 열린다.
export const LEVEL_XP = [0, 20, 60, 140, 280, 500, 850, 1400, 2200, 3400, 5200, 8000];
export const TOP_LEVEL = LEVEL_XP.length;
export const levelReward = lv => 50 * lv; // 레벨이 오르면 받는 코인
// 그 뒤로도 레벨은 끝없이 오른다(2026-11-16 사용자). 새로 열리는 것은 없고 레벨 선물만 받는다.
// TOP_LEVEL 다음 레벨은 LATER_XP만큼, 그다음부터는 레벨마다 LATER_STEP씩 더 모아야 오른다(하루 30분쯤이면 3~4일에 한 레벨).
export const LATER_XP = 3000;
export const LATER_STEP = 300;
// lv 레벨이 되는 데 필요한 누적 경험치
export const levelXp = lv => {
  if (lv <= TOP_LEVEL) return LEVEL_XP[lv - 1];
  const k = lv - TOP_LEVEL;
  return LEVEL_XP[TOP_LEVEL - 1] + LATER_XP * k + LATER_STEP * k * (k - 1) / 2;
};

export const levelOf = xp => {
  let lv = 1;
  while (xp >= levelXp(lv + 1)) lv++;
  return lv;
};

export const stoveLimit = lv => {
  let n = 1;
  for (const [need, count] of STOVE_LIMITS) if (lv >= need) n = count;
  return n;
};

export const fmtTime = sec => {
  sec = Math.max(0, Math.ceil(sec));
  if (sec < 60) return `${sec}초`;
  if (sec < 3600) return sec % 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec / 60}분`;
  const m = Math.floor((sec % 3600) / 60);
  return m ? `${Math.floor(sec / 3600)}시간 ${m}분` : `${Math.floor(sec / 3600)}시간`;
};
