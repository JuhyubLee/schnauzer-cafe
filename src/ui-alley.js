// 골목 창: 여섯 가게의 앞모습을 보고 옮겨 다니고, 조건이 되면 새 가게를 연다. 아래의 골목 단추나 가게 안의 문을 눌러 연다.
import { G, shopOfType, shopNo, openError, openShop, switchShop, furnOf, josa, managerOf, awaySales, doneIn, recipeOf } from './game.js';
import { SHOP_TYPES, SHOP_NAME_MAX, SHOP_RECIPES, RECIPE, levelOf, shopWords } from './data.js';
import { $, esc, setText } from './dom.js';
import { sfx } from './sfx.js';
import { drawAlley } from './render-alley.js';

export function createAlleyUI({ atlas, icon, coin, toast, news, openSheet, closeSheet, refresh, renderer, openVisit, sendInvite }) {
  // 창가에 놓을 그림: 만들어 둔 것 가운데 많은 것부터 둘. 모자라면 그 가게의 기본 메뉴로 채운다.
  function goodsOf(shop) {
    const made = Object.entries(shop.stock).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([id]) => RECIPE[id]?.icon || (shop === G.state && recipeOf(id)?.icon)).filter(Boolean);
    return [...new Set([...made, ...SHOP_RECIPES[shop.type].slice(1, 3).map(r => r.icon)])].slice(0, 2);
  }
  // 그 가게의 소식: 지금 있는 가게, 다 된 것, 점장이 판 것
  function flagOf(type) {
    const shop = shopOfType(type);
    if (!shop) return readyToOpen(type) ? '열 수 있어요' : '';
    if (shop === G.state) return '지금 여기';
    const done = doneIn(shop), sold = awaySales(type);
    return done ? `다 됐어요 ${done}` : sold ? `${sold.n}번 팔았어요` : '';
  }
  // 여는 조건(앞 가게의 레벨)이 됐는지. 코인이 모자라면 개업하기를 눌렀을 때 알려 준다.
  function readyToOpen(type) {
    const { after, lv } = SHOP_TYPES[type].opens || {}, from = after && !shopOfType(type) && shopOfType(after);
    return !!from && levelOf(from.xp) >= lv;
  }

  function open() {
    const types = Object.keys(SHOP_TYPES), sky = renderer.sky(), dark = (G.home || G.state).dim === false ? 0 : sky.dark;
    const lots = types.map(type => {
      const cfg = SHOP_TYPES[type], shop = shopOfType(type), from = !shop && shopOfType(cfg.opens.after);
      return {
        type, open: !!shop, goods: shop ? goodsOf(shop) : [], keeper: managerOf(type)?.species, pet: shop === G.state && G.state.pets.find(p => !p.post)?.species,
        name: shop ? shop.shopName : `${shopNo(type)}호점 ${cfg.name}`,
        sub: shop ? `Lv ${levelOf(shop.xp)} · ${coin(shop.coins)}` : from ? `${SHOP_TYPES[from.type].name} 레벨 ${levelOf(from.xp)} / ${cfg.opens.lv}` : '앞 가게를 먼저 열어요',
      };
    });
    const next = types.find(readyToOpen), cfg = SHOP_TYPES[next];
    const opening = next ? `<div class="stack" id="opening">
        <h3 class="sheet-section-title">${shopNo(next)}호점 ${josa(cfg.name, '을', '를')} 열 수 있어요</h3>
        <p class="muted">${cfg.trait}</p>
        <label class="field">새 가게 이름<input id="openName" maxlength="${SHOP_NAME_MAX}" placeholder="우리 ${cfg.name}" autocomplete="off"></label>
        <button type="button" class="btn primary big" data-act="open" data-id="${next}">개업하기 ${coin(cfg.opens.price)}</button>
        <p class="muted">개업 비용은 ${shopNo(cfg.opens.after)}호점 지갑에서 내요. 새 가게는 코인 100개로 처음부터 키워요. 동물 친구, 옷, 도장, 보관한 가구는 가게들이 같이 써요.</p>
      </div>` : '';
    openSheet('꼬순내 골목', `<div class="alley${dark > 0.5 ? ' night' : ''}"><canvas id="alleyCv" aria-hidden="true"></canvas>
        <div class="lots">${lots.map(l => `<button type="button" data-act="lot" data-id="${l.type}"><span class="flag${l.type === G.state.type ? ' here' : ''}" data-flag="${l.type}"></span><b>${esc(l.name)}</b><small>${l.sub}</small></button>`).join('')}</div>
      </div>
      ${opening}
      <div class="pair"><button type="button" class="btn primary" data-act="visit">친구 가게 놀러 가기</button><button type="button" class="btn" data-act="invite">우리 가게 초대장</button></div>
      <p class="muted">가게 화면에서 옆으로 밀어도 옆 가게로 가요.${G.state.others.length ? ' 가게마다 코인과 레벨이 따로이고, 손님은 들어가 있는 가게에만 와요. 친구 창에서 점장을 맡기면 다른 가게에 만들어 둔 것도 천천히 팔아 줘요.' : ''}</p>`, {
      live() {
        for (const el of document.querySelectorAll('[data-flag]')) { const text = flagOf(el.dataset.flag); el.hidden = !text; setText(el, text); }
      },
      actions: {
        visit() { sfx('tap'); openVisit(); },
        invite() { sfx('tap'); sendInvite(); },
        lot(el) {
          const type = el.dataset.id;
          if (type === G.state.type) { sfx('tap'); closeSheet(); return; }
          if (!shopOfType(type)) {
            if (type === next) { sfx('tap'); $('opening').scrollIntoView({ block: 'start' }); } else { toast(openError(type)); sfx('err'); }
            return;
          }
          if (!switchShop(type)) return;
          sfx('tap');
          closeSheet();
          refresh();
          // 점장이 그동안 판 소식이 먼저 떴으면 그 뒤에 이어서 보여 준다(toast는 앞의 알림을 덮는다)
          news(`${shopNo(type)}호점 ${G.state.shopName}에 왔어요`);
        },
        // 코인이 드는 일이라 같은 단추를 한 번 더 눌러야 연다.
        open(el) {
          const type = el.dataset.id;
          if (!el.dataset.sure) {
            const err = openError(type);
            if (err) { toast(err); sfx('err'); return; }
            el.dataset.sure = '1';
            el.textContent = '한 번 더 누르면 가게를 열어요';
            return;
          }
          const name = $('openName').value.trim() || $('openName').placeholder;
          if (!openShop(type, name)) { open(); return; }
          sfx('level');
          closeSheet();
          refresh();
          toast(`${shopNo(type)}호점을 열었어요! ${SHOP_TYPES[type].pc ? '곧 첫 손님이 와요' : SHOP_TYPES[type].bath ? '샴푸 솥을 눌러 첫 비누를 만들어 보세요'
            : `${josa(furnOf('stove').name, '을', '를')} 눌러 처음 팔 것을 ${shopWords(type).first} 보세요`}`);
        },
      },
    });
    drawAlley($('alleyCv'), atlas, lots, sky, dark);
  }
  return { open };
}
