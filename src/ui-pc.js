// PC방 요리 창의 "간식" 칸과 "손님" 칸(ui-cook.js가 연다): 간식과 음료 채우기, 손님마다 좋아하는 자리.
import { G, levelIn, josa } from './game.js';
import { FURN, PC_PURPOSES, PC_ORDER_COST } from './data.js';
import { pcOrder, pcRefill } from './pc.js';
import { setText } from './dom.js';

export const PC_STOCK_NAMES = { snack: '간식', drink: '음료' };

export function createPcUI({ icon }) {
  const stations = Object.keys(PC_ORDER_COST).map(kind => ({ kind, id: Object.keys(FURN).find(id => FURN[id].pcService === kind) }));
  const picture = { snack: 'f_chips', drink: 'f_coolpis' };

  const stockRow = ({ kind }) => `<div class="row">
      <img class="px" src="${icon(picture[kind])}" alt="">
      <span class="meta"><b>${PC_STOCK_NAMES[kind]}</b><small data-left="${kind}"></small></span>
      <button type="button" class="btn" data-act="order" data-kind="${kind}"></button>
    </div>`;
  const stock = {
    html: () => `<p class="muted">손님이 자리에서 찾는 것들이에요. 가게의 선반과 냉장고를 눌러도 채워져요.</p>${stations.map(stockRow).join('')}`,
    live() {
      for (const { kind, id } of stations) {
        const label = document.querySelector(`[data-left="${kind}"]`), f = FURN[id], left = G.state.pcStock[kind];
        const placed = G.state.items.some(it => it.type === id);
        setText(label, placed ? `${left}개 남았어요` : levelIn('pc') < f.lv ? `레벨 ${f.lv}에 ${josa(f.name, '이', '가')} 열려요` : `${josa(f.name, '을', '를')} 놓으면 팔 수 있어요`);
        const fill = label.closest('.row').querySelector('button');
        fill.hidden = !placed;
        const { n, cost } = pcRefill(kind);
        fill.disabled = n <= 0;
        setText(fill, n > 0 ? `${n}개 채우기 · ${cost}코인` : '가득 찼어요');
      }
    },
    actions: { order: el => pcOrder(el.dataset.kind) },
  };

  function likeRow({ label, likes }) {
    const seat = likes || 'any', [id, f] = Object.entries(FURN).find(([, f]) => f.pcSeat === seat);
    const n = G.state.items.filter(it => it.type === id).length, lv = levelIn('pc');
    const state = n ? `${n}자리 있어요` : lv < f.lv ? `레벨 ${f.lv}에 열려요` : '꾸미기에서 놓을 수 있어요';
    return `<div class="row">
      <img class="px" src="${icon(`pi_seat_${seat}`)}" alt="">
      <span class="meta"><b>${label}</b><small>${likes ? `${f.name} · ${state}` : '아무 자리나 좋아해요'}</small></span>
    </div>`;
  }
  const guests = () => `<p class="muted">좋아하는 자리에 앉히면 하트를 하나 더 받아요.</p>${Object.values(PC_PURPOSES).map(likeRow).join('')}`;
  return { stock, guests };
}
