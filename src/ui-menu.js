// 나만의 메뉴 만들기: 이름과 등급을 정하고, 16×16 아이콘을 직접 그린다.
// 라면(PC방), 떡볶이(분식), 샴푸(목욕탕), 음료(카페), 옷(옷가게)은 고르기만 하면 이름과 그림이 저절로 나온다(mix.js). 그 위에 더 그려도 된다. 분식, 카페, 옷가게에서는 처음부터 직접 그릴 수도 있다.
import { G, level, saveCustom, deleteCustom, save, josa, basePrice } from './game.js';
import { CUSTOM_TIERS, CUSTOM_NAME_MAX, SHOP_TYPES, fmtTime, ownWord, tierIn } from './data.js';
import { PAL, ICON_COLORS, ICON_SIZE, ICON_TEMPLATES, setSprite } from './sprites.js';
import { MIXES, cleanMix } from './mix.js';
import { $, esc } from './dom.js';
import { sfx } from './sfx.js';

const ERASER = '.';
const COLOR_NAMES = {
  w: '흰색', c: '크림색', y: '노랑', a: '살구색', o: '주황', r: '빨강', R: '진한 빨강', p: '분홍',
  n: '초록', N: '진한 초록', u: '하늘색', b: '갈색', B: '진한 갈색', l: '연한 회색', g: '회색', K: '검정',
};
const MAX_UNDO = 30;

export function createMenuUI({ toast, openSheet }) {
  // id가 없으면 새 메뉴. 저장하거나 지우면 onDone을 부른다. byHand: 고르기 대신 직접 그린다(둘 다 되는 가게에서)
  function openEditor(id, onDone, byHand = false) {
    const existing = G.state.custom.find(c => c.id === id);
    const words = SHOP_TYPES[G.state.type].custom, both = words.mix && words.templates && !existing; // 새로 만들 때 고르기와 직접 그리기 가운데 정한다
    const maker = words.mix && !byHand && (existing?.mix || !existing || !words.templates) ? MIXES[words.mix] : null;
    const mix = maker && cleanMix(words.mix, existing?.mix), own = maker ? maker.word : ownWord(G.state.type); // 고른 것, 메뉴·옷처럼 만드는 것을 부르는 말
    let px = (existing ? existing.px : mix ? maker.rows(mix) : ICON_TEMPLATES[words.templates[0]].rows).map(row => [...row]);
    let tier = existing ? existing.tier : 'quick';
    let color = 'r';
    const undo = [];
    const scratch = {}; // 미리보기를 그릴 임시 그림판
    const lv = level(), { unit } = SHOP_TYPES[G.state.type];

    const tiers = Object.keys(CUSTOM_TIERS).map(tid => {
      const t = tierIn(G.state.type, tid), locked = t.lv > lv;
      return `<button type="button" class="card" data-act="tier" data-id="${tid}" ${locked ? 'disabled' : ''}>
        <b>${words.tiers[tid]}</b>${locked ? `<small>Lv ${t.lv}</small>`
    : `<small>${fmtTime(t.time)} · ${t.n}${unit}</small><small>재료 ${t.cost}</small><small>${unit}당 ${basePrice(t)}</small>`}</button>`;
    }).join('');
    const swatches = `<button type="button" class="swatch eraser" data-act="color" data-c="${ERASER}" aria-label="지우개"></button>`
      + ICON_COLORS.map(c => `<button type="button" class="swatch" data-act="color" data-c="${c}" style="background:${PAL[c]}" aria-label="${COLOR_NAMES[c]}"></button>`).join('');
    const templates = mix ? '' : words.templates.map(tid =>
      `<button type="button" class="btn" data-act="template" data-id="${tid}">${ICON_TEMPLATES[tid].name}</button>`).join('');
    const drawing = `
      <div class="draw">
        <div class="paper"><canvas id="iconCanvas" width="${ICON_SIZE}" height="${ICON_SIZE}" aria-label="아이콘을 그리는 칸"></canvas></div>
        <div class="draw-side">
          ${mix ? '' : '<img class="px" id="iconPreview" alt="가게에서 보이는 모습"><small class="muted">가게에서 보이는 모습</small>'}
          <button type="button" class="btn" data-act="undo">되돌리기</button>
        </div>
      </div>
      <div class="swatches" role="group" aria-label="색">${swatches}</div>`;
    // 토핑 단추의 그림: 얹는 그림을 그대로 쓴다.
    const topping = (id, { rows }) => {
      const blank = '.'.repeat(rows[0].length + 2);
      setSprite(scratch, id, [blank, ...rows.map(r => `.${r}.`), blank]);
      return scratch[id].toDataURL();
    };
    const soft = name => (name.length === 4 ? `${name.slice(0, 2)}<wbr>${name.slice(2)}` : name); // 좁은 칸에서 멜빵/바지로 나뉘게 한다
    const choices = (group, card) => Object.entries(group.options).map(([oid, o]) =>
      `<button type="button" ${card ? 'class="card" ' : ''}data-act="pick" data-group="${group.key}" data-id="${oid}">${card ? `<img class="px" src="${topping(oid, o)}" alt=""><b>${soft(o.name)}</b>` : o.name}</button>`).join('');
    // 하나만 고르는 것은 글자 단추로, 여러 개를 고르거나(max) 그림이 있는 것(cards)은 그림 단추로 보여 준다.
    const asCards = gr => gr.max || gr.cards;
    const picture = mix ? `
      <div class="mix">
        <img class="px" id="iconPreview" alt="만들 ${own}의 모습">
        <div>${maker.groups.filter(gr => !asCards(gr)).map(gr => `
          <h3 class="sheet-section-title">${gr.name}</h3>
          <div class="segments">${choices(gr)}</div>`).join('')}
        </div>
      </div>
      ${maker.groups.filter(asCards).map(gr => `
      <h3 class="sheet-section-title">${gr.name}${gr.max ? ` (${gr.max}개까지)` : ''}</h3>
      <div class="tops${Object.keys(gr.options).length === 5 ? ' five' : ''}">${choices(gr, true)}</div>`).join('')}
      ${maker.note ? `<p class="muted">${maker.note}</p>` : ''}`
      : `
      <h3 class="sheet-section-title">아이콘 그리기</h3>${drawing}
      <p class="muted">밑그림을 고르면 지금 그림이 바뀌어요. 잘못 눌렀으면 되돌리기를 누르세요.</p>
      <div class="wrap">${templates}</div>`;

    openSheet(existing ? `${own} 고치기` : `나만의 ${own} 만들기`, `
      ${both ? `<div class="segments">${[['0', `${MIXES[words.mix].word} 고르기`], ['1', '직접 그리기']].map(([v, label]) => `<button type="button" class="${(v === '1') === byHand ? 'on' : ''}" data-act="mode" data-v="${v}">${label}</button>`).join('')}</div>` : ''}
      ${mix ? picture : ''}
      <label class="field">${own} 이름${mix ? ' (비워 두면 이대로 붙어요)' : ''}<input id="menuName" maxlength="${CUSTOM_NAME_MAX}" value="${esc(existing ? existing.name : '')}" placeholder="${mix ? '' : `예) ${words.sample}`}" autocomplete="off"></label>
      <h3 class="sheet-section-title">등급</h3>
      <div class="tiers">${tiers}</div>
      ${mix ? `<details class="more"><summary>그림 직접 더 그리기</summary>${drawing}<p class="muted">위에서 다른 것을 고르면 그림을 새로 그려요.</p></details>` : picture}
      <hr>
      <div class="pair">
        <button type="button" class="btn primary" data-act="keep">저장</button>
        ${existing ? `<button type="button" class="btn danger" data-act="remove">${own} 지우기</button>` : ''}
      </div>`, {
      actions: {
        tier(el) { tier = el.dataset.id; mark(); },
        color(el) { color = el.dataset.c; mark(); },
        template(el) { remember(); px = ICON_TEMPLATES[el.dataset.id].rows.map(row => [...row]); redraw(); },
        mode(el) { sfx('tap'); openEditor(null, onDone, el.dataset.v === '1'); },
        pick(el) {
          const { group: key, id: picked } = el.dataset, { name, max } = maker.groups.find(gr => gr.key === key);
          if (!max) { remix({ [key]: picked }); return; }
          const on = mix[key].includes(picked);
          if (!on && mix[key].length >= max) { toast(`${josa(name, '은', '는')} ${max}개까지 얹을 수 있어요`); sfx('err'); return; }
          remix({ [key]: on ? mix[key].filter(x => x !== picked) : [...mix[key], picked] });
        },
        undo() {
          if (!undo.length) return;
          const old = undo.pop();
          px = old.px;
          if (mix) Object.assign(mix, old.mix);
          mark();
          redraw();
        },
        keep() {
          // 골라서 만들 때 이름을 비워 두면 고른 것에 어울리는 이름이 붙는다.
          const name = $('menuName').value.trim() || (mix ? maker.title(mix) : '');
          if (!saveCustom({ id, name, tier, px: px.map(row => row.join('')), mix })) return;
          save();
          sfx('done');
          toast(`${josa(name, '을', '를')} 저장했어요`);
          onDone();
        },
        remove(el) {
          if (!el.dataset.sure) {
            el.dataset.sure = '1';
            el.textContent = '한 번 더 누르면 지워져요';
            return;
          }
          if (!deleteCustom(id)) return;
          save();
          onDone();
        },
      },
    });

    const canvas = $('iconCanvas'), g = canvas.getContext('2d');
    function redraw() {
      g.clearRect(0, 0, ICON_SIZE, ICON_SIZE);
      px.forEach((row, y) => row.forEach((ch, x) => {
        if (ch === ERASER) return;
        g.fillStyle = PAL[ch];
        g.fillRect(x, y, 1, 1);
      }));
      setSprite(scratch, 'preview', px.map(row => row.join('')));
      $('iconPreview').src = scratch.preview.toDataURL();
    }
    // 고른 등급과 색에 표시를 한다.
    function mark() {
      for (const el of document.querySelectorAll('#sheetBody [data-act="tier"]')) el.classList.toggle('on', el.dataset.id === tier);
      for (const el of document.querySelectorAll('#sheetBody .swatch')) el.classList.toggle('on', el.dataset.c === color);
      if (!mix) return;
      for (const el of document.querySelectorAll('#sheetBody [data-act="pick"]')) el.classList.toggle('on', [mix[el.dataset.group]].flat().includes(el.dataset.id));
      $('menuName').placeholder = maker.title(mix);
    }
    // 고른 것을 바꾸고 그림을 새로 그린다.
    function remix(change) {
      sfx('tap');
      remember();
      Object.assign(mix, change);
      px = maker.rows(mix).map(row => [...row]);
      mark();
      redraw();
    }
    function remember() {
      undo.push({ px: px.map(row => [...row]), mix: { ...mix } });
      if (undo.length > MAX_UNDO) undo.shift();
    }
    function paintAt(e) {
      const r = canvas.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) / r.width * ICON_SIZE), y = Math.floor((e.clientY - r.top) / r.height * ICON_SIZE);
      if (x < 0 || y < 0 || x >= ICON_SIZE || y >= ICON_SIZE || px[y][x] === color) return;
      px[y][x] = color;
      redraw();
    }
    let pressed = false;
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      remember();
      pressed = true;
      paintAt(e);
    });
    canvas.addEventListener('pointermove', e => { if (pressed) paintAt(e); });
    canvas.addEventListener('pointerup', () => { pressed = false; });
    canvas.addEventListener('pointercancel', () => { pressed = false; });

    mark();
    redraw();
  }

  return { openEditor };
}
