// 동물 친구 창. 세 칸으로 나뉜다: 놀기(쓰다듬기, 공·낚싯대, 재주, 간식), 옷장, 정보(친밀도, 점장, 이름과 모습). 새 친구도 여기서 데려온다.
import {
  G, bestLevel, petById, petPet, feed, fedToday, wear, sellWear, renamePet, setSpecies, adopt, adoptSlot, save,
  setPost, isHere, shopOfType, shopNo, josa, madeClothes,
} from './game.js';
import { wearOf } from './mix.js';
import { startPlay, endPlay, performTrick, toyOf, learned, playedToday, trainedToday } from './play.js';
import { bathOwn, washedToday } from './bath.js';
import {
  PETS, PET_NAME_MAX, WEAR, WEAR_SLOTS, SEASONS, BONDS, TREATS, TREATS_PER_DAY, SHOP_TYPES, TRICKS, PLAY_LOVE, PLAYS_PER_DAY, TRAINS_PER_DAY,
  BATH_OWN_LOVE, bondOf, onSale, sellPrice,
} from './data.js';
import { $, esc, setHTML } from './dom.js';
import { sfx } from './sfx.js';

const TABS = { play: '놀기', closet: '옷장', info: '정보' };
const TOY_NAME = { ball: '공 던지기', wand: '낚싯대 놀이' };

export function createPetUI({ icon, coin, toast, openSheet, closeSheet, renderer, refresh, openFurniture }) {
  let current = null; // 지금 보고 있는 친구 id
  let tab = 'play';
  let slot = 'hat'; // 옷장에서 보고 있는 칸. 'sell'이면 옷 팔기
  // 코인이 드는 일은 같은 것을 한 번 더 눌러야 한다. 한 번 눌러 둔 것: { kind: 'wear' | 'treat' | 'sell', id }
  let sure = null;
  const isSure = (kind, id) => sure?.kind === kind && sure.id === id;

  const cards = html => `<div class="cards">${html}</div>`;
  const speciesCards = (picked, worn) => cards(Object.entries(PETS).map(([id, p]) =>
    `<button type="button" class="card ${id === picked ? 'on' : ''}" data-act="species" data-id="${id}">
      <img class="px" src="${renderer.petURL(id, worn)}" alt=""><b>${p.name}</b></button>`).join(''));

  // 목욕탕을 열었으면 우리 친구도 하루 한 번 씻길 수 있다(bath.js).
  function washHTML(pet) {
    if (!shopOfType('bath')) return '';
    const clean = washedToday(pet), here = SHOP_TYPES[G.state.type].bath;
    return `<h3 class="sheet-section-title">목욕 <small class="muted">${clean ? '오늘은 씻었어요' : '하루 한 번'}</small></h3>
      ${here && !clean ? '<button type="button" class="btn big" data-act="wash">씻기기</button>' : ''}
      <p class="muted">${clean ? '털이 뽀송뽀송해요. 내일 또 씻겨 주세요.' : `${here ? '욕조에서 씻기고 드라이룸에서 말려요' : `${shopNo('bath')}호점 목욕탕에 데려가면 씻길 수 있어요`}. 친밀도가 ${BATH_OWN_LOVE} 올라요.`}</p>`;
  }

  // ── 놀기 ──
  function playHTML(pet) {
    const toy = toyOf(pet), stage = bondOf(pet.love), left = PLAYS_PER_DAY - playedToday(pet), train = TRAINS_PER_DAY - trainedToday(pet);
    const fed = fedToday(pet), full = fed >= TREATS_PER_DAY;
    const tricks = Object.entries(TRICKS).map(([id, t]) => {
      const n = Math.min(t.need, pet.tricks?.[id] || 0), done = learned(pet, id), locked = stage < t.bond;
      const sub = locked ? `'${BONDS[t.bond].name}' 사이가 되면 가르칠 수 있어요` : done ? '배웠어요!' : `연습 ${n}/${t.need}`;
      const action = locked ? '' : done ? `<button type="button" class="btn" data-act="show" data-id="${id}">해 보기</button>`
        : `<button type="button" class="btn" data-act="train" data-id="${id}" ${train > 0 ? '' : 'disabled'}>가르치기</button>`;
      return `<div class="row trick ${locked ? 'locked' : ''}"><span class="meta"><b>${t.name}</b><small>${sub}</small>
        ${locked || done ? '' : `<span class="xpbar"><i style="width:${Math.round((n / t.need) * 100)}%"></i></span>`}</span>${action}</div>`;
    }).join('');
    const treats = Object.entries(TREATS).map(([id, t]) => {
      const fav = PETS[pet.species].fav === id, buying = isSure('treat', id);
      const sub = full ? '오늘은 배불러요' : buying ? `${coin(t.price)}<br>구매 확정` : `친밀도 +${t.love * (fav ? 2 : 1)}<br>${coin(t.price)}`;
      return `<button type="button" class="card ${buying ? 'try' : ''}" data-act="treat" data-id="${id}" ${full ? 'disabled' : ''}>
        <img class="px" src="${icon(t.icon)}" alt=""><b>${t.name}</b><small>${fav ? '좋아해요!<br>' : ''}${sub}</small></button>`;
    }).join('');
    return `<div class="pair">
        <button type="button" class="btn primary" data-act="pet">쓰다듬기</button>
        <button type="button" class="btn primary" data-act="toy">${TOY_NAME[toy]}</button>
      </div>
      <p class="muted">${left > 0 ? `같이 놀면 친밀도가 ${PLAY_LOVE}씩 올라요. 오늘 ${left}번 더 오르고, 그 뒤로도 놀 수 있어요.` : '오늘은 실컷 놀았어요. 더 놀아도 좋지만 친밀도는 내일 다시 올라요.'}</p>
      ${washHTML(pet)}
      <h3 class="sheet-section-title">재주 <small class="muted">오늘 연습 ${TRAINS_PER_DAY - train}/${TRAINS_PER_DAY}</small></h3>
      <p class="muted">배운 재주는 가게에서 손님에게 보여 줘요. 기다리던 손님이 더 기다려 주고, 재주 값도 받아요.</p>
      ${tricks}
      <h3 class="sheet-section-title">간식 <small class="muted">오늘 ${fed}/${TREATS_PER_DAY}</small></h3>
      ${cards(treats)}
      <p class="muted">한 번 누르고, 한 번 더 눌러 구매 확정해야 사요.</p>
      <button type="button" class="btn big" data-act="furniture">친구가 쓰는 가구 보기</button>`;
  }

  // ── 옷장 ──
  function closetHTML(pet) {
    const s = G.state, slots = { ...WEAR_SLOTS, sell: '팔기' };
    const tabs = `<div class="segments">${Object.entries(slots).map(([id, name]) =>
      `<button type="button" class="${slot === id ? 'on' : ''}" data-act="slot" data-id="${id}">${name}</button>`).join('')}</div>`;
    if (slot === 'sell') {
      // 코인으로 산 옷만 팔 수 있다(도장으로 받은 옷은 안 나온다).
      const list = s.closet.filter(id => sellPrice(wearOf(id))).map(id => {
        const w = wearOf(id);
        return `<button type="button" class="card ${isSure('sell', id) ? 'try' : ''}" data-act="sell" data-id="${id}">
          <img class="px" src="${renderer.petURL(pet.species, { [w.slot]: id })}" alt=""><b>${w.name}</b><small>+${coin(sellPrice(w))}${isSure('sell', id) ? '<br>판매 확정' : ''}</small></button>`;
      }).join('');
      return `${tabs}<p class="muted">코인으로 산 옷은 산 값의 절반에 팔 수 있어요. 팔면 그 옷을 입고 있던 친구도 벗어요. 한 번 더 눌러 판매 확정해야 팔려요.</p>
        ${list ? cards(list) : '<p class="muted">팔 수 있는 옷이 없어요</p>'}`;
    }
    const card = (id, name, sub, state, off) => `<button type="button" class="card ${state}" data-act="wear" data-id="${id}" ${off ? 'disabled' : ''}>
        <img class="px" src="${renderer.petURL(pet.species, { ...pet.wear, [slot]: id })}" alt=""><b>${esc(name)}</b><small>${sub}</small></button>`;
    // 옷가게에서 골라서 만든 옷: 만들어 둔 것이 있으면 한 벌을 꺼내 옷장에 넣는다. 그 뒤로는 모든 친구가 돌려 입는다.
    const stocked = madeClothes(), old = s.closet.filter(id => wearOf(id).made && !stocked.some(o => o.id === id)).map(id => ({ id, name: wearOf(id).name, left: 0 }));
    const made = slot !== 'body' || !shopOfType('clothes') ? '' : `<h3 class="sheet-section-title">내가 만든 옷</h3>
      ${stocked.length + old.length ? cards([...stocked, ...old].map(({ id, name, left }) => {
    const wearing = pet.wear.body === id, owned = s.closet.includes(id);
    return card(id, name, wearing ? '입는 중' : owned ? '입히기' : left ? `재고 ${left}<br>한 벌 쓰기` : '재고 0', wearing ? 'on' : '', !owned && !left);
  }).join('')) : '<p class="muted">옷가게에서 모양과 색을 골라 옷을 만들어 두면 우리 친구도 입을 수 있어요.</p>'}
      <h3 class="sheet-section-title">사는 옷</h3>`;
    const rank = ([id, w]) => (s.closet.includes(id) ? 0 : !onSale(w) ? 3 : w.stamps ? 2 : 1); // 가진 것, 살 수 있는 것부터
    const list = Object.entries(WEAR).filter(([, w]) => w.slot === slot).sort((a, b) => rank(a) - rank(b)).map(([id, w]) => {
      const wearing = pet.wear[slot] === id, owned = s.closet.includes(id), buying = isSure('wear', id);
      const off = !owned && !onSale(w); // 계절 한정 옷은 그 계절에만 살 수 있다
      const sub = wearing ? '입는 중' : owned ? '입히기' : w.stamps ? `도장 ${w.stamps}개` : off ? `${SEASONS[w.season].name} 한정`
        : buying ? `${coin(w.price)}<br>구매 확정` : coin(w.price);
      return card(id, w.name, sub, wearing ? 'on' : buying ? 'try' : '', off);
    }).join('');
    return `${tabs}${made}${cards(list)}
      <p class="muted">없는 옷은 한 번 누르면 입혀 보고, 한 번 더 눌러 구매 확정해야 사요. 산 옷은 모든 친구가 같이 입어요. 입은 옷을 다시 누르면 벗어요.</p>`;
  }

  // ── 정보 ──
  // 친밀도 단계와 그 단계에서 생기는 일. 창이 열려 있는 동안 바뀌므로 live에서 다시 그린다.
  function bondHTML(pet) {
    const stage = bondOf(pet.love), next = BONDS[stage + 1], lo = BONDS[stage].love;
    const perks = BONDS.slice(1).map((b, i) => (i < stage
      ? `<li><img class="px" src="${icon('heart')}" alt=""><span>${b.perk}</span></li>`
      : `<li class="muted"><span>${b.name}(친밀도 ${b.love})부터: ${b.perk}</span></li>`)).join('');
    return `<p>${PETS[pet.species].name} · <b>${BONDS[stage].name}</b> · 친밀도 <b>${pet.love}</b></p>
      <div class="xpbar"><i style="width:${next ? Math.round(((pet.love - lo) / (next.love - lo)) * 100) : 100}%"></i></div>
      <p class="muted">${next ? `'${next.name}'까지 ${next.love - pet.love} 남았어요` : '더없이 친한 사이예요'}</p>
      <ul class="list">${perks}</ul>`;
  }
  // 점장: 가게가 둘 이상일 때만 보인다. 맡은 가게가 있으면 그만두기, 없으면 가게마다 맡기기 단추.
  function postHTML(pet) {
    const shops = Object.keys(SHOP_TYPES).filter(shopOfType), post = pet.post && shopOfType(pet.post);
    if (shops.length < 2) return '';
    return `<h3 class="sheet-section-title">점장</h3>
      <p class="muted">점장은 맡은 가게에 남아요. 내가 다른 가게에 있는 동안 그 가게에 진열된 것을 천천히 팔고, 친할수록 빨리 팔아요. 가게마다 한 마리이고, 데리고 다닐 친구가 한 마리는 있어야 해요.</p>
      ${post ? `<p>지금 <b>${shopNo(pet.post)}호점 ${esc(post.shopName)}</b>의 점장이에요</p>
        <button type="button" class="btn" data-act="unpost">점장 그만두고 데리고 다니기</button>`
    : `<div class="stack">${shops.map(type => `<button type="button" class="btn wide" data-act="post" data-id="${type}">${shopNo(type)}호점 ${esc(shopOfType(type).shopName)} 점장 맡기기</button>`).join('')}</div>`}`;
  }
  const infoHTML = pet => `<div id="petBond" class="stack"></div>
      ${postHTML(pet)}
      <label class="field">이름<input id="petName" maxlength="${PET_NAME_MAX}" value="${esc(pet.name)}" autocomplete="off"></label>
      <button type="button" class="btn" data-act="rename">이름 바꾸기</button>
      <h3 class="sheet-section-title">모습 바꾸기</h3>
      ${speciesCards(pet.species, pet.wear)}`;

  // again: 같은 창을 다시 그리는 중(스크롤 위치를 지킨다)
  function openPets(id = current, again = false) {
    const s = G.state, pet = petById(id) || s.pets[0];
    current = pet.id;
    if (!again) sure = null;
    const trying = sure?.kind === 'wear' ? sure.id : null; // 사기 전에 입혀 보는 옷
    const shown = trying ? { ...pet.wear, [WEAR[trying].slot]: trying } : pet.wear;
    const chips = s.pets.map(p =>
      `<button type="button" class="chip ${p.id === pet.id ? 'on' : ''}" data-act="pick" data-id="${p.id}">
        <img class="px" src="${renderer.petURL(p.species, p.wear, true)}" alt=""><span>${esc(p.name)}${p.post ? ' · 점장' : ''}</span></button>`).join('')
      + (adoptSlot() ? '<button type="button" class="chip" data-act="adopt"><span>+ 새 친구</span></button>' : '');
    const redraw = () => openPets(pet.id, true);
    const changed = () => { save(); refresh(); redraw(); };
    // 코인이 드는 일: 처음 누르면 눌러 둔 것으로 표시만 하고 false. 같은 것을 다시 누르면 true.
    const confirmed = (kind, id) => {
      if (isSure(kind, id)) { sure = null; return true; }
      sure = { kind, id };
      sfx('tap');
      redraw();
      return false;
    };
    const awayNow = () => {
      if (isHere(pet)) return false;
      toast(`${josa(pet.name, '은', '는')} 지금 ${shopNo(pet.post)}호점을 맡고 있어요`);
      return true;
    };

    openSheet(pet.name, `
      <div class="chips wrapped">${chips}</div>
      <div class="center"><img class="px hero" src="${renderer.petURL(pet.species, shown)}" alt=""></div>
      <div class="segments main">${Object.entries(TABS).map(([id, name]) =>
    `<button type="button" class="${tab === id ? 'on' : ''}" data-act="tab" data-id="${id}">${name}</button>`).join('')}</div>
      <div class="stack">${{ play: playHTML, closet: closetHTML, info: infoHTML }[tab](pet)}</div>`, {
      keepScroll: again,
      live() { const el = $('petBond'); if (el) setHTML(el, bondHTML(pet)); },
      actions: {
        pick(el) { sfx('tap'); openPets(Number(el.dataset.id)); },
        adopt() { sfx('tap'); openAdopt(); },
        tab(el) { tab = el.dataset.id; sfx('tap'); openPets(pet.id); },
        slot(el) { slot = el.dataset.id; sure = null; sfx('tap'); redraw(); },
        // 쓰다듬기, 놀기, 재주, 간식은 창을 닫는다. 창이 가게를 가려서 친구의 모습이 안 보이기 때문이다.
        pet() { if (awayNow()) return; closeSheet(); petPet(pet.id); },
        toy() { play(pet.id); },
        train(el) { if (startPlay(pet.id, 'train', el.dataset.id)) { closeSheet(); refresh(); } },
        wash() { if (awayNow() || !bathOwn(pet.id)) return; sfx('tap'); closeSheet(); refresh(); },
        show(el) { if (awayNow()) return; closeSheet(); performTrick(pet.id, el.dataset.id); },
        furniture() { closeSheet(); openFurniture(); },
        treat(el) {
          const id = el.dataset.id;
          if (!confirmed('treat', id)) return;
          if (!feed(pet.id, id)) { redraw(); return; }
          save();
          refresh();
          closeSheet();
        },
        wear(el) {
          const id = el.dataset.id, owned = s.closet.includes(id);
          const { stamps, made } = wearOf(id);
          if (!owned && stamps) { toast(`주문 창의 도장 가게에서 도장 ${stamps}개로 받을 수 있어요`); return; }
          if (!owned && !made && !confirmed('wear', id)) return;
          sure = null;
          if (!wear(pet.id, id)) { redraw(); return; }
          sfx('place');
          changed();
        },
        sell(el) {
          if (!confirmed('sell', el.dataset.id)) return;
          if (sellWear(el.dataset.id)) changed(); else redraw();
        },
        post(el) { if (setPost(pet.id, el.dataset.id)) { sfx('place'); changed(); } },
        unpost() { if (setPost(pet.id, null)) { sfx('place'); changed(); } },
        species(el) { setSpecies(pet.id, el.dataset.id); sfx('place'); changed(); },
        rename() {
          if (!renamePet(pet.id, $('petName').value)) return;
          toast('이름을 바꿨어요');
          changed();
        },
      },
    });
  }

  // 공이나 낚싯대로 놀기 시작한다. 장난감 상자를 눌러도 여기로 온다.
  function play(id) {
    if (id == null || !startPlay(id, toyOf(petById(id)))) return;
    closeSheet();
    refresh();
  }
  $('playEnd').addEventListener('click', () => { sfx('tap'); endPlay(); refresh(); });

  function openAdopt() {
    const slotInfo = adoptSlot();
    let picked = Object.keys(PETS)[0];
    const locked = bestLevel() < slotInfo.lv;
    const draw = (typed = '', again = false) => {
      openSheet('새 친구 데려오기', `
        <p class="muted">친구가 늘면 서빙도 그만큼 빨라져요.</p>
        ${speciesCards(picked, {})}
        <label class="field">친구 이름<input id="adoptName" maxlength="${PET_NAME_MAX}" value="${esc(typed)}" placeholder="${PETS[picked].nick}" autocomplete="off"></label>
        <button type="button" class="btn primary big" data-act="go" ${locked ? 'disabled' : ''}>${locked ? `레벨 ${slotInfo.lv}부터 데려올 수 있어요` : `데려오기 ${coin(slotInfo.price)}`}</button>
        <button type="button" class="btn" data-act="back">돌아가기</button>`, {
        keepScroll: again,
        actions: {
          species(el) { picked = el.dataset.id; draw($('adoptName').value, true); },
          go(el) {
            if (slotInfo.price && !el.dataset.sure) {
              el.dataset.sure = '1';
              el.innerHTML = `구매 확정 ${coin(slotInfo.price)}`;
              sfx('tap');
              return;
            }
            const id = adopt(picked, $('adoptName').value.trim() || PETS[picked].nick);
            if (!id) return;
            sfx('level');
            save();
            refresh();
            openPets(id);
          },
          back() { openPets(); },
        },
      });
    };
    draw();
  }

  return { openPets, play };
}
