// 장면 앨범의 사진: 그 순간의 가게를 작게 잘라 PNG 글(data URL)로 둔다.
// 저장과 백업 코드에는 본 장면의 이름(state.album)만 들어가고, 사진은 이 기기에만 따로 둔다(백업 코드가 메신저 한 번에 들어가는 길이를 넘지 않게).
// 사진이 없는 장면은 다음에 그 장면이 나올 때 다시 찍는다(care.js의 scene).
import { mirror } from './device.js';

const KEY = 'schnauzer-cafe-album';
export const SHOT_W = 56, SHOT_H = 44; // 사진 한 장의 크기(픽셀)
let photos = null;

function all() {
  if (photos) return photos;
  try { photos = JSON.parse(localStorage.getItem(KEY)); } catch { /* 깨진 앨범은 버린다. 다음에 다시 찍는다 */ }
  return (photos = photos && typeof photos === 'object' ? photos : {});
}
function keep() {
  const json = JSON.stringify(photos);
  try { localStorage.setItem(KEY, json); } catch { /* 저장 공간이 막힌 브라우저 */ }
  mirror(KEY, json);
}

export const photoOf = id => all()[id] || null;
export const hasPhoto = id => !!photoOf(id);
export function savePhoto(id, url) {
  all()[id] = url;
  keep();
}
// 지우면 다음에 그 장면이 나올 때 다시 찍는다.
export function dropPhoto(id) {
  delete all()[id];
  keep();
}
export function clearPhotos() {
  photos = {};
  try { localStorage.removeItem(KEY); } catch { /* 위와 같음 */ }
  mirror(KEY, null);
}
