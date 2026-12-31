// 손님 도감: 이 가게에서 만난 손님의 얼굴과 하트. 얼굴 하나가 한 사람이다(data.js의 GUEST_NAMES).
import { G, guestBook, save, shopNo, shopOfType, josa } from './game.js';
import { GUEST_NAMES, GUEST_MILESTONES, GUEST_TINTS, PETS, SHOP_TYPES, TINTS, dayKey } from './data.js';
import { esc } from './dom.js';
import { sfx } from './sfx.js';

export function createGuestUI({ icon, openSheet, toast, renderer }) {
  const met = () => guestBook().length;
  const best = () => [...guestBook()].sort((a, b) => b.visits - a.visits)[0]; // 가장 자주 온 손님
  const face = look => `<span class="face"><img class="px" src="${renderer.faceURL(look)}" alt=""></span>`;
  const stageOf = visits => GUEST_MILESTONES.filter(m => visits >= m.visits).length;
  const dayText = day => { const [, m, d] = day.split('-').map(Number); return day === dayKey() ? '오늘' : `${m}월 ${d}일`; };

  // pick: 자세히 볼 손님의 얼굴 번호. 안 주면 가장 자주 온 손님
  function open(pick = best()?.look, again = false) {
    const { type } = G.state, known = new Map(guestBook().map(g => [g.look, g]));
    const cards = GUEST_NAMES.map((name, look) => {
      const g = known.get(look);
      if (!g) return '<button type="button" class="card none" disabled><span class="face">?</span><b>아직</b></button>';
      const stage = stageOf(g.visits);
      return `<button type="button" class="card ${look === pick ? 'on' : ''}" aria-pressed="${look === pick}" data-act="look" data-id="${look}">${face(look)}<b>${name}</b>
        <span class="hearts" aria-label="하트 ${stage}개">${GUEST_MILESTONES.map((_, i) => `<img class="px ${i < stage ? '' : 'off'}" src="${icon('heart')}" alt="">`).join('')}</span></button>`;
    }).join('');
    openSheet('손님 도감', `<p class="muted">${shopNo(type)}호점 ${SHOP_TYPES[type].name}에서 만난 손님 <b>${met()}/${GUEST_NAMES.length}</b> · 별을 달고 다시 온 손님을 챙기면 하트가 차고 도장을 받아요</p>
      <div class="faces">${cards}</div>${known.has(pick) ? detail(known.get(pick)) : ''}
      ${met() ? '<button type="button" class="btn" data-act="clear">도감 비우기</button>' : ''}`, {
      keepScroll: again,
      actions: {
        look(el) { sfx('tap'); open(Number(el.dataset.id), true); document.querySelector('.who').scrollIntoView({ block: 'nearest' }); },
        clear(el) {
          if (!el.dataset.sure) { el.dataset.sure = '1'; el.textContent = '한 번 더 누르면 이 가게의 도감이 지워져요'; return; }
          G.state.guestBook = [];
          save();
          open();
          toast('손님 도감을 비웠어요');
        },
      },
    });
  }
  // 좋아하는 색: 옷가게에서 골라 주다가 맞히면 알게 된다. 그 사람의 취향이라 다른 가게의 도감에도 보인다.
  function tintText(look) {
    const [name, color] = TINTS[GUEST_TINTS[look]];
    if (shopOfType('clothes')?.guestBook.some(g => g.look === look && g.tint)) return `<p>좋아하는 색은 <i class="tint" style="background:${color}"></i> ${name}</p>`;
    return G.state.type === 'clothes' ? '<p class="muted">좋아하는 색은 골라 주다 보면 알게 돼요</p>' : '';
  }
  function detail({ look, name, visits, favorite, pet, lastDay }) {
    const stage = GUEST_MILESTONES[stageOf(visits) - 1], next = GUEST_MILESTONES.find(m => m.visits > visits);
    return `<div class="who">${face(look)}<div>
        <b>${name} · ${stage.name}</b>
        ${favorite?.name ? `<p>${esc(josa(favorite.name, '을', '를'))} 자주 찾아요</p>` : ''}
        ${PETS[pet] ? `<p>${josa(PETS[pet].name, '과', '와')} 같이 와요</p>` : ''}
        ${tintText(look)}
        <p class="muted">지금까지 ${visits}번 만났어요${lastDay ? ` · 마지막은 ${dayText(lastDay)}` : ''}</p>
        <p class="muted">${next ? `${next.visits - visits}번 더 챙기면 '${next.name}'${josa(next.name, '이', '가').slice(next.name.length)} 되고 도장 ${next.stamps}개를 받아요` : '도장을 모두 받았어요'}</p>
      </div></div>`;
  }
  // 우리 가게 창의 단추에 쓸 얼굴: 가장 자주 온 손님, 아직 없으면 첫 손님
  const cover = () => renderer.faceURL(best()?.look ?? 0);
  return { open, count: () => `${met()}/${GUEST_NAMES.length}명`, cover };
}
