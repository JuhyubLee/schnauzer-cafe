// 손님마다 사정이 다른 가게(분식, 목욕탕)의 요리 창(ui.js의 openCook)에 덧붙는 부분: 어떤 손님이 오는지, 하는 법.
import { G, levelIn, josa, hasSeat } from './game.js';
import { FURN, GUESTS, bringsGuest, shopOf } from './data.js';
import { stationOf } from './care.js';

// 하는 법 한 줄씩: [그림, 글]. 게임 안내에도 같은 글을 보여 준다.
export const CARE_STEPS = {
  bunsik: [
    ['f_tteok', '화구로 음식을 만들어 두고, 말풍선이 뜬 손님을 누르면 가져다줘요.'],
    ['i_water', '매운 음식을 먹은 손님은 불을 뿜어요. 누르면 물을 가져다줘요.'],
    ['i_radish', '단무지를 찾는 손님도 누르기만 하면 돼요.'],
    ['skewer', '어묵을 다 먹은 손님을 누르면 꼬치를 세고 돈을 받아요.'],
    ['heart', '가만히 두면 친구가 대신 해 줘요. 못 챙겨도 팁만 못 받아요.'],
  ],
  bath: [
    ['f_berryshampoo', '샴푸 솥으로 샴푸를 만들어 두고, 말풍선이 뜬 손님을 누르면 샴푸를 줘요.'],
    ['bt_foam3_pink', '거품이 나면 문질러 보세요. 왕관까지 키우면 값을 더 받고 단골이 돼요. 안 문질러도 깨끗이 씻겨요.'],
    ['dryroom', '다 씻은 손님은 드라이룸에서 말라요. 뽀송하게 부풀면 눌러서 문을 열어 줘요.'],
    ['i_towel', '수건, 오리, 빗, 리본, 사진도 말풍선이 뜨면 누르기만 하면 돼요.'],
    ['pi_fix', '고양이가 거품을 묻힌 채 도망치면 눌러서 잡아요.'],
    ['heart', '가만히 두면 친구가 대신 해 줘요. 못 챙겨도 팁만 못 받아요. 샴푸가 없으면 맹물로 씻고 조금만 내요.'],
    ['i_tub', '우리 친구도 하루 한 번 씻길 수 있어요. 친구 창에서 씻기기를 눌러요.'],
  ],
};
// 까닭만 봐서는 알 수 없는 손님에게 붙이는 말
const EXTRA = { meal: '의자에 앉아서 한 그릇 먹고 가요', spicy: '매운 음식을 만들어 두면 와요', walk: '흙투성이로 와서 씻고 말리고 가요' };
const PLAIN = { spicy: 'f_buldak', walk: 'bathtub' }; // 가구 없이도 오는 손님의 그림(안 적으면 주먹밥)

export function createCareUI({ icon }) {
  // 그 손님이 오는 데 필요한 가구. 스툴에 앉는 손님 가운데는 없는 손님도 있다.
  const needs = ({ needs: need, seat }) => (need || seat) && Object.entries(FURN).find(([, f]) => bringsGuest(G.state.type, f) && [f.role, f.sits, f.station].includes(need || seat));
  function guestRow([id, k]) {
    const [type, f] = needs(k) || [], placed = !!f && G.state.items.some(it => it.type === type);
    const ready = !f || (f.role ? !!stationOf(f.role) : f.sits ? hasSeat(f.sits) : placed); // 의자는 테이블 옆에 있어야 앉을 수 있다
    const text = !f ? EXTRA[id] : ready ? `${f.name} 덕분에 와요`
      : placed ? `${josa(f.name, '을', '를')} 테이블 옆에 붙여 놓으면 와요`
      : levelIn(shopOf(f)) < f.lv ? `레벨 ${f.lv}에 ${josa(f.name, '이', '가')} 열려요` : `${josa(f.name, '을', '를')} 놓으면 와요`;
    return `<div class="row ${ready ? '' : 'locked'}">
      <img class="px" src="${icon(f ? f.sprite : PLAIN[id] || 'f_riceball')}" alt="">
      <span class="meta"><b>${k.label}</b><small>${text}</small></span>
    </div>`;
  }

  const section = () => ({
    html: `<div class="stack">
      <h3 class="sheet-section-title">어떤 손님이 오나요</h3>
      ${Object.entries(GUESTS[G.state.type]).map(guestRow).join('')}
      <h3 class="sheet-section-title">이렇게 해요</h3>
      <ul class="list">${CARE_STEPS[G.state.type].map(([img, text]) => `<li><img class="px" src="${icon(img)}" alt=""><span>${text}</span></li>`).join('')}</ul>
    </div>`,
    live() {},
  });
  return { section };
}
