// 요리 창: 만들기(기구의 모습과 메뉴), 간식(PC방), 손님, 하는 법 칸. 마네킹에 입힐 것을 고르는 창도 여기 있다.
import {
  G, level, stoves, cookState, itemById, recipeOf, allRecipes, josa, startCook, collect, costOf, save, furnOf, setShow, displayed, priceOf, shelved, wanted,
} from './game.js';
import { SHOP_TYPES, GUESTS, MAX_CUSTOM, DISPLAY_BONUS, TINTS, fmtTime, shopWords, keepOf, ownWord } from './data.js';
import { $, esc, setText } from './dom.js';
import { howToList } from './how-to.js';
import { createPcUI } from './ui-pc.js';
import { createCareUI } from './ui-care.js';
import { sfx } from './sfx.js';

export function createCookUI({ icon, coin, toast, openSheet, closeSheet, openEditor }) {
  const pcUI = createPcUI({ icon }), careUI = createCareUI({ icon });

  // stoveId: 누른 만드는 기구(없으면 비어 있는 것에 만든다), tab: 열어 줄 칸(make, stock, guests, how)
  function open(stoveId = null, tab = 'make') {
    const { type } = G.state, { make, pc } = SHOP_TYPES[type];
    const tabs = { make: '만들기', ...(pc && { stock: '간식' }), ...((pc || GUESTS[type]) && { guests: '손님' }), how: '하는 법' };
    const page = tab === 'make' ? makePage(stoveId) : tab === 'stock' ? { ...pcUI.stock, html: pcUI.stock.html() }
      : { html: tab === 'guests' ? (pc ? pcUI : careUI).guests() : howToList(type, icon) };
    openSheet(pc ? '요리와 간식' : make === '만들기' ? `${ownWord(type)} 만들기` : make, `<div class="segments main">${Object.entries(tabs).map(([id, name]) =>
      `<button type="button" class="${id === tab ? 'on' : ''}" aria-pressed="${id === tab}" data-act="tab" data-id="${id}">${name}</button>`).join('')}</div>${page.html}`, {
      live: page.live,
      actions: { ...page.actions, tab(el) { if (el.dataset.id !== tab) { sfx('tap'); open(stoveId, el.dataset.id); } } },
    });
  }

  // ── 만들기 칸 ──
  function makePage(stoveId) {
    const lv = level(), s = G.state, { unit, self } = SHOP_TYPES[s.type]; // 그릇·벌처럼 가게마다 다른 말
    const words = shopWords(s.type), maker = furnOf('stove').name, item = ownWord(s.type); // 화구·커피 머신, 메뉴·옷처럼
    const rows = allRecipes().map(r => {
      const locked = r.lv > lv;
      // 진열해 둔 것(옷가게의 마네킹)은 값을 더 받는다. 편의점에서는 어디에 놓이는지(냉장고) 알려 준다.
      const info = locked ? `레벨 ${r.lv}에 열려요`
        : `${fmtTime(r.time)} · ${r.n}${unit} · ${unit}당 ${priceOf(r)}${displayed(r.id) ? ' · 진열 중' : ''}${self && keepOf(r) === 'cold' ? ' · 냉장' : ''}`;
      const row = `<button type="button" class="row" data-act="cook" data-r="${r.id}" ${locked ? 'disabled' : ''}>
        <img class="px" src="${icon(r.icon)}" alt="">
        <span class="meta"><b>${esc(r.name)} <i class="tag want" data-want="${r.id}" hidden>손님이 찾아요</i></b><small>${info}</small></span>
        <span class="right"><span class="coin"><img class="px" src="${icon('coin')}" alt="코인"><span data-cost="${r.id}"></span></span><small data-stock="${r.id}"></small></span>
      </button>`;
      return r.custom
        ? `<div class="row-pair">${row}<button type="button" class="btn" data-act="edit" data-r="${r.id}">고치기</button></div>`
        : row;
    }).join('');
    const add = s.custom.length < MAX_CUSTOM
      ? `<button type="button" class="btn big" data-act="create">나만의 ${item} 만들기 (${s.custom.length}/${MAX_CUSTOM})</button>`
      : `<p class="muted center">나만의 ${josa(item, '을', '를')} ${MAX_CUSTOM}개 모두 만들었어요</p>`;

    // 기구 카드. 상태가 바뀔 때만 다시 그리고, 만드는 동안에는 남은 시간과 막대만 고친다(누르던 단추가 바뀌지 않게).
    function card(st, i) {
      const el = document.querySelector(`[data-stove="${st.id}"]`);
      if (!el) return;
      const state = cookState(st), r = st.cook && recipeOf(st.cook.r), key = `${state}|${r?.id}`;
      if (el.dataset.key !== key) {
        el.dataset.key = key;
        el.className = `stove-card ${state}`;
        el.innerHTML = state === 'idle' ? `<img class="px" src="${icon(furnOf('stove').sprite)}" alt=""><span class="meta"><b>${maker} ${i + 1}</b><small>비어 있어요</small></span>`
          : `<img class="px" src="${icon(r.icon)}" alt=""><span class="meta"><b>${esc(r.name)}</b><small>${state === 'done' ? words.done : ''}</small></span>${state === 'done'
            ? `<button type="button" class="btn primary" data-act="collect" data-id="${st.id}">${r.n}${unit} ${words.take}</button>` : '<span class="xpbar"><i></i></span>'}`;
      }
      if (state !== 'cooking') return;
      const { start, end } = st.cook, now = Date.now();
      setText(el.querySelector('small'), `${fmtTime((end - now) / 1000)} 남음`);
      el.querySelector('.xpbar i').style.width = `${Math.min(100, Math.round((now - start) / (end - start) * 100))}%`;
    }

    return {
      html: `<div class="stoves">${stoves().map(st => `<div data-stove="${st.id}"></div>`).join('')}</div>
        <p class="muted" id="cookNote" hidden></p><div class="stack" id="cookList">${rows}</div>${add}`,
      live() {
        const list = stoves(), want = wanted();
        list.forEach(card);
        // 빈 기구가 없으면 메뉴를 흐리게 하고, 언제 비는지 알려 준다.
        const busy = !list.some(st => !st.cook), next = Math.min(...list.map(st => st.cook?.end ?? Infinity)) - Date.now();
        $('cookList').classList.toggle('busy', busy);
        $('cookNote').hidden = !busy;
        setText($('cookNote'), !list.length ? `꾸미기에서 ${josa(maker, '을', '를')} 먼저 놓아 주세요`
          : next <= 0 ? '다 된 것을 꺼내면 이어서 만들 수 있어요' : `${josa(maker, '이', '가')} 다 차 있어요. ${fmtTime(next / 1000)} 뒤에 하나가 비어요`);
        for (const el of document.querySelectorAll('[data-stock]')) {
          const r = recipeOf(el.dataset.stock);
          if (!r) continue;
          const n = s.stock[r.id] || 0, shown = self ? shelved(r.id) : 0, cost = costOf(r), row = el.closest('.row'), none = !n && !shown;
          setText(el, !none ? (self ? `창고 ${n} · 진열 ${shown}` : `재고 ${n}`) : r.lv <= lv ? '없어요' : '');
          el.classList.toggle('tag', none && r.lv <= lv);
          setText(row.querySelector('[data-cost]'), cost);
          row.classList.toggle('poor', s.coins < cost);
          row.querySelector('[data-want]').hidden = !want.has(r.id);
        }
      },
      actions: {
        cook(el) {
          const picked = stoveId != null && itemById(stoveId);
          const target = picked && !picked.cook ? picked : stoves().find(st => !st.cook);
          if (!target) { toast($('cookNote').textContent); sfx('err'); return; }
          if (!startCook(target.id, el.dataset.r)) return;
          sfx('cook');
          // 빈 기구가 남아 있으면 창을 그대로 두고 이어서 올린다.
          const left = stoves().filter(st => !st.cook).length;
          if (left) toast(`빈 ${josa(maker, '이', '가')} ${left}개 남았어요`); else closeSheet();
        },
        collect(el) { collect(Number(el.dataset.id)); },
        create() { sfx('tap'); openEditor(null, () => open(stoveId)); },
        edit(el) { sfx('tap'); openEditor(el.dataset.r, () => open(stoveId)); },
      },
    };
  }

  // ── 진열: 마네킹을 누르면 입힐 것을 고른다 ──
  function openDisplay(itemId) {
    const it = itemById(itemId), s = G.state, { unit, custom } = SHOP_TYPES[s.type];
    const name = furnOf(it.type).name, lv = level(), worn = it.show && recipeOf(it.show), now = it.tint || worn?.wear.tints?.[0];
    const rows = allRecipes().filter(r => r.lv <= lv).map(r => {
      const mark = it.show === r.id ? '입히는 중' : displayed(r.id) ? '다른 곳에 진열 중' : '';
      return `<button type="button" class="row" data-act="show" data-r="${r.id}">
        <img class="px" src="${icon(r.icon)}" alt="">
        <span class="meta"><b>${esc(r.name)}</b><small>${unit}당 ${r.price} → ${Math.round(r.price * DISPLAY_BONUS)} · 재고 ${s.stock[r.id] || 0}</small></span>
        <span class="right"><small>${mark}</small></span>
      </button>`;
    }).join('');
    openSheet(`${name}에 입힐 ${custom.item}`, `
      <p class="muted">${name}에 입혀 둔 ${josa(custom.item, '은', '는')} 손님이 더 자주 찾고, 값을 ${Math.round((DISPLAY_BONUS - 1) * 100)}% 더 받아요. 넉넉히 만들어 둔 것을 입혀 두면 좋아요.</p>
      ${worn?.wear.ink ? `<h3 class="sheet-section-title">${esc(worn.name)}의 색</h3><div class="swatches few">${worn.wear.tints.map(t =>
        `<button type="button" class="swatch ${t === now ? 'on' : ''}" data-act="tint" data-id="${t}" style="background:${TINTS[t][1]}" aria-label="${TINTS[t][0]}"></button>`).join('')}</div>` : ''}
      ${rows}
      ${it.show ? '<button type="button" class="btn" data-act="clear">벗겨 두기</button>' : ''}`, {
      actions: {
        show(el) {
          if (!setShow(itemId, el.dataset.r)) return;
          save();
          sfx('tap');
          closeSheet();
          toast(`${name}에 ${josa(recipeOf(el.dataset.r).name, '을', '를')} 입혔어요`);
        },
        tint(el) { if (setShow(itemId, it.show, el.dataset.id)) { save(); sfx('tap'); closeSheet(); } },
        clear() { if (setShow(itemId, null)) { save(); sfx('tap'); closeSheet(); } },
      },
    });
  }
  return { open, openDisplay };
}
