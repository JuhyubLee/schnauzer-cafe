// 장면 앨범 창: 가게마다 처음 본 장면의 사진을 모아 보여 준다(찍는 것은 care.js와 main.js, 사진은 album.js).
import { G, shopNo, shopOfType } from './game.js';
import { SCENES, SCENE_STAMPS, SHOP_TYPES } from './data.js';
import { photoOf, dropPhoto } from './album.js';
import { sfx } from './sfx.js';

export function createAlbumUI({ icon, openSheet, toast }) {
  const all = Object.entries(SCENES), seen = id => G.state.album.includes(id);
  const count = (list = all.filter(([, s]) => shopOfType(s.shop))) => `${list.filter(([id]) => seen(id)).length}/${list.length}`;
  // 다른 기기에서 옮겨 온 가게에는 사진이 없다. 그때는 그 장면의 그림을 보여 주고, 그 장면이 다시 나오면 찍는다.
  const picture = (id, big = '') => (photoOf(id) ? `<img class="px ${big}" src="${photoOf(id)}" alt="">` : `<img class="px icon ${big}" src="${icon(SCENES[id].icon)}" alt="">`);

  function open() {
    const pages = Object.keys(SHOP_TYPES).map(type => {
      const list = all.filter(([, s]) => s.shop === type);
      if (!list.length || !shopOfType(type)) return '';
      return `<h3 class="sheet-section-title">${shopNo(type)}호점 ${SHOP_TYPES[type].name} ${count(list)}</h3>
        <div class="album">${list.map(([id, s]) => (seen(id)
    ? `<button type="button" class="shot" data-act="look" data-id="${id}"><span class="frame">${picture(id)}</span>${s.name}</button>`
    : `<button type="button" class="shot" disabled><span class="frame">?</span><small>${s.how}</small></button>`)).join('')}</div>`;
    }).join('');
    openSheet('장면 앨범', `<div class="stack">
      <p class="muted">가게에서 처음 보는 장면은 저절로 사진이 찍히고, 도장을 ${SCENE_STAMPS}개 받아요.</p>${pages}</div>`, {
      actions: { look(el) { sfx('tap'); look(el.dataset.id); } },
    });
  }
  function look(id) {
    openSheet(SCENES[id].name, `<div class="stack">
      <p class="center">${picture(id, 'shot-big')}</p>
      ${photoOf(id) ? '' : '<p class="muted center">이 장면이 다시 나오면 사진을 새로 찍어 드려요</p>'}
      <div class="pair">
        <button type="button" class="btn primary" data-act="back">앨범으로</button>
        ${photoOf(id) ? '<button type="button" class="btn" data-act="again">다시 찍기</button>' : ''}
      </div></div>`, {
      actions: {
        back() { sfx('tap'); open(); },
        again() { dropPhoto(id); sfx('tap'); open(); toast('이 장면이 다시 나오면 새로 찍을게요'); },
      },
    });
  }
  return { open, count };
}
