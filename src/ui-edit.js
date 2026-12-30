// 꾸미기 화면: 가구·바닥·벽지·확장 목록과, 고른 것을 놓고 옮기고 파는 단추. 가게 화면을 누르는 일은 main.js가 맡는다.
import {
  G, level, charm, seatCount, blockedSeats, stoves, itemById, enterEdit, exitEdit, undoEdit, storeItem, upgradeCost, expandCfg, suggestSpot, nudge,
  askPlace, askPaintAll, askWall, askExpand, askUpgrade, askSell, furnSellPrice, pendingInfo, confirmPending, furnOf, levelIn, shopNo, rounds, layoutIssue, themeCount, josa,
} from './game.js';
import {
  FURN, FURN_CATS, THEMES, THEME_INFO, THEME_NEED, THEME_STAMPS, FLOORS, WALLS, SEASONS, EXPAND_DIRS, SHOP_TYPES, stoveLimit, onSale, shopOf, widthOf, worksIn, noteOf,
} from './data.js';
import { $, esc, setHTML } from './dom.js';
import { sfx } from './sfx.js';

// 목록 위의 네 단추. kept와 new는 분류와 상관없이 모아 보여 주고, can은 고른 분류 안에서 거른다.
const SHOWS = { all: '전체', can: '살 수 있음', kept: '보관함', new: '새로 열림' };

export function createEditUI({ icon, coin, toast, renderer, refresh, openPhoto }) {
  $('editUndo').querySelector('img').src = icon('undo');
  $('editFold').querySelector('img').src = icon('arrow_down');

  // cat을 주면 그 분류의 목록을 편 채로 들어간다. 안 주면 목록을 접고 가게를 평소 크기 그대로 보여 준다.
  function open(cat) {
    enterEdit();
    if (cat) Object.assign(G.edit, { cat, open: true });
    $('bar').hidden = true;
    $('editPanel').hidden = false;
    $('app').classList.add('decorating');
    render();
    refresh(); // 위쪽 안내 줄이 숨는 것까지 한 번에 바꿔서 가게가 뒤늦게 움직이지 않게 한다
  }
  function close() {
    exitEdit();
    $('editPanel').hidden = true;
    $('app').classList.remove('decorating', 'listing');
    $('bar').hidden = false;
    refresh();
  }
  // 하나씩 닫는다: 펴 둔 목록, 고른 것. 닫을 것이 없으면 false.
  function back() {
    const e = G.edit;
    if (e.open) e.open = false;
    else if (e.sel != null || e.place || e.floor || e.pending) letGo();
    else return false;
    render();
    return true;
  }
  const letGo = () => Object.assign(G.edit, { place: null, floor: null, sel: null, pending: null });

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
    // 계산대처럼 처음부터 놓여 있는 것은 팔지 않는다.
    const all = Object.keys(FURN).filter(id => !FURN[id].fixed);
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
    const placed = G.edit.cat === 'theme' && f.theme && G.state.items.some(i => i.type === id); // 테마를 볼 때는 이 가게에 놓은 것을 표시한다
    const badge = have ? `<span class="badge">${have}개</span>` : placed ? '<span class="badge">놓음</span>' : fresh(f) && !f.season && !f.stamps ? '<span class="badge new">NEW</span>' : '';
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
        const list = open.filter(id => FURN[id].theme === theme), n = themeCount(theme), { fx } = THEME_INFO[theme];
        const gift = G.state.themes.includes(theme) ? '' : ` · 도장 ${THEME_STAMPS}개`;
        return list.length ? `<h4>${name} <small class="muted">${n >= THEME_NEED ? `완성! ${fx}` : `${n}/${THEME_NEED}가지 · 다 놓으면 ${fx}${gift}`}</small></h4>${list.map(furnCard).join('')}` : '';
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

  // ── 도구 줄: 위에는 고른 것과 상태, 아래에는 할 일 ──
  const btn = (act, text, main = false) => `<button type="button" class="btn ${main ? 'primary grow' : ''}" data-act="${act}">${text}</button>`;
  const pic = name => `<img class="px" src="${icon(name)}" alt="">`;
  // 한 칸씩 옮기는 화살표: 방향 → [그림, 읽어 줄 이름, dx, dy]. 벽 장식(wall)은 옆으로만 옮긴다.
  const ARROWS = { left: ['arrow_right~', '왼쪽', -1, 0], up: ['arrow_up', '위', 0, -1], down: ['arrow_down', '아래', 0, 1], right: ['arrow_right', '오른쪽', 1, 0] };
  const arrows = wall => `<span class="arrows">${Object.entries(ARROWS).map(([dir, [img, name, , dy]]) =>
    `<button type="button" data-act="nudge" data-dir="${dir}" aria-label="${name}으로 한 칸" ${wall && dy ? 'disabled' : ''}>${pic(img)}</button>`).join('')}</span>`;

  // 지금 고른 것: { img, name, sub, acts }. sub는 이름 아래의 한 줄, acts는 할 일 단추들
  function status() {
    const e = G.edit, p = e.pending, info = pendingInfo();
    // 돈이 드는 일과 파는 일은 확정을 눌러야 이루어진다.
    if (p) {
      const free = info.cost === 0, sell = info.gain != null, furn = p.kind === 'furn';
      const img = furn ? icon(furnOf(p.type).sprite) : p.kind === 'floor' ? renderer.floorURL(p.id) : p.kind === 'wall' ? renderer.wallURL(p.id) : null;
      return {
        img, name: info.name, sub: free ? '보관해 둔 것이에요' : `${sell ? '+' : ''}${coin(sell ? info.gain : info.cost)}`,
        acts: `${furn ? arrows(FURN[p.type].wall) : ''}${btn('buy', sell ? '판매 확정' : free ? '여기에 놓기' : '구매 확정', true)}${btn('cancel', '취소')}`,
      };
    }
    if (e.sel != null) {
      const it = itemById(e.sel), f = furnOf(it.type), stove = it.type === 'stove', cost = stove ? upgradeCost(it) : null, price = furnSellPrice(it.type);
      return {
        img: icon(f.sprite), name: `${f.name}${stove ? ` ${it.lv}단계` : ''}`, sub: f.till ? '파란 칸에 줄 서요' : '끌어서 옮겨요',
        acts: arrows(f.wall) + (stove ? (cost != null ? btn('upgrade', `강화 ${coin(cost)}`) : '')
          : f.fixed ? '' : `${btn('store', '보관')}${price ? btn('sell', `팔기 ${coin(price)}`) : ''}`),
      };
    }
    if (e.place) {
      const f = furnOf(e.place), n = kept(e.place), price = furnSellPrice(e.place);
      return {
        img: icon(f.sprite), name: f.name, sub: f.wall ? '걸 자리를 눌러요' : '놓을 칸을 눌러요',
        acts: n ? btn('more', `하나 더 놓기 · ${n}개 남음`, true) + (price ? btn('sell', `팔기 ${coin(price)}`) : '')
          : f.price && onSale(f) ? btn('more', `하나 더 놓기 ${coin(f.price)}`, true) : '<span class="muted">보관해 둔 것을 다 놓았어요</span>',
      };
    }
    if (e.floor) {
      const f = FLOORS[e.floor], n = G.state.floor.filter(id => id !== e.floor).length;
      return {
        img: renderer.floorURL(e.floor), name: f.name, sub: '바꿀 칸을 문질러요',
        acts: n ? btn('fill', `바닥 모두 바꾸기 ${f.price ? coin(f.price * n) : ''}`, true) : '<span class="muted">바닥이 모두 바뀌었어요</span>',
      };
    }
    // 머무는 가게(카페)에서는 분위기가 손님이 채우는 하트의 수를 정하므로 같이 보여 준다.
    const { stay, self } = SHOP_TYPES[G.state.type], issue = layoutIssue(), blocked = blockedSeats();
    const extra = stay ? ` · 하트 ${rounds()}개` : self ? ` · ${rounds()}곳에 들름` : '';
    return {
      name: '가구를 끌어서 옮겨요',
      sub: issue || blocked ? `<span class="warn">${esc(issue || `자리 ${blocked}개는 길이 막혀 있어요`)}</span>` : `분위기 ${charm()} · 자리 ${seatCount()}개${extra}`,
      acts: btn('list', `${pic('hammer')} 가구 · 벽지 고르기`, true),
    };
  }

  function render() {
    const e = G.edit;
    if (!e) return;
    // 목록은 가게 위에 겹쳐 펴고, 무엇을 고르면 접는다. 벽지와 넓히기는 목록을 편 채로 미리 보며 고른다.
    const listing = e.open, furn = listing && e.tab === 'furn', { img, name, sub, acts } = status();
    const opening = listing && !$('app').classList.contains('listing');
    $('app').classList.toggle('listing', listing);
    for (const tab of document.querySelectorAll('.tabs button')) tab.setAttribute('aria-selected', tab.dataset.tab === e.tab);
    document.querySelector('.tabs').hidden = $('editFold').hidden = !listing;
    $('editHead').hidden = $('editUndo').hidden = listing;
    $('editOpen').hidden = listing || !(e.sel != null || e.place || e.floor || e.pending);
    $('editUndo').disabled = !e.undo.length;
    $('editCats').hidden = $('editShow').hidden = !furn;
    $('editList').hidden = !listing;
    $('editInfo').hidden = listing && !e.pending;
    setHTML($('editHead'), `${img ? `<img class="px" src="${img}" alt="">` : ''}<span><b>${name}</b><span>${sub}</span></span>`);
    setHTML($('editInfo'), listing ? `<span class="grow"><b>${name}</b><br>${sub}</span>${acts}` : acts);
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
    if (opening) $('editList').scrollTop = e.top; // 접었다 펴면 보던 곳부터
  }
  $('editList').addEventListener('scroll', () => { if (G.edit?.open) G.edit.top = $('editList').scrollTop; });

  // 고른 것을 모두 내려놓고 바꾼다.
  function turn(change) {
    letGo();
    Object.assign(G.edit, { open: true, ...change });
    sfx('tap');
    render();
    $('editList').scrollTop = 0;
  }
  const showList = () => { letGo(); G.edit.open = true; sfx('tap'); };
  // 가구를 놓아 볼 자리를 골라 보여 준다. 놓을 수 없으면(코인이 모자람, 자리가 없음) 까닭을 알리고 false.
  function tryOut(type) {
    const spot = suggestSpot(type);
    if (!spot) { toast('놓을 빈자리가 없어요'); sfx('err'); return false; }
    return askPlace(type, spot.x, spot.y);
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
    if (el.dataset.act === 'furn') {
      letGo();
      if (!tryOut(id)) return;
      Object.assign(e, { place: id, open: false });
      const note = worksIn(G.state.type, id) !== false && noteOf(G.state.type, id);
      if (note) toast(note, 3000); // 이 가게에서 하는 일이 있는 가구는 무엇을 하는지 알려 준다
    }
    else if (el.dataset.act === 'floor') { letGo(); Object.assign(e, { floor: id, open: false }); }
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
      list: showList,
      nudge: () => { if (!ev.detail) step(el.dataset.dir); }, // 손가락은 아래에서 닿는 순간 옮긴다. 여기는 키보드로 누른 것(detail이 0)
      store: () => storeItem(e.sel) && sfx('place'),
      sell: () => askSell(e.sel != null ? { id: e.sel } : { type: e.place }),
      upgrade: () => askUpgrade(e.sel),
      more: () => tryOut(e.place) && sfx('tap'),
      fill: () => askPaintAll(e.floor),
      buy: () => {
        const { kind, type } = e.pending;
        // 보관함에서 꺼낸 것은 남은 것을 이어서 놓는다. 산 것은 '하나 더'를 눌러야 또 산다(연달아 눌러 두 번 사지 않게).
        if (confirmPending() && kind === 'furn' && kept(type) && tryOut(type)) e.pending.next = { ...e.pending };
      },
      cancel: () => { if (e.pending.kind === 'furn') letGo(); else e.pending = null; },
    })[el.dataset.act]();
    render();
  });
  // 화살표는 닿는 순간 옮긴다. 아이폰은 빠르게 이어 누르면 click을 빠뜨린다.
  const step = dir => sfx(nudge(...ARROWS[dir].slice(2)) ? 'tap' : 'err');
  $('editInfo').addEventListener('pointerdown', ev => {
    const el = ev.target.closest('[data-act="nudge"]');
    if (el && !el.disabled) { step(el.dataset.dir); render(); }
  });
  $('editOpen').addEventListener('click', () => { showList(); render(); });
  $('editFold').addEventListener('click', () => { G.edit.open = false; sfx('tap'); render(); });
  $('editUndo').addEventListener('click', () => { undoEdit(); render(); });
  // 자리에 올려 둔 채로 마치면 놓이지도 사지지도 않는다. 말없이 사라진 것처럼 보이지 않게 알려 준다.
  // next는 이어서 놓으라고 저절로 올라온 것의 처음 자리다. 손대지 않았으면 알리지 않는다.
  $('editDone').addEventListener('click', () => {
    sfx('tap');
    const p = G.edit.pending, info = pendingInfo(), untouched = p?.next && p.next.x === p.x && p.next.y === p.y;
    if (info && info.gain == null && !untouched) toast(info.cost ? '구매 확정을 누르지 않아서 사지 않았어요' : `${josa(info.name, '은', '는')} 놓지 않아서 보관함에 그대로 있어요`);
    close();
  });

  return { open, close, back, render };
}
