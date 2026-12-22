// 꾸미기 화면: 가구·바닥·벽지·확장 목록과, 고른 것을 놓고 옮기고 파는 단추. 가게 화면을 누르는 일은 main.js가 맡는다.
import {
  G, level, charm, seatCount, stoves, itemById, enterEdit, exitEdit, undoEdit, storeItem, upgradeCost, expandCfg,
  askWall, askExpand, askUpgrade, askSell, furnSellPrice, pendingInfo, confirmPending, furnOf, levelIn, shopNo, rounds, layoutIssue,
} from './game.js';
import {
  FURN, FURN_CATS, THEMES, FLOORS, WALLS, SEASONS, EXPAND_DIRS, SHOP_TYPES, stoveLimit, onSale, shopOf, widthOf, worksIn,
} from './data.js';
import { $, esc, setHTML } from './dom.js';
import { sfx } from './sfx.js';

// 목록 위의 네 단추. kept와 new는 분류와 상관없이 모아 보여 주고, can은 고른 분류 안에서 거른다.
const SHOWS = { all: '전체', can: '살 수 있음', kept: '보관함', new: '새로 열림' };

export function createEditUI({ icon, coin, renderer, openPhoto }) {
  $('editUndo').querySelector('img').src = icon('undo');

  function open(cat = 'here') {
    enterEdit();
    G.edit.cat = cat;
    $('bar').hidden = true;
    $('editPanel').hidden = false;
    $('editList').scrollTop = 0;
    render();
  }
  function close() {
    exitEdit();
    $('editPanel').hidden = true;
    $('bar').hidden = false;
  }

  // ── 목록에 나오는 것 ──
  // 가구·바닥·벽지는 그것이 딸린 가게의 레벨로 열린다. 다른 가게 것이면 몇 호점 것인지 같이 적는다.
  const lockedAt = x => x.lv > levelIn(shopOf(x));
  const unopened = x => !levelIn(shopOf(x)); // 아직 안 연 가게의 것은 목록에 넣지 않고 몇 가지인지만 알려 준다
  const lvLabel = x => (shopOf(x) === G.state.type ? `Lv ${x.lv}` : `${shopNo(shopOf(x))}호점 Lv ${x.lv}`);
  // 요즘(지금 레벨과 바로 앞 레벨에서) 새로 열린 것
  const fresh = x => { const lv = levelIn(shopOf(x)); return x.lv > 1 && x.lv <= lv && x.lv >= lv - 1; };
  const kept = id => G.state.inv[id] || 0;

  // 가구 하나의 지금 형편: 살 수 없으면 off에 까닭을 적는다.
  function furnState(id) {
    const f = furnOf(id), have = kept(id);
    const full = id === 'stove' && stoves().length >= stoveLimit(level());
    const off = full ? '지금은 최대' : have ? null
      : lockedAt(f) ? lvLabel(f)
        : !onSale(f) ? `${SEASONS[f.season].name} 한정`
          : f.stamps ? `도장 ${f.stamps}개` : null;
    return { f, have, off, works: worksIn(G.state.type, id) };
  }

  // 지금 고른 분류의 가구 id들. 보관한 것, 지금 살 수 있는 것, 이 가게에서 일을 하는 것이 앞에 온다.
  function furnIds() {
    const { cat, show } = G.edit, type = G.state.type;
    // 계산대처럼 처음부터 놓여 있는 것은 팔지 않는다. 만드는 일이 없는 가게(PC방)에는 만드는 기구를 놓지 않는다.
    const all = Object.keys(FURN).filter(id => !FURN[id].fixed && (id !== 'stove' || SHOP_TYPES[type].maker));
    const inCat = id => {
      const f = FURN[id];
      if (cat === 'here') return worksIn(type, id) || f.shop === type;
      if (cat === 'theme') return !!f.theme;
      return f.group === cat;
    };
    const ids = all.filter(id => (show === 'kept' ? kept(id) > 0
      : show === 'new' ? fresh(FURN[id]) && !FURN[id].season && !FURN[id].stamps
        : inCat(id) && (show !== 'can' || !furnState(id).off)));
    const rank = id => {
      const { have, off, works, f } = furnState(id);
      return (off ? (lockedAt(f) ? 40 + f.lv : 30) : have ? 0 : 10) + (works === false ? 5 : works ? 0 : 1);
    };
    return ids.sort((a, b) => rank(a) - rank(b));
  }

  const card = ({ act, id, img, name, sub, on, off, badge = '', extra = '' }) =>
    `<button type="button" class="card ${on ? 'on' : ''}" data-act="${act}" data-id="${id}" ${off ? 'disabled' : ''}>
      ${badge}<img class="px" src="${img}" alt=""><b>${name}</b><small>${sub}</small>${extra}</button>`;

  function furnCard(id) {
    const { f, have, off, works } = furnState(id);
    const badge = have ? `<span class="badge">${have}개</span>` : fresh(f) && !f.season && !f.stamps ? '<span class="badge new">NEW</span>' : '';
    const notes = [f.charm && `분위기 ${f.charm}`, widthOf(id) > 1 && `${widthOf(id)}칸`, works === false && '장식용'].filter(Boolean).join(' · ');
    return card({
      act: 'furn', id, img: icon(f.sprite), name: f.name, off, on: G.edit.place === id, badge,
      sub: off || (have ? '꺼내 놓기' : coin(f.price)), extra: notes ? `<span class="charm">${notes}</span>` : '',
    });
  }

  function furnCards() {
    const { cat, show } = G.edit, ids = furnIds();
    const open = ids.filter(id => kept(id) || !unopened(FURN[id])), hidden = ids.length - open.length;
    const later = hidden ? `<p class="note">아직 안 연 가게의 가구가 ${hidden}가지 더 있어요</p>` : '';
    if (!open.length) {
      return `<p class="note">${show === 'kept' ? '보관한 가구가 없어요. 놓은 가구를 누르고 보관을 누르면 여기에 들어와요'
        : show === 'new' ? '요즘 새로 열린 가구가 없어요' : '지금 살 수 있는 것이 없어요'}</p>${later}`;
    }
    if (cat === 'theme' && (show === 'all' || show === 'can')) {
      return Object.entries(THEMES).map(([theme, name]) => {
        const list = open.filter(id => FURN[id].theme === theme);
        return list.length ? `<h4>${name}</h4>${list.map(furnCard).join('')}` : '';
      }).join('');
    }
    return open.map(furnCard).join('') + later;
  }

  function floorCards() {
    const ids = Object.keys(FLOORS), open = ids.filter(id => !unopened(FLOORS[id]));
    return open.sort((a, b) => lockedAt(FLOORS[a]) - lockedAt(FLOORS[b])).map(id => {
      const f = FLOORS[id], off = lockedAt(f) && lvLabel(f);
      return card({ act: 'floor', id, img: renderer.floorURL(id), name: f.name, off, on: G.edit.floor === id, sub: off || (f.price ? `칸당 ${coin(f.price)}` : '무료') });
    }).join('') + (ids.length > open.length ? `<p class="note">아직 안 연 가게의 바닥이 ${ids.length - open.length}가지 더 있어요</p>` : '');
  }

  function wallCards() {
    const s = G.state, pending = G.edit.pending;
    const photo = card({ act: 'photo', id: '', img: s.photo || icon('painting'), name: '액자 사진', sub: s.photo ? '바꾸기' : '사진 걸기' });
    const owned = id => s.walls.includes(id);
    const ids = Object.keys(WALLS), open = ids.filter(id => owned(id) || !unopened(WALLS[id]));
    const rank = id => (owned(id) ? 0 : lockedAt(WALLS[id]) ? 2 : 1);
    return photo + open.sort((a, b) => rank(a) - rank(b)).map(id => {
      const w = WALLS[id], off = !owned(id) && lockedAt(w) && lvLabel(w);
      const trying = pending?.kind === 'wall' ? pending.id === id : s.wall === id; // 사기 전에 벽에 미리 대 보는 중
      return card({ act: 'wall', id, img: renderer.wallURL(id), name: w.name, off, on: trying, sub: s.wall === id ? '사용 중' : owned(id) ? '바꾸기' : off || coin(w.price) });
    }).join('') + (ids.length > open.length ? `<p class="note">아직 안 연 가게의 벽지가 ${ids.length - open.length}가지 더 있어요</p>` : '');
  }

  // 넓힐 쪽을 고른다. 위·아래는 줄 수, 왼쪽·오른쪽은 칸 수가 늘어난다.
  function expandCards() {
    const arrows = { up: 'arrow_up', down: 'arrow_down', left: 'arrow_right~', right: 'arrow_right' }, p = G.edit.pending;
    return Object.entries(EXPAND_DIRS).map(([dir, name]) => {
      const cfg = expandCfg(dir), off = !cfg ? '다 넓혔어요' : level() < cfg.lv ? `Lv ${cfg.lv}` : null;
      return card({ act: 'expand', id: dir, img: icon(arrows[dir]), name, off, on: p?.kind === 'expand' && p.dir === dir, sub: off || coin(cfg.price) });
    }).join('');
  }

  // ── 가운데 줄: 고른 것과 할 일 ──
  const btn = (act, text, main = false) => `<button type="button" class="btn ${main ? 'primary' : ''}" data-act="${act}">${text}</button>`;
  function info() {
    const e = G.edit;
    // 돈이 드는 일과 파는 일은 여기서 확정을 눌러야 이루어진다.
    const pending = pendingInfo();
    if (pending) {
      const sell = pending.gain != null;
      return `<span class="grow"><b>${pending.name}</b><br>${sell ? '+' : ''}${coin(sell ? pending.gain : pending.cost)}</span>
        ${btn('buy', sell ? '판매 확정' : '구매 확정', true)}${btn('cancel', '취소')}`;
    }
    // 팔 수 있는 가구(코인으로 산 것)에는 팔기 단추가 붙는다.
    const sellBtn = type => (furnSellPrice(type) ? btn('sell', `팔기 ${coin(furnSellPrice(type))}`) : '');
    const pic = src => `<img class="px pick" src="${src}" alt="">`;
    if (e.sel != null) {
      const it = itemById(e.sel), f = furnOf(it.type);
      const cost = it.type === 'stove' ? upgradeCost(it) : null;
      const buttons = it.type === 'stove' ? (cost != null ? btn('upgrade', `강화 ${coin(cost)}`) : '')
        : FURN[it.type].fixed ? '' : `${btn('store', '보관')}${sellBtn(it.type)}`;
      return `${pic(icon(f.sprite))}<span class="grow"><b>${f.name}${it.type === 'stove' ? ` ${it.lv}단계` : ''}</b><br>끌거나 칸을 눌러 옮겨요</span>${buttons}`;
    }
    if (e.place) {
      // 보관해 둔 것이 있으면 놓지 않고 바로 팔 수도 있다.
      const f = furnOf(e.place);
      return `${pic(icon(f.sprite))}<span class="grow"><b>${f.name}</b><br>${f.note || (f.wall ? '걸 자리를 누르세요' : '놓을 칸을 누르세요')}</span>
        ${kept(e.place) > 0 ? sellBtn(e.place) : ''}${btn('list', '목록')}`;
    }
    if (e.floor) return `${pic(renderer.floorURL(e.floor))}<span class="grow"><b>${FLOORS[e.floor].name}</b><br>칠할 칸을 누르거나 문질러요</span>${btn('list', '목록')}`;
    if (!e.open) return `<span class="grow">가구를 끌거나 눌러서 옮길 수 있어요</span>${btn('list', '목록')}`;
    if (e.tab === 'expand') return `<span class="grow">넓힐 쪽을 골라 주세요</span><span>가로 ${G.state.cols}칸 · 세로 ${G.state.rows}줄</span>`;
    // 머무는 가게(카페)에서는 분위기가 손님이 시키는 횟수를 정하므로 같이 보여 준다.
    const { stay, self } = SHOP_TYPES[G.state.type], issue = layoutIssue();
    const extra = stay ? ` · 주문 ${rounds()}번` : self ? ` · ${rounds()}곳에 들름` : '';
    return issue ? `<span class="grow warn">${esc(issue)}</span>`
      : `<span class="grow">${self ? '파란 칸은 손님이 줄 서는 곳' : '놓은 가구는 끌어서 옮겨요'}</span><span>분위기 ${charm()} · 자리 ${seatCount()}개${extra}</span>`;
  }

  function render() {
    const e = G.edit;
    if (!e) return;
    // 놓을 것이나 옮길 것을 골랐으면 목록을 접는다. 벽지와 넓히기는 목록을 편 채로 미리 보며 고른다.
    const listing = e.open && !e.place && !e.floor && e.sel == null, furn = listing && e.tab === 'furn';
    for (const tab of document.querySelectorAll('.tabs button')) tab.setAttribute('aria-selected', tab.dataset.tab === e.tab);
    $('editUndo').disabled = !e.undo.length;
    $('editCats').hidden = $('editShow').hidden = !furn;
    $('editList').hidden = !listing;
    setHTML($('editInfo'), info());
    if (furn) {
      const across = e.show === 'kept' || e.show === 'new'; // 분류를 가리지 않고 모아 보는 중
      setHTML($('editCats'), Object.entries(FURN_CATS).map(([id, [name, img]]) =>
        `<button type="button" role="tab" class="cat ${!across && e.cat === id ? 'on' : ''}" aria-selected="${!across && e.cat === id}" data-cat="${id}">
          <img class="px" src="${icon(img || SHOP_TYPES[G.state.type].icon)}" alt="">${name}</button>`).join(''));
      const n = Object.values(G.state.inv).reduce((a, b) => a + b, 0);
      setHTML($('editShow'), Object.entries(SHOWS).map(([id, name]) =>
        `<button type="button" class="${e.show === id ? 'on' : ''}" data-show="${id}">${name}${id === 'kept' && n ? ` ${n}` : ''}</button>`).join(''));
    }
    if (listing) setHTML($('editList'), { furn: furnCards, floor: floorCards, wall: wallCards, expand: expandCards }[e.tab]());
  }

  // 고른 것을 모두 내려놓고 바꾼다.
  function turn(change) {
    Object.assign(G.edit, { place: null, floor: null, sel: null, pending: null, open: true, ...change });
    sfx('tap');
    render();
    $('editList').scrollTop = 0;
  }
  document.querySelector('.tabs').addEventListener('click', ev => {
    const tab = ev.target.closest('[data-tab]');
    if (tab) turn({ tab: tab.dataset.tab });
  });
  $('editCats').addEventListener('click', ev => {
    const el = ev.target.closest('[data-cat]');
    if (el) turn({ cat: el.dataset.cat, show: G.edit.show === 'can' ? 'can' : 'all' });
  });
  $('editShow').addEventListener('click', ev => {
    const el = ev.target.closest('[data-show]');
    if (el) turn({ show: el.dataset.show });
  });
  $('editList').addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const e = G.edit, id = el.dataset.id;
    if (el.dataset.act === 'furn') Object.assign(e, { place: id, pending: null });
    else if (el.dataset.act === 'floor') Object.assign(e, { floor: id, pending: null });
    else if (el.dataset.act === 'wall') askWall(id);
    else if (el.dataset.act === 'expand') askExpand(id);
    else if (el.dataset.act === 'photo') { e.pending = null; openPhoto(); }
    sfx('tap');
    render();
  });
  $('editInfo').addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const e = G.edit;
    ({
      list: () => { Object.assign(e, { place: null, floor: null, sel: null, open: true }); sfx('tap'); },
      store: () => storeItem(e.sel) && sfx('place'),
      sell: () => askSell(e.sel != null ? { id: e.sel } : { type: e.place }),
      upgrade: () => askUpgrade(e.sel),
      buy: confirmPending,
      cancel: () => { e.pending = null; },
    })[el.dataset.act]();
    // 고른 것이 없어지면(보관, 판매, 다 놓음) 목록으로 돌아간다.
    if (e.sel == null && !e.place && !e.floor) e.open = true;
    render();
  });
  $('editUndo').addEventListener('click', () => { undoEdit(); render(); });
  $('editDone').addEventListener('click', () => { sfx('tap'); close(); });

  return { open, close, render };
}
