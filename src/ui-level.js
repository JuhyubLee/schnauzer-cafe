// 레벨 창(위쪽의 레벨을 누르면)과 레벨 업 축하 창.
import { G, level, unlocksAt } from './game.js';
import { TOP_LEVEL, levelXp, levelReward, ownWord } from './data.js';

const BIG = new Set(['shop', 'menu', 'guest', 'stove', 'pet', 'grow']); // 크게 보여 줄 소식(game.js의 unlocksAt)
const CONFETTI = ['#e2432c', '#ffd34d', '#66ad5c', '#5b9bd8', '#f7a8a0', '#f58a1f'];

export function createLevelUI({ icon, coin, number, openSheet, closeSheet, renderer }) {
  const prize = ({ kind, icon: img, name, text }) => `<div class="prize${kind === 'furn' ? '' : ' hot'}"><img class="px" src="${icon(img)}" alt=""><b>${name}</b><small>${text}</small></div>`;

  function openLevel() {
    const lv = level(), start = levelXp(lv), have = Math.max(0, G.state.xp - start), need = levelXp(lv + 1) - start;
    const soon = lv < TOP_LEVEL ? unlocksAt(lv + 1).filter(u => BIG.has(u.kind) || u.kind === 'furn') : [], shown = soon.slice(0, 3), more = soon.length - shown.length;
    openSheet(`레벨 ${lv}`, `<div class="level-detail">
        <div class="level-detail-head"><b>다음 레벨까지</b><strong>${number(have)} / ${number(need)}</strong></div>
        <div class="level-detail-bar" role="progressbar" aria-label="다음 레벨까지 경험치" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${have}"><i style="width:${Math.min(100, Math.round(have / need * 100))}%"></i></div>
        <p class="muted">${number(need - have)} 더 모으면 레벨 ${lv + 1}이에요. 만들고, 직접 가져다주고, 팔면 올라가요</p>
      </div>
      <h3 class="sheet-section-title">레벨 ${lv + 1}에 ${shown.length ? '열려요' : '받아요'}</h3>
      <div class="prizes three">${shown.length ? shown.map(prize).join('') : `<div class="prize hot"><img class="px" src="${icon('gift')}" alt=""><b>레벨 선물</b><small>${coin(levelReward(lv + 1))}개</small></div>`}</div>
      <p class="muted">${more > 0 ? `이 밖에 ${more}가지가 더 열려요.` : lv >= TOP_LEVEL ? `레벨 ${TOP_LEVEL}까지 다 열었어요. 이제는 레벨마다 점점 큰 선물을 받아요.` : ''}</p>`);
  }

  // 레벨이 오른 순간. 꼭 읽게 바깥을 눌러도 안 닫힌다(ui.js의 hold).
  function celebrate({ lv, reward, unlocks }) {
    const pet = G.state.pets.find(p => !p.post) || G.state.pets[0], kinds = kind => unlocks.filter(u => u.kind === kind);
    const furn = kinds('furn'), walls = kinds('wall').length, floors = kinds('floor').length, [own] = kinds('own');
    const rest = [walls && `벽지 ${walls}가지`, floors && `바닥 ${floors}가지`, own && `나만의 ${ownWord(G.state.type)} '${own.name}' 등급`].filter(Boolean).join(', ');
    const paper = Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37 + 5) % 97}%;top:${(i * 53) % 92}%;background:${CONFETTI[i % CONFETTI.length]};animation-delay:${(i % 7) * 60}ms"></i>`).join('');
    openSheet(`레벨 ${lv}!`, `<div class="party">${paper}<img class="px hero" src="${renderer.petURL(pet.species, pet.wear, false, 'a1h')}" alt=""><h3>레벨 ${lv}!</h3><p>선물로 ${coin(reward)}개를 받았어요</p></div>
      <div class="prizes">${unlocks.filter(u => BIG.has(u.kind)).map(prize).join('')}</div>
      ${furn.length ? `<h3 class="sheet-section-title">새 가구 ${furn.length}가지</h3><div class="icons">${furn.map(f => `<img class="px" src="${icon(f.icon)}" alt="${f.name}">`).join('')}</div>` : ''}
      ${rest ? `<p class="muted">${rest}도 열렸어요</p>` : ''}
      <div class="pinned"><button type="button" class="btn primary big" data-act="ok">좋아요</button></div>`, { hold: true, actions: { ok: closeSheet } });
  }
  return { openLevel, celebrate };
}
