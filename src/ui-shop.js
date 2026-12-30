// 가게 이름을 누르면 열리는 창: "우리 가게"(앨범, 도감, 기록, 안내)와 "설정" 칸. 운영 기록, 게임 안내, 의견 창도 여기 있다.
import {
  G, level, charm, seatCount, shopOfType, save, reset, exportSave, importSave, levelIn, shopNo, rounds, regulars, layoutIssue,
} from './game.js';
import {
  APP_VERSION, PRIVACY_URL, SONG_CHOICES, SHOP_TYPES, SHOP_NAME_MAX, REGULAR_EVERY, GUESTS, STAY_ROUNDS, PC_REQUEST_BONUS, PC_BASE_PRICE, PC_CLEAN_TIP,
  THEME_NEED, THEME_STAMPS, TOP_LEVEL, levelOf,
} from './data.js';
import { $, esc, copyText } from './dom.js';
import { share } from './device.js';
import { howToList } from './how-to.js';
import { sfx } from './sfx.js';
import { syncMusic, playRequest } from './music.js';
import { sharing, stopSharing } from './visit.js';

export function createShopUI({ icon, coin, number, toast, openSheet, closeSheet, refresh, albumUI, guestUI }) {
  // tab: shop 우리 가게, set 설정
  function open(tab = 'shop') {
    const page = tab === 'shop' ? shopPage() : settingsPage();
    openSheet(G.state.shopName, `<div class="segments main">${[['shop', '우리 가게'], ['set', '설정']].map(([id, name]) =>
      `<button type="button" class="${id === tab ? 'on' : ''}" aria-pressed="${id === tab}" data-act="tab" data-id="${id}">${name}</button>`).join('')}</div>${page.html}`, {
      actions: { ...page.actions, tab(el) { if (el.dataset.id !== tab) { sfx('tap'); open(el.dataset.id); } } },
    });
  }

  // ── 우리 가게 칸 ──
  function shopPage() {
    const s = G.state, shop = SHOP_TYPES[s.type], cares = GUESTS[s.type] || shop.pc, keeps = shop.stay || shop.pc || shop.bath; // cares: 부탁을 하는 손님이 오는 가게, keeps: 단골이 생기는 가게
    const more = STAY_ROUNDS.find(([, n]) => n > rounds()), left = REGULAR_EVERY - regulars() % REGULAR_EVERY;
    const notes = [
      shop.stay && `손님마다 하트가 ${rounds()}개예요${more ? `. 분위기가 ${more[0]}점이 되면 ${more[1]}개로 늘어요` : ''}`,
      shop.self && `손님마다 진열대 ${rounds()}곳에 들러요. 진열대와 냉장고가 3개, 6개가 되면 한 곳씩 더 들러요`,
      keeps && `단골이 ${left}명 더 생기면 감사 선물을 받아요`,
    ].filter(Boolean);
    const door = (act, img, name, text) => `<button type="button" data-act="${act}"><img class="px" src="${img}" alt=""><span><b>${name}</b><small>${text}</small></span></button>`;
    return {
      html: `<p class="muted">${shop.trait}</p>
        <div class="stats"><span><b>${charm()}</b>분위기</span><span><b>${seatCount()}</b>손님 자리</span>${cares ? `<span><b>${number(s.stats.requests)}</b>들어준 부탁</span>`
          : keeps ? `<span><b>${number(regulars())}</b>단골</span>` : `<span><b>${number(s.stats.cooked)}</b>만든 횟수</span>`}</div>
        ${notes.map(text => `<p class="muted">${text}</p>`).join('')}
        <div class="doors">
          ${door('album', icon('i_oneshot'), '장면 앨범', `${albumUI.count()}장`)}
          ${door('guests', guestUI.cover(), '손님 도감', guestUI.count())}
          ${door('stats', icon('stamp'), '운영 기록', `손님 ${number(s.stats.sold)}명`)}
          ${door('guide', icon('cue'), '게임 안내', `${shop.name} 하는 법`)}
        </div>
        <label class="field">가게 이름<input id="setShop" maxlength="${SHOP_NAME_MAX}" value="${esc(s.shopName)}" autocomplete="off"></label>
        <button type="button" class="btn" data-act="name">이름 바꾸기</button>`,
      actions: {
        album() { sfx('tap'); albumUI.open(); },
        guests() { sfx('tap'); guestUI.open(); },
        stats() { sfx('tap'); openStats(); },
        guide() { sfx('tap'); openGuide(); },
        name() {
          s.shopName = $('setShop').value.trim() || s.shopName;
          save();
          closeSheet();
          refresh();
          toast('이름을 바꿨어요');
        },
      },
    };
  }

  // ── 설정 칸 ──
  function settingsPage() {
    const s = G.state;
    const toggle = (act, name, on) => `<button type="button" class="switch" role="switch" aria-checked="${on}" data-act="${act}"><span>${name}</span><i></i></button>`;
    const flip = (el, key) => { s[key] = !s[key]; el.setAttribute('aria-checked', s[key]); save(); };
    // 되돌릴 수 없는 일은 같은 단추를 한 번 더 눌러야 한다.
    const sure = (el, text) => { if (el.dataset.sure) return true; el.dataset.sure = '1'; el.textContent = text; return false; };
    return {
      html: `<div>
          ${toggle('music', '음악', s.music)}${toggle('sound', '효과음', s.sound)}${toggle('dim', '밤에 어둡게', s.dim)}
          <div class="switch"><span>노래</span><button type="button" class="btn" data-act="song">${SONG_CHOICES[s.song] || SONG_CHOICES.auto}</button></div>
        </div>
        <p class="muted">노래를 누를 때마다 다음 노래로 바뀌어요. "계절에 맞춰"는 지금 계절의 노래와 오르골 왈츠를 번갈아 들려주고, 12월 1일부터 25일까지는 캐럴이 나와요.</p>
        <h3 class="sheet-section-title">가게 백업</h3>
        <p class="muted">백업 코드를 카톡 '나에게 보내기'에 붙여 두면, 폰을 바꾸거나 저장이 지워져도 가게를 되살릴 수 있어요.</p>
        <button type="button" class="btn wide" data-act="backup">백업 코드 복사</button>
        <label class="field">백업 코드로 되살리기<textarea id="restoreCode" rows="2" placeholder="받아 둔 백업 코드(CAFE1: 또는 CAFE2:로 시작)를 붙여 넣어요" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label>
        <button type="button" class="btn wide" data-act="restore">이 코드로 되살리기</button>
        <h3 class="sheet-section-title">그 밖에</h3>
        <button type="button" class="btn wide" data-act="notes">의견 적어 두기</button>
        <button type="button" class="btn wide" data-act="privacy">개인정보 처리방침</button>
        <button type="button" class="btn wide" data-act="licenses">글꼴 라이선스</button>
        <button type="button" class="btn wide danger" data-act="reset">처음부터 다시 하기</button>
        <p class="muted center">버전 ${APP_VERSION}</p>`,
      actions: {
        music(el) { flip(el, 'music'); syncMusic(); },
        sound(el) { flip(el, 'sound'); sfx('tap'); if (!s.sound) playRequest(); }, // 나오던 신청곡도 그친다
        dim(el) { flip(el, 'dim'); sfx('tap'); },
        song(el) {
          const ids = Object.keys(SONG_CHOICES);
          s.song = ids[(ids.indexOf(s.song) + 1) % ids.length];
          el.textContent = SONG_CHOICES[s.song];
          save();
          syncMusic();
        },
        async backup() {
          const code = await exportSave();
          if (await copyText(code)) { toast('백업 코드를 복사했어요. 카톡에 붙여 두세요'); return; }
          $('restoreCode').value = code;
          toast('복사가 안 돼요. 아래 칸의 코드를 길게 눌러 복사해 주세요');
        },
        async restore(el) {
          const code = $('restoreCode').value;
          if (!code.trim()) { toast('먼저 백업 코드를 붙여 넣어 주세요'); return; }
          if (!sure(el, '지금 가게를 덮어써요. 한 번 더 누르면 되살려요')) return;
          if (await importSave(code)) { location.reload(); return; }
          delete el.dataset.sure;
          el.textContent = '이 코드로 되살리기';
        },
        async reset(el) {
          if (!sure(el, '정말요? 한 번 더 누르면 모두 지워져요')) return;
          el.disabled = true;
          if (sharing()) await stopSharing(); // 서버에 올려 둔 가게 모습도 지운다(서버가 안 닿으면 반년 뒤에 지워진다)
          reset();
          location.reload();
        },
        notes() { sfx('tap'); openNotes(); },
        privacy() { window.open(PRIVACY_URL, '_blank', 'noopener'); },
        async licenses() {
          let text = '';
          try { text = (await (await fetch('assets/Galmuri-OFL.md')).text()).replace(/&copy;/g, '©'); } catch { /* 아래 안내로 대신한다 */ }
          openSheet('글꼴 라이선스', `<p>이 게임은 Galmuri 글꼴을 씁니다. SIL Open Font License 1.1에 따라 쓸 수 있는 글꼴이에요.</p>
            <pre class="license">${esc(text || '라이선스 글을 불러오지 못했어요. https://openfontlicense.org 에서 볼 수 있어요.')}</pre>`);
        },
      },
    };
  }

  // ── 운영 기록 ──
  function openStats() {
    const s = G.state, shops = Object.keys(SHOP_TYPES).map(shopOfType).filter(Boolean), pc = shopOfType('pc');
    const furniture = new Set([...Object.keys(s.inv).filter(id => s.inv[id] > 0), ...shops.flatMap(shop => shop.items.map(item => item.type))]);
    const rows = shops.map(shop => {
      const cfg = SHOP_TYPES[shop.type], { sold, earned, requests, happy } = shop.stats;
      return `<div class="row">
        <img class="px" src="${icon(cfg.icon)}" alt="">
        <span class="meta"><b>${shopNo(shop.type)}호점 ${esc(shop.shopName)}</b>
          <small>손님 ${number(sold)}명 · 번 코인 ${number(earned)}개</small>
          <small>Lv ${levelIn(shop.type)} · 도감 ${shop.guestBook.length}명${cfg.stay || cfg.pc || cfg.bath ? ` · 단골 ${number(shop.regulars || 0)}명` : ''}</small>
          ${cfg.pc || GUESTS[shop.type] ? `<small>들어준 부탁 ${number(requests)}번${cfg.pc ? ` · 만족한 손님 ${number(happy)}명` : ''}</small>` : ''}
        </span>
      </div>`;
    }).join('');
    openSheet('운영 기록', `<div class="stack">
      <h3 class="sheet-section-title">가게별 기록</h3>
      ${rows}
      <h3 class="sheet-section-title">모아 둔 것</h3>
      <p class="muted">친구 ${s.pets.length}마리 · 옷 ${s.closet.length}벌 · 가구 종류 ${furniture.size}가지 · 나만의 메뉴 ${shops.reduce((n, shop) => n + shop.custom.length, 0)}가지 · 도장 ${s.stamps}개</p>
      ${pc ? `<p class="muted">PC방 재고: 간식 ${pc.pcStock.snack}개 · 음료 ${pc.pcStock.drink}개</p>` : ''}
      <button type="button" class="btn" data-act="back">우리 가게로</button>
    </div>`, { actions: { back() { sfx('tap'); open(); } } });
  }

  // ── 게임 안내 ──
  function openGuide() {
    const s = G.state, issue = layoutIssue();
    const shops = Object.entries(SHOP_TYPES).map(([type, cfg]) => {
      const shop = shopOfType(type), from = cfg.opens && shopOfType(cfg.opens.after);
      const state = shop ? `레벨 ${levelOf(shop.xp)} · ${coin(shop.coins)}`
        : from ? `${SHOP_TYPES[from.type].name} 레벨 ${levelOf(from.xp)}/${cfg.opens.lv} · 개업 비용 ${number(from.coins)}/${number(cfg.opens.price)}코인` : '앞 가게를 먼저 열어요';
      return `<div class="guide-shop${shop ? '' : ' locked'}"><b>${shopNo(type)}호점 ${cfg.name}</b><span>${state}</span><span>${cfg.trait}</span></div>`;
    }).join('');
    openSheet('게임 안내', `<div class="guide">
      <section class="guide-section">
        <h3>${SHOP_TYPES[s.type].name} 하는 법</h3>
        ${howToList(s.type, icon)}
        ${s.type === 'pc' ? `<p class="muted">이용료는 ${coin(PC_BASE_PRICE)}부터이고 좋은 자리일수록 더 받아요. 손님을 챙길 때마다 ${coin(PC_REQUEST_BONUS)}개, 자리를 직접 치우면 ${coin(PC_CLEAN_TIP)}개를 받아요.</p>` : ''}
        <p class="${issue ? 'warn' : 'muted'}">${issue ? `지금 확인할 것: ${issue}` : `분위기 ${charm()}점 · 손님 자리 ${seatCount()}개. 막힌 자리는 없어요.`}</p>
      </section>
      <section class="guide-section">
        <h3>손님을 더 많이 받는 법</h3>
        <ul class="guide-list">
          <li>분위기 가구를 놓으면 손님이 더 자주 와요.</li>
          <li>손님 자리와 만드는 기구를 늘려요. 길과 자리를 막지 않게 놓아요.</li>
          <li>친구와 ‘친구’ 사이가 되면 손님이 더 오래 기다려 줘요. 친구 창에서 같이 놀면 빨리 친해져요.</li>
          <li>친구에게 재주를 가르치면 기다리는 손님에게 보여 줘요. 손님이 조금 더 기다려 주고 재주 값도 받아요.</li>
        </ul>
      </section>
      <section class="guide-section">
        <h3>꾸미기</h3>
        <ul class="guide-list">
          <li>가구를 누른 채 끌면 옮겨져요. 앉아 있는 손님도 같이 옮겨져요.</li>
          <li>한 칸씩은 화살표로 옮겨요. 가구를 고른 뒤에는 가게 밖 빈 곳을 문질러도 움직여요.</li>
          <li>가구 아래에 깔린 러그는 그 자리를 한 번 더 누르면 잡혀요.</li>
          <li>같은 테마의 가구를 ${THEME_NEED}가지 놓으면 가게에 테마 효과가 생겨요. 테마마다 처음 완성하면 도장 ${THEME_STAMPS}개를 받아요.</li>
        </ul>
      </section>
      <section class="guide-section">
        <h3>여섯 가게와 레벨</h3>
        <p class="muted">지금 레벨 ${level()}. 레벨 ${TOP_LEVEL}까지 메뉴와 가구와 넓히기가 열리고, 그 뒤로는 레벨 선물을 받아요. 다음 가게는 앞 가게가 레벨 ${TOP_LEVEL}가 되면 골목에서 열어요. 개업 비용은 앞 가게 지갑에서 내요.</p>
        <div class="guide-progress">${shops}</div>
      </section>
    </div>`);
  }

  // ── 의견 ──
  function openNotes() {
    const s = G.state;
    const list = () => s.notes.length
      ? s.notes.map((n, i) => `<li><span>${esc(n.text)}</span><small class="muted">${esc(n.date)}</small>
          <button type="button" class="btn" data-act="del" data-i="${i}">지우기</button></li>`).join('')
      : '<li><span class="muted">아직 적어 둔 의견이 없어요</span></li>';
    openSheet('의견', `<p class="muted">이런 게 있으면 좋겠다 싶은 걸 적어 두세요. 모아서 보내기로 만든 사람에게 전할 수 있어요.</p>
      <textarea id="noteText" rows="3" maxlength="200" placeholder="예) 마라탕도 팔고 싶어, 가구가 더 많았으면 좋겠어"></textarea>
      <div class="pair">
        <button type="button" class="btn primary" data-act="add">적어 두기</button>
        <button type="button" class="btn" data-act="share">모아서 보내기</button>
      </div>
      <ul class="list" id="noteList">${list()}</ul>`, {
      actions: {
        add() {
          const text = $('noteText').value.trim();
          if (!text) { toast('먼저 의견을 적어 주세요'); return; }
          const d = new Date();
          s.notes.unshift({ text, date: `${d.getMonth() + 1}/${d.getDate()}` });
          save();
          $('noteText').value = '';
          $('noteList').innerHTML = list();
          sfx('place');
        },
        del(el) {
          s.notes.splice(Number(el.dataset.i), 1);
          save();
          $('noteList').innerHTML = list();
        },
        async share() {
          if (!s.notes.length) { toast('먼저 의견을 적어 주세요'); return; }
          const text = `[${s.shopName} 의견]\n` + s.notes.map(n => `- ${n.text}`).join('\n');
          if (await share({ text })) return;
          toast(await copyText(text) ? '복사했어요. 카톡에 붙여 넣어 보내세요' : '복사가 안 돼요. 목록을 길게 눌러 복사해 주세요');
        },
      },
    });
  }
  return { open };
}
