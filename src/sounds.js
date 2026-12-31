// 녹음한 효과음의 자리표. .omp/sound-compare/make.py가 만든다(손으로 고치지 않는다).
// 상업용으로 써도 되고 출처를 안 적어도 되는 소리들이다. 필요한 만큼 자르고 크기를 맞춰서 한 파일로 묶었다. 원본은 저장소에 없다.
// 픽사베이(pixabay.com/sound-effects, Pixabay Content License): bell 88298(freesound_community), dogS 84707(freesound_community), dogM 419014(DRAGON-STUDIO), dogL 112717(solarmusic), howl 68624(freesound_community), cat 383821(Virtual_Vibes), eat 36186(freesound_community), fire 493874(IfYouEnjoyLikeIt), sizzle 104894(freesound_community), slurp 37066(freesound_community), pour 191451(floraphonic), cup 94933(freesound_community), blow 381892(spinopel), clap 198078(floraphonic), purr 156459(Universfield), curtain 105401(freesound_community), dress 106346(freesound_community), sew 102431(freesound_community), typing 356116(DRAGON-STUDIO), splash 79923(freesound_community), rub 83432(freesound_community), shake 94802(freesound_community), coin 236677(Driken5482)
// 케니(kenney.nl, CC0): snap switch33, place impactWood_light_002, place impactWood_light_000, cut drawKnife1, page bookFlip1, page bookFlip2, page bookFlip3, hanger beltHandle2, hanger beltHandle1, brush handleSmallLeather, done confirmation_001

export const SOUND_FILE = 'snd/shop-6ce5e5c1.mp3'; // 내용이 바뀌면 이름도 바뀐다(예전 파일이 브라우저에 남아 있어도 섞이지 않게)
export const SOUND_MARK = 0.1; // 파일 맨 앞의 표시음이 나는 때(초). 브라우저가 앞에 붙인 빈틈만큼 자리를 옮긴다
// 이름 → 토막들 [시작(초), 길이(초), 크기]. 여럿이면 낼 때마다 다른 것을 고른다
export const CLIPS = {
  bell: [[0.42, 0.588, 0.0789]],
  dogS: [[1.128, 0.198, 0.2078], [1.446, 0.198, 0.2209], [1.764, 0.208, 0.1983]],
  dogM: [[2.092, 0.258, 0.2092], [2.47, 0.258, 0.2084]],
  dogL: [[2.848, 0.298, 0.2358]],
  howl: [[3.266, 1.528, 0.1473]],
  cat: [[4.914, 0.648, 0.1412]],
  eat: [[5.682, 0.498, 0.159]],
  snap: [[6.3, 0.248, 0.2064]],
  furniture: [[6.668, 0.12, 0.2236], [6.908, 0.11, 0.1836]],
  fire: [[7.138, 1.15, 0.2939]],
  puff: [[8.408, 0.888, 0.0592]],
  sizzle: [[9.416, 1.448, 0.0328]],
  slurp: [[10.984, 0.278, 0.1434]],
  pour: [[11.382, 1.258, 0.1878]],
  cup: [[12.76, 0.318, 0.0885]],
  cut: [[13.198, 0.288, 0.0992]],
  page: [[13.606, 0.148, 0.1142], [13.874, 0.388, 0.167], [14.382, 0.209, 0.1497]],
  blow: [[14.711, 0.468, 0.1734]],
  cheers: [[15.299, 1.578, 0.076]],
  clap: [[16.997, 2.938, 0.0719]],
  purr: [[20.055, 2.318, 0.0725]],
  curtain: [[22.493, 0.578, 0.1287]],
  dress: [[23.191, 0.558, 0.0907]],
  hanger: [[23.869, 0.338, 0.0893], [24.327, 0.248, 0.0666]],
  sew: [[24.695, 2.448, 0.1048]],
  typing: [[27.263, 1.188, 0.0649], [28.571, 0.728, 0.0681], [29.419, 0.598, 0.0554]],
  splash: [[30.137, 0.62, 0.1493]],
  rub: [[30.877, 0.28, 0.0685], [31.277, 0.28, 0.0847], [31.677, 0.25, 0.1162]],
  shake: [[32.047, 1.428, 0.1346]],
  brush: [[33.595, 0.188, 0.1945]],
  coin: [[33.903, 0.318, 0.0699]],
  done: [[34.341, 0.29, 0.0493]],
};
// 종 → [녹음, 높이(배)]. 우는 횟수와 사이는 sfx.js의 VOICES를 따른다
export const CRIES = {
  maltese: ["dogS", 1.08],
  pome: ["dogS", 1.22],
  bichon: ["dogS", 1.0],
  poodle: ["dogS", 0.92],
  schnauzer: ["dogM", 0.92],
  shiba: ["dogM", 1.0],
  corgi: ["dogM", 1.1],
  cocker: ["dogM", 0.97],
  golden: ["dogL", 0.94],
  jindo: ["dogL", 1.08],
  beagle: ["howl", 1.0],
  cheese: ["cat", 0.95],
  tuxedo: ["cat", 0.82],
  graycat: ["cat", 1.12],
};
