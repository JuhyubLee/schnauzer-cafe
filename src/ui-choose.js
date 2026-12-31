// 골라 주기(옷가게, clothes.js): 색을 못 고르는 손님이 세 가지 색으로 입어 본 모습을 손님 곁에 띄운다. 하나를 누르면 그 옷을 입어 본다.
// 가게 그림이 작은 폰에서도 누르기 쉽게, 가게 캔버스가 아니라 화면 단추로 만든다. 떠 있는 동안 그 손님은 기다려 주고, 밖을 누르면 닫힌다(main.js).
import { choosingGuest, closeChoice, openChoice } from './clothes.js';
import { help } from './care.js';
import { TINTS } from './data.js';
import { $ } from './dom.js';
import { sfx } from './sfx.js';
import { TILE, PAD, WALL_H } from './render.js';

const ZOOM = 3; // 손님 그림을 키우는 배율
const GAP = 12, EDGE = 4; // 손님 머리와 창 사이, 창과 화면 끝 사이(px)
const ARM_MS = 450; // 말풍선을 연달아 눌러도 하나가 저절로 골라지지 않게, 뜬 직후에는 안 눌린다

export function createChooser({ renderer }) {
  const box = $('chooser'), shop = $('cv'), stage = $('stage');
  let shown = null, openedAt = 0; // 띄운 손님의 id, 띄운 때

  // 손님의 머리 위에 띄운다. 위에 자리가 없으면 발아래에 띄우고, 좌우로는 화면을 벗어나지 않게 민다. 꼬리(--tail)는 손님을 가리킨다.
  function place(c) {
    const r = shop.getBoundingClientRect(), s = stage.getBoundingClientRect(), one = r.width / shop.width, w = box.offsetWidth, h = box.offsetHeight;
    const x = r.left + (PAD + (c.x + 0.5) * TILE) * one, foot = r.top + (WALL_H + (c.y + 1) * TILE) * one, head = foot - 21 * one;
    const above = head - GAP - h >= s.top + EDGE, left = Math.max(s.left + EDGE, Math.min(s.right - EDGE - w, x - w / 2));
    const top = above ? head - GAP - h : Math.max(s.top + EDGE, Math.min(s.bottom - EDGE - h, foot + GAP));
    box.classList.toggle('below', !above);
    Object.assign(box.style, { left: `${left}px`, top: `${top}px` });
    box.style.setProperty('--tail', `${Math.max(14, Math.min(w - 14, x - left))}px`);
  }
  function hide() {
    shown = null;
    box.hidden = true;
    box.replaceChildren();
  }
  // 고르는 중인 손님이 있으면 띄우고, 없으면 감춘다(다른 가게로 갔거나, 꾸미기를 열었거나, 손님이 나갔을 때).
  function refresh() {
    const c = choosingGuest();
    if (!c) { if (shown != null) hide(); return; }
    if (shown !== c.id) {
      box.replaceChildren(...c.choices.map(tint => {
        const img = Object.assign(new Image(), { className: 'px', alt: '', src: renderer.choiceURL(c, tint) }), el = Object.assign(document.createElement('button'), { type: 'button' });
        img.addEventListener('load', () => { img.style.width = `${img.naturalWidth * ZOOM}px`; });
        const chip = document.createElement('i'); // 양말처럼 작은 것도 무슨 색인지 보이게
        chip.style.background = TINTS[tint][1];
        el.dataset.tint = tint;
        el.setAttribute('aria-label', TINTS[tint][0]);
        el.append(chip, img);
        return el;
      }));
      shown = c.id;
      openedAt = performance.now();
      box.hidden = false;
    }
    place(c);
  }
  function choose({ dataset }) {
    const c = choosingGuest();
    if (!c) return;
    closeChoice();
    help(c, true, dataset.tint);
    refresh();
  }
  // 다른 손가락이 가게에 닿아 있으면 click이 안 와서, 누르고 뗀 것을 직접 본다. click은 자판으로 눌렀을 때(detail이 0)만 쓴다.
  let held = null; // 누르고 있는 단추 { id 손가락, el }
  box.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-tint]');
    held = el && performance.now() - openedAt >= ARM_MS ? { id: e.pointerId, el } : null;
  });
  box.addEventListener('pointerup', e => {
    if (held?.id !== e.pointerId) return;
    const { el } = held;
    held = null;
    if (el.contains(document.elementFromPoint(e.clientX, e.clientY))) choose(el);
  });
  box.addEventListener('click', e => { const el = !e.detail && e.target.closest('[data-tint]'); if (el) choose(el); });

  return {
    refresh,
    open(c) { if (openChoice(c)) { sfx('tap'); refresh(); } },
    // 떠 있던 창을 닫는다. 닫았으면 그 손님의 id, 떠 있지 않았으면 null
    close() { const id = choosingGuest()?.id ?? null; closeChoice(); refresh(); return id; },
  };
}
