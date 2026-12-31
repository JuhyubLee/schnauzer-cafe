// 효과음. 단추나 보상 같은 게임 소리는 그 자리에서 만들고(8비트), 가게에서 나는 일과 동물의 목소리는 녹음을 튼다(sounds.js).
// 녹음을 아직 못 받았거나 자리표에 없는 이름이면 여기서 만든 소리가 난다.
import { G } from './game.js';
import { SOUND_FILE, SOUND_MARK, CLIPS, CRIES } from './sounds.js';

// [주파수(Hz), 길이(초)]를 이어서 낸다.
const SOUNDS = {
  tap: [[660, 0.04]],
  cook: [[330, 0.06], [440, 0.08]],
  done: [[784, 0.07], [988, 0.07], [1175, 0.12]],
  serve: [[880, 0.05]],
  coin: [[988, 0.05], [1319, 0.09]],
  place: [[440, 0.05], [554, 0.05]],
  furniture: [[440, 0.05], [554, 0.05]], // 꾸미기에서 가구를 내려놓을 때
  eat: [[220, 0.04], [165, 0.05], [220, 0.04], [165, 0.06]],
  level: [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.22]],
  err: [[160, 0.12]],
  throw: [[392, 0.05], [587, 0.05], [784, 0.06]],
  land: [[262, 0.05], [330, 0.03]],
  cue: [[1319, 0.07], [1319, 0.07]],
  bell: [[2093, 0.06], [2637, 0.3]], // 손님이 들어올 때 문에 달린 종
  miss: [[330, 0.09], [247, 0.16]], // 손님이 끝내 못 받고 나갈 때
  ask: [[784, 0.05], [1047, 0.09]], // 손님이 부탁할 때
  clean: [[1175, 0.05], [1568, 0.1]], // 먹고 간 자리를 치웠을 때
  snap: [[2400, 0.02], [1200, 0.04], [2000, 0.03]], // 앨범에 넣을 사진을 찍을 때
  pop: [[523, 0.04], [784, 0.04], [1047, 0.05], [1568, 0.14]], // 드라이룸에서 뽀송하게 부풀어 나올 때
  ribbon: [[1319, 0.05], [1760, 0.05], [2093, 0.12]],
  foam1: [[784, 0.06], [988, 0.1]], foam2: [[880, 0.06], [1175, 0.1]], foam3: [[1047, 0.07], [1319, 0.07], [1568, 0.07], [2093, 0.2]], // 거품이 모자, 뿔, 왕관이 될 때
  art0: [[784, 0.06], [1047, 0.12]], art1: [[784, 0.06], [988, 0.06], [1319, 0.14]], art2: [[1047, 0.06], [1319, 0.06], [1568, 0.06], [2093, 0.22]], // 라테에 하트, 나뭇잎, 친구 얼굴이 그려졌을 때
  cup: [[1760, 0.03], [2093, 0.06]], cut: [[1568, 0.03], [1047, 0.06]], // 잔을 내려놓을 때, 케이크를 반으로 자를 때
};
// 기본은 네모난 소리(square)를 0.05 크기로 낸다. 여기 적은 소리만 다르게 낸다 [소리 결, 크기].
// 종, 놓친 소리, 부탁하는 소리, 치우는 소리는 손님마다 나므로 다른 소리보다 작게 낸다.
const TONES = {
  bell: ['sine', 0.06], miss: ['square', 0.035], ask: ['triangle', 0.09], clean: ['triangle', 0.09], snap: ['square', 0.03],
  pop: ['triangle', 0.1], ribbon: ['triangle', 0.09], foam1: ['triangle', 0.1], foam2: ['triangle', 0.1], foam3: ['triangle', 0.12],
  art0: ['triangle', 0.1], art1: ['triangle', 0.1], art2: ['triangle', 0.12], cup: ['triangle', 0.05], cut: ['triangle', 0.08],
};

// 동물 친구의 목소리. 종마다 다르다. 톱니 소리(목청)를 입 모양의 울림 두 개에 통과시켜 만든다.
// 맨 소리 그대로면 삑 하는 효과음처럼 들리고 폰 스피커에서 잘 안 들려서(2026-11-16 사용자: "짖는 소리가 안 들려") 이렇게 바꿨다.
// f: 목청의 높이(Hz) [처음, 가운데, 끝]. 한 번 우는 동안 미끄러진다(가운데는 길이의 30% 지점).
// mouth: 입 모양의 울림 [[높이(Hz) 또는 [처음, 가운데, 끝], 세기], …]. 폰 스피커가 잘 내는 600~2500Hz에 둔다.
// rough: 첫머리의 거친 숨(개가 짖을 때). attack: 소리가 커지는 시간(초). 개는 탁 터지고 고양이는 천천히 커진다.
// dur: 한 번 우는 길이(초), gap: 다음 울음까지 쉬는 시간(초), times: 우는 횟수, vol: 크기(.omp/voice-check.js로 잰 값에 맞췄다)
const VOICES = {
  schnauzer: { f: [300, 330, 190], mouth: [[650, 1], [1300, 0.6]], rough: 0.5, attack: 0.01, dur: 0.16, gap: 0.09, times: 2, vol: 0.42 }, // 굵게 웡웡
  maltese: { f: [640, 700, 470], mouth: [[1100, 1], [2300, 0.6]], rough: 0.4, attack: 0.008, dur: 0.09, gap: 0.06, times: 2, vol: 0.6 }, // 높고 빠르게 앙앙
  shiba: { f: [430, 470, 290], mouth: [[800, 1], [1700, 0.6]], rough: 0.5, attack: 0.01, dur: 0.18, gap: 0.1, times: 1, vol: 0.5 }, // 짧게 한 번 왕
  poodle: { f: [500, 560, 620], mouth: [[950, 1], [1900, 0.6]], rough: 0.4, attack: 0.008, dur: 0.1, gap: 0.05, times: 2, vol: 0.55 }, // 끝이 올라가는 통통 튀는 소리
  cocker: { f: [380, 420, 250], mouth: [[750, 1], [1500, 0.6]], rough: 0.5, attack: 0.01, dur: 0.15, gap: 0.08, times: 2, vol: 0.46 }, // 가운데 높이로 왕왕
  corgi: { f: [460, 520, 330], mouth: [[850, 1], [1800, 0.6]], rough: 0.5, attack: 0.008, dur: 0.12, gap: 0.07, times: 2, vol: 0.5 }, // 짧고 야무지게 왕왕
  pome: { f: [720, 800, 560], mouth: [[1200, 1], [2400, 0.6]], rough: 0.4, attack: 0.006, dur: 0.07, gap: 0.05, times: 3, vol: 0.6 }, // 높고 빠르게 캉캉캉
  bichon: { f: [600, 680, 720], mouth: [[1050, 1], [2100, 0.6]], rough: 0.35, attack: 0.008, dur: 0.1, gap: 0.07, times: 2, vol: 0.58 }, // 끝이 살짝 올라가는 앙앙
  golden: { f: [240, 270, 160], mouth: [[600, 1], [1200, 0.6]], rough: 0.55, attack: 0.012, dur: 0.2, gap: 0.12, times: 2, vol: 0.5 }, // 낮고 굵게 월월
  beagle: { f: [330, 520, 470], mouth: [[[700, 1000, 900], 1], [[1500, 1900, 1700], 0.5]], attack: 0.03, dur: 0.38, gap: 0.1, times: 1, vol: 0.44 }, // 길게 뽑는 아우우
  jindo: { f: [370, 410, 240], mouth: [[720, 1], [1500, 0.6]], rough: 0.55, attack: 0.01, dur: 0.2, gap: 0.11, times: 1, vol: 0.45 }, // 굵게 한 번 컹
  cheese: { f: [520, 780, 540], mouth: [[[800, 1300, 700], 1], [[1700, 2300, 1300], 0.5]], attack: 0.08, dur: 0.45, gap: 0.12, times: 1, vol: 0.5 }, // 야옹
  tuxedo: { f: [400, 610, 390], mouth: [[[700, 1100, 600], 1], [[1500, 2000, 1100], 0.5]], attack: 0.1, dur: 0.55, gap: 0.12, times: 1, vol: 0.48 }, // 낮고 느긋한 야옹
  graycat: { f: [700, 1020, 780], mouth: [[[1000, 1500, 900], 1], [[2000, 2600, 1600], 0.5]], attack: 0.06, dur: 0.3, gap: 0.1, times: 1, vol: 0.52 }, // 높고 짧은 냐옹
};

let ctx = null;
let away = false; // 화면을 떠나 있는 동안. 이때는 장치를 만들지 않는다
let closing = 0; // 버렸지만 아직 닫히는 중인 장치 수
let closed = Promise.resolve(); // 버린 장치가 모두 닫히면 끝난다
let clock = -1, clockAt = 0; // 장치의 시계(currentTime)가 마지막으로 움직였을 때의 값과 그 시각(ms)

const CLOSE_WAIT = 500; // 닫기가 끝나지 않으면 이만큼(ms)만 기다린다
const STUCK_MS = 1200; // 장치의 시계가 이만큼(ms) 멈춰 있으면 먹통으로 본다

// 효과음과 음악이 같이 쓰는 오디오 장치. 지금 소리를 낼 수 없으면 null
// (소리를 못 내는 브라우저, 화면을 떠나 있는 동안, 버린 장치가 아직 닫히는 중).
// 브라우저는 화면을 한 번 누른 뒤에야 소리를 허락한다. 잠들어 있는 장치는 쓸 때마다 다시 깨운다.
export function audioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || away || closing) return null;
  if (!ctx || ctx.state === 'closed') {
    ctx = new AC();
    clock = -1;
    clockAt = performance.now();
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

// 쓰던 장치를 버린다. 다 닫힌 뒤에야 audioCtx()가 새 장치를 만든다.
// 아이폰은 닫히지 않은 장치가 하나라도 남아 있으면 새로 만든 장치도 소리가 안 나는 일이 있다
// (오디오 세션이 켜져 있다고 잘못 기억하는데, 마지막 장치가 닫혀야 그 기억이 지워진다).
function drop() {
  if (!ctx) return;
  const old = ctx;
  ctx = null;
  closing++;
  const done = Promise.race([old.close().catch(() => {}), new Promise(ok => setTimeout(ok, CLOSE_WAIT))]);
  closed = Promise.all([closed, done.then(() => { closing--; })]);
}

// 화면을 떠난다(다른 앱으로 가거나, 제어 센터·전화처럼 앱이 잠깐 멈출 때). 장치를 닫아 둔다.
// 떠나 있는 동안 살아 있던 장치는 돌아와서 깨워도 소리가 안 나는 일이 있어서, 깨우지 않고 돌아와서 새로 만든다.
export function leaveAudio() {
  away = true;
  drop();
}

// 돌아왔다. 버린 장치가 다 닫히면 끝나는 약속을 돌려준다(그 뒤부터 audioCtx()가 장치를 준다).
// 화면을 누를 때도 부른다. 잠든 장치는 누른 순간에 깨워야 켜 주는 브라우저가 있어서, 켜질 틈을 새로 준다.
export function enterAudio() {
  away = false;
  if (ctx && ctx.state !== 'running') clockAt = performance.now();
  return closed;
}

// 먹통인 장치를 버린다. 다 닫히면 끝나는 약속을 돌려준다.
export function renewAudio() {
  drop();
  return closed;
}

// 장치가 먹통인지(1초에 몇 번 부른다). 켜졌다고 나오는데 시계가 안 가거나, 깨워도 안 켜진 채 STUCK_MS가 지났으면 먹통이다.
export function audioStuck() {
  if (!ctx) return false;
  const now = performance.now();
  if (ctx.state === 'running' && ctx.currentTime !== clock) {
    clock = ctx.currentTime;
    clockAt = now;
    return false;
  }
  return now - clockAt > STUCK_MS;
}

// ───── 녹음 ─────

let bank = null; // 받아서 푼 묶음 파일(AudioBuffer). 장치를 새로 만들어도 그대로 쓴다
let loading = false, retryAt = 0, shift = 0; // shift: 브라우저가 파일 앞에 붙인 빈틈(초)
const RETRY_MS = 30_000; // 못 받았으면 이만큼 지난 뒤에 다시 받아 본다
const lastCut = {}; // 이름 → 방금 낸 토막. 같은 것이 이어서 나지 않게 한다

// 녹음을 받아 둔다. 화면을 누르기 전에도 받을 수 있게 화면 밖 장치로 푼다.
export async function loadSounds() {
  if (bank || loading || performance.now() < retryAt) return;
  loading = true;
  try {
    const r = await fetch(SOUND_FILE);
    if (!r.ok && r.status) throw new Error(`${r.status}`); // 아이폰 앱에서는 제대로 받은 소리 파일도 상태가 0으로 온다
    const buf = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await r.arrayBuffer());
    const mark = buf.getChannelData(0).subarray(0, buf.sampleRate / 2).findIndex(v => Math.abs(v) > 0.3); // 맨 앞의 표시음
    if (mark < 0) throw new Error('표시음이 없다');
    shift = mark / buf.sampleRate - SOUND_MARK;
    bank = buf;
  } catch { retryAt = performance.now() + RETRY_MS; }
  loading = false;
}

// 녹음을 t에 튼다. rate: 높이와 빠르기(배). 걸리는 시간(초)을 돌려준다. 녹음이 없으면 0
function clip(ac, name, t = ac.currentTime, rate = 1) {
  const cuts = CLIPS[name];
  if (!cuts) return 0;
  if (!bank) { loadSounds(); return 0; }
  let i = Math.floor(Math.random() * cuts.length);
  if (cuts.length > 1 && i === lastCut[name]) i = (i + 1) % cuts.length;
  lastCut[name] = i;
  const [start, dur, vol] = cuts[i], src = ac.createBufferSource(), gain = ac.createGain(), speed = rate * (0.97 + Math.random() * 0.06); // 낼 때마다 조금씩 다르게
  src.buffer = bank;
  src.playbackRate.value = speed;
  gain.gain.value = vol * (0.92 + Math.random() * 0.16);
  src.connect(gain).connect(ac.destination);
  src.start(t, start + shift, dur);
  return dur / speed;
}

export function sfx(name) {
  if (!G.state.sound) return;
  const ac = audioCtx();
  if (!ac || clip(ac, name)) return;
  let t = ac.currentTime;
  const [wave, vol] = TONES[name] || ['square', 0.05];
  for (const [freq, dur] of SOUNDS[name]) {
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur);
    t += dur;
  }
}

// 0.2초짜리 흰 소음. 짖는 첫머리의 거친 숨과 키보드 소리에 쓴다. 오디오 장치마다 한 번 만든다.
const noises = new WeakMap();
function noiseOf(ac) {
  if (!noises.has(ac)) {
    const buf = ac.createBuffer(1, Math.round(ac.sampleRate * 0.2), ac.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ac, buf);
  }
  return noises.get(ac);
}

// PC방에 깔리는 키보드 소리: 아주 짧은 소음을 서너 번에서 여덟 번 타닥타닥 낸다. 자꾸 나는 소리라 다른 효과음보다 훨씬 작게 낸다.
const KEY_VOL = 0.11;
export function typing() {
  if (!G.state.sound) return;
  const ac = audioCtx();
  if (!ac || clip(ac, 'typing')) return;
  let t = ac.currentTime + 0.02;
  for (let n = 3 + Math.floor(Math.random() * 6); n > 0; n--) {
    const src = ac.createBufferSource(), band = ac.createBiquadFilter(), gain = ac.createGain();
    src.buffer = noiseOf(ac);
    band.type = 'bandpass';
    band.frequency.value = 1500 + Math.random() * 1500; // 키마다 높이가 조금씩 다르다
    band.Q.value = 2.5;
    gain.gain.setValueAtTime(KEY_VOL * (0.6 + Math.random() * 0.4), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    src.connect(band).connect(gain).connect(ac.destination);
    src.start(t, Math.random() * 0.15);
    src.stop(t + 0.04);
    t += 0.06 + Math.random() * 0.1;
  }
}

// 소음을 거른 소리 한 토막: 높이(freq)는 slide처럼 미끄러지고, 크기는 attack초 동안 커졌다가 끝까지 잦아든다.
function hiss(ac, t, { freq, q = 1, vol, attack = 0.01, dur }) {
  const src = ac.createBufferSource(), band = ac.createBiquadFilter(), gain = ac.createGain();
  src.buffer = noiseOf(ac);
  src.loop = true;
  band.type = 'bandpass';
  band.Q.value = q;
  slide(band.frequency, freq, t, dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(band).connect(gain).connect(ac.destination);
  src.start(t, Math.random() * 0.1);
  src.stop(t + dur);
}
// 물방울 소리 한 방울: 낮은 소리가 짧게 미끄러져 올라간다(뽀글).
function bloop(ac, t, { bloop: from, vol, dur }) {
  const osc = ac.createOscillator(), gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(from * 2, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + dur * 0.2);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur);
}
// 뽀글뽀글: n방울이 gap초 사이로 이어진다. 높이와 크기가 조금씩 다르다.
const bloops = (n, vol, gap, at = 0) => Array.from({ length: n }, (_, i) => ({ at: at + i * gap + Math.random() * gap * 0.6, bloop: 420 + Math.random() * 480, vol: vol * (0.55 + Math.random() * 0.45), dur: 0.05 + Math.random() * 0.05 }));
// 분식집과 목욕탕, 카페에서 나는 소리. 자꾸 나는 것(지글지글, 후루룩, 다시 뿜는 불, 뽀글뽀글, 드라이룸, 책장, 골골)은 작게 낸다. 크기는 목소리처럼 .omp/voice-check.js로 잰다.
const NOISES = {
  fire: () => [{ freq: [500, 1500, 700], q: 0.7, vol: 0.32, attack: 0.05, dur: 0.6 }], // 화르륵
  puff: () => [{ freq: [500, 1300, 700], q: 0.7, vol: 0.14, attack: 0.05, dur: 0.45 }],
  slurp: () => [{ freq: [700, 1300, 2400], q: 3, vol: 0.16, attack: 0.12, dur: 0.38 }, { at: 0.44, freq: [900, 1600, 2800], q: 3, vol: 0.12, attack: 0.08, dur: 0.24 }], // 후루룩
  sizzle: () => Array.from({ length: 9 }, () => ({ at: Math.random() * 0.9, freq: [3200, 2600, 2200], q: 1.2, vol: 0.02 + Math.random() * 0.035, dur: 0.05 + Math.random() * 0.12 })), // 지글지글
  splash: () => [{ freq: [700, 1700, 900], q: 0.6, vol: 0.13, attack: 0.02, dur: 0.38 }, ...bloops(3, 0.09, 0.08, 0.12)], // 첨벙
  bubble: () => bloops(4 + Math.floor(Math.random() * 3), 0.035, 0.13), // 뽀글뽀글
  rub: () => bloops(1, 0.055, 0.01), // 거품을 문지를 때
  shake: () => Array.from({ length: 6 }, (_, i) => ({ at: i * 0.09, freq: [1400, 2200, 1500], q: 0.8, vol: 0.13 - i * 0.015, dur: 0.07 })), // 부르르
  dry: () => [{ freq: [900, 1100, 850], q: 0.5, vol: 0.055, attack: 0.35, dur: 1.5 }], // 드라이룸의 바람
  brush: () => [{ freq: [2200, 3200, 2600], q: 1, vol: 0.09, attack: 0.04, dur: 0.2 }], // 사각
  puffout: () => [{ freq: [500, 900, 400], q: 0.6, vol: 0.26, attack: 0.008, dur: 0.22 }], // 펑
  pour: () => [{ freq: [1100, 1500, 1900], q: 1.6, vol: 0.07, attack: 0.06, dur: 0.9 }, ...bloops(4, 0.035, 0.18, 0.05)], // 쪼르르
  page: () => [{ freq: [2400, 3600, 2200], q: 0.8, vol: 0.05, attack: 0.05, dur: 0.2 }], // 사락
  purr: () => Array.from({ length: 16 }, (_, i) => ({ at: i * 0.05, freq: [620, 780, 560], q: 1.4, vol: 0.075 * Math.sin((i + 1) / 17 * Math.PI), dur: 0.045 })), // 골골
  blow: () => [{ freq: [1300, 900, 600], q: 0.6, vol: 0.2, attack: 0.07, dur: 0.4 }], // 후
  curtain: () => [{ freq: [1700, 2600, 1500], q: 0.7, vol: 0.11, attack: 0.05, dur: 0.42 }, ...Array.from({ length: 7 }, (_, i) => ({ at: i * 0.05, freq: [3600, 3200, 2800], q: 4, vol: 0.09, attack: 0.003, dur: 0.035 }))], // 촤르륵
  sew: () => Array.from({ length: 46 }, (_, i) => ({ at: i * 0.055 + (i > 22 ? 0.35 : 0), freq: [900, 760, 620], q: 1.6, vol: 0.12, attack: 0.003, dur: 0.04 })), // 드르륵, 드르륵
  hanger: () => [{ freq: [2600, 3300, 2700], q: 4, vol: 0.05, attack: 0.02, dur: 0.12 }, { at: 0.16, freq: [2800, 3500, 2900], q: 4, vol: 0.035, attack: 0.02, dur: 0.1 }], // 옷걸이 넘기는 소리
  dress: () => [{ freq: [800, 1500, 900], q: 0.6, vol: 0.14, attack: 0.02, dur: 0.2 }], // 휘릭
  cheers: () => Array.from({ length: 15 }, (_, i) => ({ at: i * 0.08 + Math.random() * 0.03, freq: [1500, 1200, 900], q: 0.9, vol: (0.06 + Math.random() * 0.06) * Math.min(1, (15 - i) / 6), attack: 0.003, dur: 0.05 })), // 짝짝짝(몇 사람)
  clap: () => Array.from({ length: 34 }, (_, i) => ({ at: i * 0.075 + Math.random() * 0.05, freq: [1500, 1200, 900], q: 0.9, vol: (0.06 + Math.random() * 0.08) * Math.min(1, (34 - i) / 12), attack: 0.003, dur: 0.05 })), // 짝짝짝
};
// 카페(cafe.js)에서 난 일을 소리로 낸다.
export function cafeSound(what) {
  if (what === 'type') typing(); else if (what === 'photo') sfx('snap'); else if (what === 'munch') sfx('eat'); else if (NOISES[what]) noise(what); else sfx(what);
}
// 옷가게(clothes.js)에서 난 일을 소리로 낸다. species: 짖는 강아지의 종
export function clothesSound({ what, species }) {
  if (what === 'bark') voice(species); else if (what === 'flash') sfx('snap'); else if (what === 'patch') sfx('pop'); else if (NOISES[what]) noise(what); else sfx(what);
}
// 목욕탕(bath.js)에서 난 일을 소리로 낸다.
export function bathSound(what) {
  if (what === 'pop') { noise('puffout'); sfx('pop'); } else if (what === 'ribbon') sfx('ribbon'); else if (what === 'photo') sfx('snap'); else if (NOISES[what]) noise(what);
}
export function noise(name) {
  if (!G.state.sound) return;
  const ac = audioCtx();
  if (ac && !clip(ac, name)) for (const { at = 0, ...n } of NOISES[name]()) (n.bloop ? bloop : hiss)(ac, ac.currentTime + 0.01 + at, n);
}
// 꼬치를 n개 센다: step초마다 한 음씩 올라간다.
export function counting(n, step) {
  if (!G.state.sound) return;
  const ac = audioCtx();
  if (!ac) return;
  for (let i = 0; i < n; i++) {
    const osc = ac.createOscillator(), gain = ac.createGain(), t = ac.currentTime + i * step;
    osc.type = 'triangle';
    osc.frequency.value = [784, 880, 988, 1175][i % 4];
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.setValueAtTime(0.1, t + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }
}

// 값을 처음 → 가운데(길이의 30%) → 끝으로 미끄러뜨린다. 숫자 하나면 그 값 그대로다.
function slide(param, value, t, dur) {
  const [from, mid, to] = Array.isArray(value) ? value : [value, value, value];
  param.setValueAtTime(from, t);
  param.exponentialRampToValueAtTime(mid, t + dur * 0.3);
  param.exponentialRampToValueAtTime(to, t + dur);
}

// 한 번 운다(t부터 v.dur초 동안).
function cry(ac, v, t) {
  const end = t + v.dur, out = ac.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.linearRampToValueAtTime(v.vol, t + v.attack);
  out.gain.setValueAtTime(v.vol, t + v.dur * 0.5);
  out.gain.exponentialRampToValueAtTime(0.0001, end);
  out.connect(ac.destination);
  const osc = ac.createOscillator();
  osc.type = 'sawtooth';
  slide(osc.frequency, v.f, t, v.dur);
  for (const [freq, amp] of v.mouth) {
    const band = ac.createBiquadFilter(), part = ac.createGain();
    band.type = 'bandpass';
    band.Q.value = 5;
    slide(band.frequency, freq, t, v.dur);
    part.gain.value = amp;
    osc.connect(band).connect(part).connect(out);
  }
  osc.start(t);
  osc.stop(end);
  if (!v.rough) return;
  const src = ac.createBufferSource(), band = ac.createBiquadFilter(), part = ac.createGain();
  src.buffer = noiseOf(ac);
  band.type = 'bandpass';
  band.frequency.value = v.mouth[1][0];
  band.Q.value = 1.5;
  part.gain.setValueAtTime(v.rough, t);
  part.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.06, v.dur));
  src.connect(band).connect(part).connect(out);
  src.start(t);
  src.stop(end);
}

// 동물 친구가 운다. excited면 한 번 더 운다(좋아하는 간식을 먹었을 때).
export function voice(species, excited = false) {
  if (!G.state.sound) return;
  const ac = audioCtx(), v = VOICES[species];
  if (!ac || !v) return;
  let t = ac.currentTime;
  for (let i = 0; i < v.times + (excited ? 1 : 0); i++) {
    let dur = CRIES[species] && clip(ac, CRIES[species][0], t, CRIES[species][1]);
    if (!dur) { cry(ac, v, t); dur = v.dur; }
    t += dur + v.gap;
  }
}
