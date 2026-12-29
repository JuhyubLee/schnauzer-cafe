// PC방의 요리 창(ui.js의 openCook)에 덧붙는 부분: 간식과 음료 채우기, 손님마다 좋아하는 자리, 하는 법.
import { G, levelIn, josa } from './game.js';
import { FURN, PC_PURPOSES, PC_ORDER_COST } from './data.js';
import { pcOrder, pcRefill } from './pc.js';
import { setText } from './dom.js';

export const PC_STOCK_NAMES = { snack: '간식', drink: '음료' };
// 하는 법 한 줄씩: [그림, 글]. 게임 안내에도 같은 글을 보여 준다.
export const PC_STEPS = [
  ['here', '손님이 오면 반짝이는 자리를 눌러 앉혀요. 손님을 끌어다 놓아도 돼요.'],
  ['f_ramen', '라면 조리기로 음식을 만들어 두면 손님이 자리에서 시켜요.'],
  ['f_chips', '말풍선이 뜬 손님을 누르면 필요한 것을 가져다줘요.'],
  ['pi_fix', '멈춘 컴퓨터는 톡톡 세 번 누르면 고쳐져요.'],
  ['pi_clean', '먹고 간 자리는 눌러서 치워요. 치워야 다음 손님이 앉아요.'],
  ['heart', '하트 두 개를 채운 손님은 팁을 주고 단골이 돼요.'],
];

export function createPcUI({ icon }) {
  const stations = Object.keys(PC_ORDER_COST).map(kind => ({ kind, id: Object.keys(FURN).find(id => FURN[id].pcService === kind) }));
  const picture = { snack: 'f_chips', drink: 'f_coolpis' };

  function stockRow({ kind }) {
    return `<div class="row">
      <img class="px" src="${icon(picture[kind])}" alt="">
      <span class="meta"><b>${PC_STOCK_NAMES[kind]}</b><small data-left="${kind}"></small></span>
      <button type="button" class="btn" data-act="order" data-kind="${kind}"></button>
    </div>`;
  }
  function likeRow({ label, likes }) {
    const seat = likes || 'any', [id, f] = Object.entries(FURN).find(([, f]) => f.pcSeat === seat);
    const n = G.state.items.filter(it => it.type === id).length, lv = levelIn('pc');
    const state = n ? `${n}자리 있어요` : lv < f.lv ? `레벨 ${f.lv}에 열려요` : '꾸미기에서 놓을 수 있어요';
    return `<div class="row">
      <img class="px" src="${icon(`pi_seat_${seat}`)}" alt="">
      <span class="meta"><b>${label}</b><small>${likes ? `${f.name} · ${state}` : '아무 자리나 좋아해요'}</small></span>
    </div>`;
  }

  const section = () => ({
    html: `<div class="stack">
      <h3 class="sheet-section-title" id="pcStock">간식과 음료</h3>
      ${stations.map(stockRow).join('')}
      <h3 class="sheet-section-title">손님이 좋아하는 자리</h3>
      ${Object.values(PC_PURPOSES).map(likeRow).join('')}
      <h3 class="sheet-section-title">이렇게 해요</h3>
      <ul class="list">${PC_STEPS.map(([img, text]) => `<li><img class="px" src="${icon(img)}" alt=""><span>${text}</span></li>`).join('')}</ul>
    </div>`,
    live() {
      for (const { kind, id } of stations) {
        const label = document.querySelector(`[data-left="${kind}"]`), f = FURN[id], stock = G.state.pcStock[kind];
        const placed = G.state.items.some(it => it.type === id);
        setText(label, placed ? `${stock}개 남았어요` : levelIn('pc') < f.lv ? `레벨 ${f.lv}에 ${josa(f.name, '이', '가')} 열려요` : `${josa(f.name, '을', '를')} 놓으면 팔 수 있어요`);
        const fill = label.closest('.row').querySelector('button');
        fill.hidden = !placed;
        const { n, cost } = pcRefill(kind);
        fill.disabled = n <= 0;
        setText(fill, n > 0 ? `${n}개 채우기 · ${cost}코인` : '가득 찼어요');
      }
    },
    actions: { order: el => pcOrder(el.dataset.kind) },
  });
  return { section };
}
