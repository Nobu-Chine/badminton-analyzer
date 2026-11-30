// 試作：動画の上でシャトルが落ちた所をタップすると、コートのどこかに自動で変換する。
// 各部品をつなぐだけ。計算は court.js / homography.js、四隅のタップは corners.js、表示は overlay.js / miniCourt.js。
import { applyHomography } from './homography.js';
import { courtLines, toMySide, judge, pointName, CORNERS } from './court.js';
import { drawPicker } from './picker.js';
import { createCorners } from './corners.js';
import { createOverlay } from './overlay.js';
import { drawMiniCourt } from './miniCourt.js';
import { createZoom } from './zoom.js';

const video = document.getElementById('video');
const canvas = document.getElementById('overlay');
const overlay = createOverlay(canvas, video);
const resultBox = document.getElementById('result');
const meNearBox = document.getElementById('meNear');
let shots = []; // シャトルの位置 { pt: 動画のピクセル [x, y], time: タップした動画の時間 }

const zoom = createZoom(document.getElementById('stage'), document.getElementById('zoomInner'), { onChange: () => redraw() });
// 点を選ぶ図を出している間は、動画の上を押しても点を置かない（図を押したつもりが、後ろの動画に置かれないように）
const pickerBox = document.getElementById('pickerBox');
const corners = createCorners(canvas, video, {
  isPinching: () => zoom.isPinching() || !pickerBox.hidden,
  onChange: redraw,
  onShuttle(pt) {
    video.pause();
    shots.push({ pt, time: video.currentTime });
    redraw();
  },
});

// 四隅・コートの線・シャトルの位置と、小さいコート図・判定を描き直す
function redraw() {
  const hom = corners.homography();
  const lines = hom ? courtLines().map(([a, b]) => [applyHomography(hom.Hinv, a), applyHomography(hom.Hinv, b)]) : [];

  const n = corners.points().length;
  const sub = corners.substitute();
  document.getElementById('cornerStep').textContent = corners.problem()
    ? '① ' + corners.problem()
    : sub ? '① 選んだ点「' + pointName(sub) + '」を、動画の上でタップ（' + n + '/4）'
    : corners.nextLabel()
      ? '① コートのいちばん外側の線の四隅を、奥の左 → 奥の右 → 手前の右 → 手前の左 の順にタップ（' + n + '/4）'
      : '① 四隅OK。黄色い線が実際のコートの線と重なっているか確かめる（ずれていたら黄色い点を指で動かす）';
  // 角が見えないとき：四隅を置いている途中で、代わりの点をまだ選んでいないときだけ
  document.getElementById('hiddenCornerBtn').hidden = !corners.nextLabel() || !!sub;
  document.getElementById('shotStep').hidden = !hom;
  // 「四隅を1つ戻す」は点を1つでも置いたら出す。そろったあとに押したときは確認を出す（押し間違えて消さないように）
  document.getElementById('undoCornerBtn').hidden = corners.points().length === 0;
  document.getElementById('redoCornersBtn').hidden = !!corners.nextLabel();
  document.getElementById('undoShotBtn').disabled = shots.length === 0;

  // シャトルの位置をコートの位置（メートル、自分が y>0）に変換
  const spots = hom ? shots.map((s) => toMySide(applyHomography(hom.H, s.pt), meNearBox.value === 'near')) : [];
  drawMiniCourt(document.getElementById('mini'), spots);
  let message = '';
  if (spots.length > 0) {
    const last = spots[spots.length - 1];
    message = judge(last).text + '（ネットから ' + Math.abs(last[1]).toFixed(1) + 'm）';
  }
  resultBox.textContent = message;
  overlay.draw({ points: corners.points(), lines, shots: shots.map((s) => s.pt), nextLabel: corners.nextLabel(), message,
    preview: corners.preview(), zoom: zoom.scale() });
}

document.getElementById('file').addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (!f) return;
  video.src = URL.createObjectURL(f);
  shots = [];
  zoom.reset();
  corners.reset();
});
video.addEventListener('loadedmetadata', redraw);
video.addEventListener('seeked', redraw);
document.getElementById('playBtn').onclick = () => (video.paused ? video.play() : video.pause());
video.addEventListener('play', () => { document.getElementById('playBtn').textContent = '⏸ 停止'; });
video.addEventListener('pause', () => { document.getElementById('playBtn').textContent = '▶ 再生'; });
document.getElementById('backBtn').onclick = () => { video.pause(); video.currentTime = Math.max(0, video.currentTime - 1 / 30); };
document.getElementById('fwdBtn').onclick = () => { video.pause(); video.currentTime += 1 / 30; };
// 3秒ずつ前後に動かす（止めずに、再生中ならそのまま続ける）
const skip = (sec) => { video.currentTime = Math.min(video.duration || 0, Math.max(0, video.currentTime + sec)); };
document.getElementById('back3Btn').onclick = () => skip(-3);
document.getElementById('fwd3Btn').onclick = () => skip(3);
document.getElementById('undoCornerBtn').onclick = () => {
  if (!corners.nextLabel() && !confirm('4つ目の点を消して、置き直しますか？\n（少しずれただけなら、黄色い点を指でつかんで動かせます）')) return;
  corners.undo();
};
document.getElementById('zoomResetBtn').onclick = () => zoom.reset();
// シャトルを1つ戻す：そのシャトルをタップした場面に戻って止める（そのまま付け直せるように）
document.getElementById('undoShotBtn').onclick = () => {
  const last = shots.pop();
  if (last) { video.pause(); video.currentTime = last.time; }
  redraw();
};
// この角は見えない → 代わりに使う交わる点を、小さいコート図から選ぶ
const pickerNote = document.getElementById('pickerNote');
document.getElementById('hiddenCornerBtn').onclick = () => {
  pickerNote.textContent = '動画で見えている「線が交わる点」を選ぶ（赤い枠＝見えない角）';
  debugLog = [];
  pickerDebug.textContent = '（ここに、触ったときの様子が出ます）';
  drawPicker(document.getElementById('picker'), {
    used: corners.usedCourt(),
    target: CORNERS[corners.points().length],
    onPick(p) { pickerBox.hidden = true; corners.useSubstitute(p); },
    // 原因を見分けるため、押したら一瞬「押しました」と出す（出なければ、押した合図が届いていない）
    onTouched() { pickerNote.textContent = '押しました'; },
  });
  pickerBox.hidden = false;
  document.getElementById('stage').scrollIntoView({ block: 'start' }); // 動画と図を一緒に見られるように
};
// 調べるための表示：図を出している間、画面のどこを触っても、届いた合図と受け取った部品を出す
//   （iPhone で図の点が押せない原因を見分けるため。原因が分かったら消す）
const pickerDebug = document.getElementById('pickerDebug');
let debugLog = [];
const describe = (el) => (el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') : 'なし');
['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click'].forEach((type) => {
  document.addEventListener(type, (e) => {
    if (pickerBox.hidden) return;
    const t = e.touches && e.touches[0] ? e.touches[0] : (e.changedTouches && e.changedTouches[0]) || e;
    const under = document.elementFromPoint(t.clientX, t.clientY);
    debugLog = debugLog.concat(type + '→' + describe(e.target) + '（真下：' + describe(under) + '）').slice(-4);
    pickerDebug.textContent = debugLog.join(' / ');
  }, true);
});
document.getElementById('pickerCancelBtn').onclick = () => { pickerBox.hidden = true; };
// 図が見たい所に重なったら、左右に動かす
document.getElementById('pickerSideBtn').onclick = () => {
  const left = pickerBox.classList.toggle('left');
  document.getElementById('pickerSideBtn').textContent = left ? '右へ ▶' : '◀ 左へ';
};
document.getElementById('redoCornersBtn').onclick = () => {
  if (confirm('四隅を最初から置き直しますか？（シャトルの点は残ります）')) { pickerBox.hidden = true; corners.reset(); }
};
meNearBox.addEventListener('change', redraw);
redraw();
