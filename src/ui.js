// 캔버스 밖의 화면: 위쪽 정보, 아래 버튼, 알림, 올라오는 창의 틀, 첫 화면, 게임에서 일어난 일을 알리는 글과 소리.
// 창의 내용은 저마다 다른 파일에 있다: ui-cook.js 요리, ui-shop.js 우리 가게와 설정, ui-guests.js 손님 도감, ui-level.js 레벨, ui-alley.js 골목, ui-edit.js 꾸미기 등.
import { G, on, level, hint, josa, shopOfType, save, startGame, shopNo, doneIn, openError, nextNews, readNews } from './game.js';
import {
  PETS, BONDS, TRICKS, SHOP_TYPES, TINTS, GUEST_TINTS, levelXp, levelOf, shopWords, BATH_OWN_LOVE, THEMES, THEME_STAMPS, GUEST_BOOK_MAX, SCENES, SCENE_STAMPS,
} from './data.js';
import { $, setText, setSrc } from './dom.js';
import { sfx, noise, counting, voice, typing, bathSound, cafeSound, clothesSound } from './sfx.js';
import { syncMusic, playRequest } from './music.js';
import { createEditUI } from './ui-edit.js';
import { createPetUI } from './ui-pet.js';
import { createMenuUI } from './ui-menu.js';
import { createVisitUI } from './ui-visit.js';
import { createPhotoUI } from './ui-photo.js';
import { createDailyUI } from './ui-daily.js';
import { createAlleyUI } from './ui-alley.js';
import { createCookUI } from './ui-cook.js';
import { createShopUI } from './ui-shop.js';
import { createGuestUI } from './ui-guests.js';
import { createLevelUI } from './ui-level.js';
import { PC_STOCK_NAMES } from './ui-pc.js';
import { createAlbumUI } from './ui-album.js';
import { createChooser } from './ui-choose.js';
import { COUNT_STEP } from './care.js';
import { goalText, weeklyText } from './daily.js';
import { endPlay, playHint } from './play.js';

export function initUI({ atlas, renderer }) {
  const icons = {};
  const icon = name => (icons[name] ||= atlas[name].toDataURL());
  const subject = name => josa(name || '손님', '이', '가');
  const number = n => Number(n).toLocaleString('ko-KR');
  const coin = n => `<span class="coin"><img class="px" src="${icon('coin')}" alt="코인">${number(n)}</span>`;
  const petFace = pet => renderer.petURL(pet.species, pet.wear, true);

  $('coinIcon').src = icon('coin');
  const navIcons = { edit: 'hammer', alley: 'nav_alley', daily: 'stamp' }; // 만들기 버튼의 그림과 글(요리, 만들기)은 가게마다 달라서 refresh가 넣는다
  for (const [nav, name] of Object.entries(navIcons)) document.querySelector(`[data-nav="${nav}"] img`).src = icon(name);
  const cookIcon = document.querySelector('[data-nav="cook"] img'), cookLabel = document.querySelector('[data-nav="cook"] span');

  // ── 알림 ──
  // toast: 바로 보여 주고 앞의 것을 덮는다. news: 좋은 소식(단계가 오름, 주문을 끝냄)이라 겹쳐도 하나씩 차례로 보여 준다(refresh가 차례를 본다).
  // go: 누르면 열리는 창 [이름, 여는 함수]. 꼭 읽어야 하는 창(hold)이 떠 있는 동안에는 소식을 미뤄 둔다.
  const GO_MS = 400; // 가게를 누르던 손가락에 방금 뜬 소식의 창이 열리지 않게, 이만큼 지난 뒤부터 눌린다
  let toastTimer = 0, goTimer = 0, shown = null; // shown: 지금 떠 있는 것 [글, 보여 줄 시간, go]
  const newsQueue = [];
  function hideToast() {
    clearTimeout(toastTimer);
    clearTimeout(goTimer);
    $('toast').classList.remove('show', 'go');
    shown = null;
  }
  function show(msg, ms, go = null) {
    hideToast();
    const el = $('toast');
    el.textContent = msg;
    if (go) {
      el.append(Object.assign(document.createElement('small'), { textContent: `눌러서 ${go[0]} 보기` }));
      goTimer = setTimeout(() => el.classList.add('go'), GO_MS);
    }
    shown = [msg, ms, go];
    el.classList.add('show');
    toastTimer = setTimeout(hideToast, ms);
  }
  const toast = (msg, ms = 1800) => show(msg, ms);
  function news(msg, go = null) { newsQueue.push([msg, 2600, go]); tellNews(); }
  function tellNews() { if (newsQueue.length && !shown && !held) show(...newsQueue.shift()); }
  $('toast').addEventListener('click', () => {
    const [, open] = shown?.[2] || [];
    if (!open) return;
    hideToast();
    sfx('tap');
    open();
  });

  // ── 올라오는 창 ──
  let sheetLive = null; // 창이 열려 있는 동안 주기적으로 부르는 갱신 함수
  let actions = {};
  // 꼭 읽어야 하는 창(hold): 바깥을 눌러도 닫히지 않고, 뜬 직후 잠깐은 창 안의 단추도 안 먹는다.
  // 다른 것을 연달아 누르던 손가락이 창을 읽기도 전에 닫아 버리지 않게 하려는 것이다.
  const HOLD_MS = 800;
  let held = false, armTimer = 0;
  let sheetReturnFocus = null;
  // opts: live(주기 갱신), actions(data-act → 함수), keepScroll(같은 창을 다시 그릴 때 스크롤 유지), hold(위 설명)
  function openSheet(title, html, opts = {}) {
    const opening = $('sheetWrap').hidden;
    if (opening) {
      const active = document.activeElement;
      sheetReturnFocus = active instanceof HTMLElement ? active : null;
    }
    $('sheetTitle').textContent = title;
    const body = $('sheetBody');
    const top = opts.keepScroll ? body.scrollTop : 0;
    body.innerHTML = html;
    actions = opts.actions || {};
    sheetLive = opts.live || null;
    held = !!opts.hold;
    if (held && shown?.[2]) { newsQueue.unshift(shown); hideToast(); }
    clearTimeout(armTimer);
    $('sheet').classList.toggle('arming', held);
    if (held) armTimer = setTimeout(() => $('sheet').classList.remove('arming'), HOLD_MS);
    $('sheetWrap').hidden = false;
    body.scrollTop = top; // 창이 보이는 상태에서만 먹힌다
    if (opening) $('sheetClose').focus({ preventScroll: true });
    sheetLive?.();
  }
  function closeSheet() {
    const returnFocus = sheetReturnFocus;
    sheetReturnFocus = null;
    $('sheetWrap').hidden = true;
    $('sheetBody').innerHTML = '';
    sheetLive = null;
    actions = {};
    held = false;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }
  const sheetOpen = () => !$('sheetWrap').hidden;
  $('sheetClose').addEventListener('click', () => { sfx('tap'); closeSheet(); });
  $('sheetWrap').addEventListener('click', e => { if (e.target === $('sheetWrap') && !held) closeSheet(); });
  $('sheetBody').addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) actions[el.dataset.act]?.(el);
  });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!sheetOpen()) chooser.close(); else if (!held) closeSheet(); });

  const kit = { atlas, icon, coin, number, toast, news, openSheet, closeSheet, renderer, refresh };
  const petUI = createPetUI({ ...kit, openFurniture: () => editUI.open('theme') });
  const menuUI = createMenuUI(kit);
  const visitUI = createVisitUI({ ...kit, closeEdit: () => { if (G.edit) editUI.close(); } });
  const photoUI = createPhotoUI({ ...kit, onChange: () => editUI.render() });
  const editUI = createEditUI({ ...kit, openPhoto: () => photoUI.open() });
  const dailyUI = createDailyUI(kit);
  const albumUI = createAlbumUI(kit);
  const guestUI = createGuestUI(kit);
  const levelUI = createLevelUI(kit);
  const cookUI = createCookUI({ ...kit, openEditor: menuUI.openEditor });
  const shopUI = createShopUI({ ...kit, albumUI, guestUI });
  const alleyUI = createAlleyUI({ ...kit, openVisit: visitUI.openNeighbors, sendInvite: visitUI.invite });
  const chooser = createChooser(kit);

  // 안드로이드 뒤로 가기 버튼: 열린 것부터 하나씩 닫는다. 닫을 게 없으면 false.
  function back() {
    if (sheetOpen()) { closeSheet(); return true; }
    if (chooser.close() != null) return true;
    if (G.edit) { if (!editUI.back()) editUI.close(); return true; }
    if (G.world.play) { endPlay(); refresh(); return true; }
    if (G.visit) { $('visitLeave').click(); return true; }
    return false;
  }

  // ── 레벨 업 ──
  // 축하 창은 하나씩, 다른 창이나 꾸미기·구경이 끝난 뒤에 띄운다(refresh가 차례를 본다). 그동안 오른 레벨은 levelUps에 모아 둔다.
  const levelUps = [];
  function showLevelUp(info) {
    sfx('level');
    levelUps.push(info);
    if (sheetOpen() || G.edit) toast(`레벨 ${info.lv}! 코인 ${number(info.reward)}개를 받았어요`);
    else nextLevelUp();
  }
  function nextLevelUp() {
    if (levelUps.length && !sheetOpen() && !G.edit && !G.visit && !G.world.play) levelUI.celebrate(levelUps.shift());
  }

  // ── 새 소식 ── 예전 버전에서 키우던 가게에 무엇이 달라졌는지 버전마다 한 번만 알려 준다(game.js의 NEWS). [제목, [[그림, 글], …]]
  const NOTICES = {
    bunsik: () => ['분식이 새로워졌어요', [
      ['i_water', `1호점 분식에 정수기를 ${G.state.inv.waterer > 0 ? '넣어 뒀어요. 꾸미기의 보관함에 있어요' : '놓아 뒀어요'}. 매워하는 손님을 누르면 물을 가져다줘요`],
      ['longstool', '새 가구를 놓을 때마다 새로운 손님이 와요. 긴 의자, 어묵 통, 벽걸이 TV, 포장 선반을 찾아보세요'],
      ['f_cheesetteok', '소스와 맵기와 토핑을 골라 나만의 떡볶이를 만들 수 있어요'],
      ['i_oneshot', '처음 보는 장면은 사진으로 남고 도장도 받아요. 가게 이름을 누르면 장면 앨범이 있어요'],
      ...(G.state.notice.look.length ? [['hammer', `벽지와 바닥을 안 바꾼 ${josa(G.state.notice.look.map(type => SHOP_TYPES[type].name).join(', '), '은', '는')} 그 가게다운 모습으로 바꿔 뒀어요`]] : []),
    ]],
    bath: () => {
      const { after, lv, price } = SHOP_TYPES.bath.opens, pc = shopOfType(after), ready = pc && levelOf(pc.xp) >= lv;
      return [`${shopNo('bath')}호점 목욕탕이 생겼어요`, [
        ['bathtub', '흙투성이 손님을 욕조에서 씻겨요. 거품은 손가락으로 문지르면 왕관이 돼요'],
        ['dryroom', '드라이룸에서 말리면 털이 뽀송하게 부풀어요'],
        ['heart', `우리 친구도 하루 한 번 씻길 수 있어요. 친밀도가 ${BATH_OWN_LOVE} 올라요`],
        ['nav_alley', `${ready ? '이제' : `${SHOP_TYPES[after].name} 레벨이 ${lv}가 되면`} 골목에서 열 수 있어요. 개업 비용은 ${number(price)}코인이에요`],
      ]];
    },
    town: () => ['골목과 손님이 새로워졌어요', [
      ['nav_alley', "아래의 '놀러가기'가 '골목'이 됐어요. 여섯 가게가 한눈에 보이고, 친구 가게 놀러 가기도 그 안에 있어요"],
      ['cust5_b', '손님이 저마다 다른 열두 명이 됐어요. 도감의 이름과 만난 횟수는 그대로이고, 얼굴은 이름에 맞춰 바뀌었어요'],
      ['f_tteok', '요리 창에서 손님이 찾는 메뉴와 떨어진 메뉴가 바로 보여요'],
      ['gift_s', '친구가 물어 온 선물은 입에 물고 있어요. 친구를 누르면 받아요'],
    ]],
    cafe: () => ['카페가 새로워졌어요', [
      [`face_${G.state.pets[0]?.species || 'schnauzer'}`, '손님이 우리 친구를 찾아요. 말풍선을 누르면 달려가서 곁에 앉아요'],
      ['i_coffee', '커피 말풍선을 꾹 누르고 있으면 라테에 그림이 그려져요. 끝까지 누르면 우리 친구 얼굴이 나와요'],
      ['petboard', `직원 소개판을 ${G.state.inv.petboard > 0 ? '보관함에 넣어 뒀어요. 꾸미기에서 놓으면' : '카페에 놓아 뒀어요.'} 친구들의 얼굴이 차례로 나와요`],
      ['armchair', '안락의자, 콘센트 조명, 케이크 진열장, 3단 케이크 탑을 놓으면 새로운 손님이 와요'],
      ['i_mydrink', '컵과 음료와 얹을 것을 골라 나만의 음료를 만들 수 있어요'],
    ]],
    clothes: () => ['옷가게가 새로워졌어요', [
      ['i_wow', '손님이 새 옷을 모양 그대로 입고 어울리는지 물어봐요. 말풍선을 누르면 박수가 나와요'],
      ['i_pick', '색을 못 고르는 손님을 누르면 세 가지로 입어 본 모습이 나와요. 좋아하는 색을 맞히면 도감에 적혀요'],
      ['petrack', `강아지 옷걸이를 ${(shopOfType('clothes') || G.state).items.some(it => it.type === 'petrack') ? '옷가게에 놓아 뒀어요' : '보관함에 넣어 뒀어요'}. 강아지와 온 손님이 똑같은 옷을 찾아요`],
      ['wraptable', '포장대, 수선대, 벨벳 소파를 놓으면 새로운 손님이 와요. 런웨이 카펫을 깔면 우리 친구가 패션쇼를 해요'],
      ['f_tshirt', '모양과 색과 그림을 골라 나만의 옷을 만들고, 우리 친구에게도 입힐 수 있어요'],
    ]],
  };
  function showNotice() {
    const what = nextNews();
    if (!what || sheetOpen() || G.edit || G.visit || G.world.play) return;
    const [title, lines] = NOTICES[what]();
    openSheet(title, `<div class="stack">
        <ul class="list">${lines.map(([img, text]) => `<li><img class="px" src="${icon(img)}" alt=""><span>${text}</span></li>`).join('')}</ul>
        <button type="button" class="btn primary big" data-act="ok">좋아요</button>
      </div>`, { hold: true, actions: { ok() { readNews(); save(); closeSheet(); } } });
  }

  // ── 위쪽 정보 ──
  function refresh() {
    const s = G.state, lv = level();
    // 친구와 노는 동안에는 아래 단추 대신 안내와 '그만 놀기'를 보여 준다.
    const play = G.world.play;
    $('playBar').hidden = !play;
    if (play) setText($('playText'), playHint());
    if (!G.edit && !G.visit) $('bar').hidden = !!play;
    setText($('shopName'), s.shopName);
    setText($('coinNum'), number(s.coins));
    // 구경 중에는 남의 가게라서 코인과 설정을 가린다.
    $('coinBox').hidden = !!G.visit;
    $('shopBtn').disabled = !!G.visit;
    setText($('lvNum'), `Lv ${lv}`);
    const lo = levelXp(lv), hi = levelXp(lv + 1);
    $('xpFill').style.width = `${Math.max(0, Math.min(100, Math.round(((s.xp - lo) / (hi - lo)) * 100)))}%`;
    const first = s.pets[0];
    if (first) {
      setText($('petLabel'), s.pets.length > 1 ? '친구들' : first.name);
      setSrc($('petIcon'), petFace(first));
      setSrc($('shopIcon'), petFace(first));
    }
    setSrc(cookIcon, icon(SHOP_TYPES[s.type].navIcon || SHOP_TYPES[s.type].icon));
    setText(cookLabel, SHOP_TYPES[s.type].make);
    setText($('dailyLabel'), dailyUI.label());
    // 다른 가게에 다 된 것이 있거나 새 가게를 열 수 있으면 골목 단추에 점을 찍는다
    $('alleyDot').hidden = !s.others.some(shop => SHOP_TYPES[shop.type] && doneIn(shop)) && !Object.keys(SHOP_TYPES).some(type => openError(type) === null);
    chooser.refresh();
    const h = s.started && !play ? hint() : '';
    $('hint').hidden = !h;
    setText($('hint'), h);
    sheetLive?.();
    if (s.started) showNotice();
    nextLevelUp();
    tellNews();
  }

  // ── 아래 버튼 ──
  $('bar').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-nav]');
    if (!btn) return;
    sfx('tap');
    ({ cook: cookUI.open, edit: () => editUI.open(), pet: () => petUI.openPets(), alley: alleyUI.open, daily: () => dailyUI.openDaily() })[btn.dataset.nav]();
  });
  $('shopBtn').addEventListener('click', () => { sfx('tap'); shopUI.open(); });
  $('levelBtn').addEventListener('click', () => { sfx('tap'); levelUI.openLevel(); });

  // ── 첫 화면: 가게 이름, 함께할 친구 ──
  const intro = $('intro');
  let introSpecies = Object.keys(PETS)[0];
  function renderIntro() {
    $('introPets').innerHTML = Object.entries(PETS).map(([id, p]) =>
      `<button type="button" class="card ${id === introSpecies ? 'on' : ''}" role="radio" aria-checked="${id === introSpecies}" data-id="${id}">
        <img class="px" src="${renderer.petURL(id)}" alt=""><b>${p.name}</b></button>`).join('');
    $('introPet').src = renderer.petURL(introSpecies, {}, true);
    $('introPetName').placeholder = PETS[introSpecies].nick;
  }
  $('introPets').addEventListener('click', ev => {
    const el = ev.target.closest('[data-id]');
    if (!el) return;
    introSpecies = el.dataset.id;
    renderIntro();
  });
  intro.hidden = G.state.started;
  if (!G.state.started) renderIntro();
  intro.addEventListener('submit', ev => {
    ev.preventDefault();
    startGame({
      shopName: $('introShop').value.trim() || $('introShop').placeholder,
      petName: $('introPetName').value.trim() || $('introPetName').placeholder,
      species: introSpecies,
    });
    intro.hidden = true;
    sfx('level');
    syncMusic();
    refresh();
  });

  on('toast', msg => { toast(msg); sfx('err'); });
  on('note', msg => { toast(msg, 3000); sfx('tap'); }); // 가게의 가구를 눌렀을 때 하는 일을 알려 준다
  on('sale', () => sfx('coin'));
  on('serve', () => { sfx('serve'); refresh(); });
  on('pcSit', () => { sfx('place'); refresh(); });
  on('pcAsk', () => sfx('ask'));
  on('pcTap', () => sfx('land'));
  on('pcHelp', c => { sfx(c.request === 'fix' ? 'done' : 'serve'); refresh(); });
  on('pcClean', ({ byHand }) => { if (byHand) sfx('clean'); refresh(); });
  on('pcType', typing);
  on('pcStock', ({ kind, n, cost }) => { sfx('place'); toast(`${PC_STOCK_NAMES[kind]} ${n}개를 채웠어요 (${cost}코인)`); refresh(); });
  // 손님의 사정(care.js)
  on('ask', () => sfx('ask'));
  on('fire', ({ again }) => noise(again ? 'puff' : 'fire'));
  on('slurp', () => noise('slurp'));
  on('sizzle', () => noise('sizzle'));
  const NOISY = ['coffee', 'half', 'taste', 'song', 'pet', 'wow', 'wrap', 'mend']; // 저마다 제 소리가 있는 부탁
  on('help', ({ request, sticks }) => { if (request === 'bill') counting(sticks, COUNT_STEP); else if (!NOISY.includes(request)) sfx('serve'); refresh(); });
  // 카페(cafe.js)
  on('cafe', cafeSound);
  on('song', playRequest);
  on('call', pet => voice(pet.species));
  on('cuddle', pet => { if (PETS[pet.species].cat) noise('purr'); else sfx('serve'); });
  // 옷가게(clothes.js)
  on('clothes', clothesSound);
  on('favorite', ({ look, name }) => { sfx('done'); news(`${josa(name, '이', '가')} 좋아하는 색은 ${TINTS[GUEST_TINTS[look]][0]}! 도감에 적었어요`, ['도감', () => guestUI.open(look)]); });
  // 목욕탕(bath.js)
  on('bath', what => bathSound(what));
  on('bathAsk', () => sfx('ask'));
  on('bathHelp', ({ kind }) => { if (kind === 'catch') sfx('land'); else if (kind !== 'door') sfx('serve'); refresh(); });
  on('bathFoam', n => sfx(`foam${n}`));
  on('bathOwn', pet => { voice(pet.species, true); news(`${josa(pet.name, '이', '가')} 뽀송뽀송해졌어요! 친밀도가 ${BATH_OWN_LOVE} 올랐어요`); });
  on('bathLesson', () => news('첫 손님을 뽀송하게 씻겼어요! 우리 친구도 친구 창에서 씻겨 보세요'));
  on('scene', id => { sfx('snap'); news(`새 장면을 찍었어요: ${SCENES[id].name.replace('!', '')}! 도장 ${SCENE_STAMPS}개를 받았어요`, ['앨범', albumUI.open]); });
  on('enter', () => sfx('bell'));
  // 다시 온 손님은 별, 말풍선, 떠오르는 코인으로 보인다. 글로는 그 가게에 처음 다시 온 손님일 때만 알려 준다.
  on('specialRequest', ({ first, incoming, guest, bonus }) => {
    if (!first) return;
    toast(incoming ? `${subject(guest)} 다시 왔어요! 별이 붙은 손님의 부탁을 들어주면 코인을 더 받아요` : `부탁을 들어줘서 코인 ${number(bonus)}개를 더 받았어요`);
  });
  on('theme', theme => { sfx('level'); news(`${THEMES[theme]} 테마를 완성했어요! 도장 ${THEME_STAMPS}개를 받았어요`); });
  on('miss', () => sfx('miss'));
  on('sell', ({ name, coins }) => { sfx('coin'); toast(`${josa(name, '을', '를')} 팔아서 코인 ${number(coins)}개를 받았어요`); });
  on('collect', r => { sfx('done'); toast(`${r.name} ${r.n}${josa(SHOP_TYPES[G.state.type].unit, '을', '를')} ${shopWords(G.state.type).stocked}`); });
  on('manager', ({ pet, n, coins }) => { sfx('coin'); news(`점장 ${josa(pet.name, '이', '가')} 그동안 ${number(n)}번 팔아서 코인 ${number(coins)}개를 벌어 놨어요`); });
  // 단골: 열 명마다 받는 감사 선물과 첫 단골만 알린다(한 명마다 알리면 너무 잦다).
  on('regular', ({ n, gift }) => {
    if (gift) { sfx('level'); news(`단골이 ${n}명이 됐어요! 감사 선물로 코인 ${number(gift)}개를 받았어요`); }
    else if (n === 1) news(`첫 단골이 생겼어요! ${SHOP_TYPES[G.state.type].bath ? '거품을 왕관까지 키우고 부탁을 다 들어주면' : '하트를 다 채운 손님은'} 단골이 돼요`);
  });
  // 손님 도감: 단계가 올라 도장을 받을 때와, 첫 손님이 적혔을 때, 다 채웠을 때만 알린다(met: 그 가게 도감의 손님 수).
  on('guest', ({ entry, stage, reward, met }) => {
    const book = ['도감', () => guestUI.open(entry.look)];
    if (reward) {
      sfx('level');
      news(`${subject(entry.name)} ${josa(stage, '이', '가')} 됐어요! 도장 ${reward}개를 받았어요`, book);
    } else if (entry.visits === 1 && met === 1) news(`${subject(entry.name)} 손님 도감에 적혔어요`, book);
    else if (entry.visits === 1 && met === GUEST_BOOK_MAX) news(`손님 도감에 ${met}명이 다 모였어요!`, book);
  });
  on('pet', pet => voice(pet.species));
  // 간식: 먼저 먹는 소리가 나고, 다 먹으면(cheer) 그 종의 목소리로 운다.
  on('feed', ({ pet, fav }) => {
    sfx('eat');
    toast(fav ? `${josa(pet.name, '이', '가')} 제일 좋아하는 간식이에요!` : `${josa(pet.name, '이', '가')} 맛있게 먹었어요`);
  });
  on('cheer', ({ pet, fav }) => voice(pet.species, fav));
  // 놀기와 재주(play.js)
  on('play', ({ step, pet, trick, learned, last }) => {
    if (step === 'throw' || step === 'land' || step === 'cue') sfx(step);
    else if (step === 'catch' || step === 'show') sfx('place');
    else if (step === 'early') { toast('조금 일러요. 느낌표가 뜨면 눌러 주세요'); sfx('err'); }
    else if (step === 'late') toast('앗, 놓쳤어요. 다시 해 봐요');
    else if (step === 'done') {
      voice(pet.species);
      if (last) news(`${josa(pet.name, '과', '와')} 실컷 놀았어요! 친밀도는 내일 다시 올라요`);
    } else if (step === 'good') {
      sfx(learned ? 'level' : 'done');
      voice(pet.species);
      if (learned) news(`${josa(pet.name, '이', '가')} '${TRICKS[trick].name}'${josa(TRICKS[trick].name, '을', '를').slice(TRICKS[trick].name.length)} 배웠어요! 가게에서 손님에게 보여 줄 거예요`);
    }
    refresh();
  });
  on('gift', ({ pet, coins }) => { sfx('coin'); toast(`${josa(pet.name, '이', '가')} 선물을 물어 왔어요! 코인 ${coins}개`); });
  on('bond', ({ pet, stage }) => {
    sfx('level');
    news(`${josa(pet.name, '과', '와')} '${BONDS[stage].name}' 사이가 됐어요! 이제 ${BONDS[stage].perk}`, ['친구', () => petUI.openPets(pet.id)]);
  });
  const orders = ['주문', () => dailyUI.openDaily()];
  on('daily', ({ goal, all }) => {
    sfx('done');
    news(all ? `오늘의 주문을 다 끝냈어요! 도장 2개를 받았어요` : `주문 완료: ${goalText(goal)}. 도장 1개를 받았어요`, orders);
  });
  on('weekly', ({ goal }) => {
    sfx('done');
    news(`이번 주 목표 완료: ${weeklyText(goal)}. 도장 1개를 받았어요`, orders);
  });
  on('place', () => sfx('furniture'));
  on('levelup', showLevelUp);
  on('custom', id => { delete icons[`custom_${id}`]; });

  refresh();
  return {
    refresh, play: petUI.play, renderEdit: editUI.render, openCook: cookUI.open, openDisplay: cookUI.openDisplay, toast, back, openAlley: alleyUI.open, chooser,
    handleInvite: visitUI.handleInvite, syncShop: visitUI.syncShop, openPhoto: photoUI.open,
  };
}
