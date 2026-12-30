// 손님마다 사정이 다른 가게(분식, 카페, 목욕탕)의 요리 창 "손님" 칸(ui-cook.js가 연다): 어떤 손님이 오고, 무엇을 놓으면 더 오는지.
import { G, levelIn, josa, hasSeat, hasPairSeat } from './game.js';
import { FURN, GUESTS, guestOf, shopOf } from './data.js';
import { stationOf } from './care.js';

// 가구 없이도 오는 손님: 가게마다 [그림, 하는 일]
const PLAIN = {
  bunsik: { meal: ['f_riceball', '의자에 앉아서 한 그릇 먹고 가요'], spicy: ['f_buldak', '매운 음식을 만들어 두면 와요'] },
  bath: { walk: ['bathtub', '흙투성이로 와서 씻고 말리고 가요'] },
  cafe: { rest: ['i_coffee', '커피 한 잔을 부탁해요. 꾹 누르면 그림이 그려져요'], fan: ['petboard', '우리 친구를 찾아요. 직원 소개판을 놓으면 더 자주 와요'], pair: ['i_half', '테이블 양쪽에 의자를 놓으면 둘이 마주 앉아요'] },
};

export function createCareUI({ icon }) {
  // 그 손님이 오는 데 필요한 가구. 스툴에 앉는 손님 가운데는 없는 손님도 있다.
  const needs = ({ needs: need, seat }) => (need || seat) && Object.entries(FURN).find(([, f]) => guestOf(G.state.type, f) && [f.role, f.sits, f.station].includes(need || seat));
  function guestRow([id, k]) {
    const [type, f] = needs(k) || [], [img, does] = PLAIN[G.state.type][id] || [], placed = !!f && G.state.items.some(it => it.type === type);
    const ready = !f ? !k.both || hasPairSeat() : f.role ? !!stationOf(f.role) : f.sits ? hasSeat(f.sits) : placed; // 의자는 테이블 옆에 있어야 앉을 수 있다
    const text = !f ? does : ready ? `${f.name} 덕분에 와요`
      : placed ? `${josa(f.name, '을', '를')} 테이블 옆에 붙여 놓으면 와요`
      : levelIn(shopOf(f)) < f.lv ? `레벨 ${f.lv}에 ${josa(f.name, '이', '가')} 열려요` : `${josa(f.name, '을', '를')} 놓으면 와요`;
    return `<div class="row ${ready ? '' : 'locked'}">
      <img class="px" src="${icon(f ? f.sprite : img)}" alt="">
      <span class="meta"><b>${k.label}</b><small>${text}</small></span>
    </div>`;
  }
  return { guests: () => Object.entries(GUESTS[G.state.type]).map(guestRow).join('') };
}
