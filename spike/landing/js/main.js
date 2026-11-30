// 試作：動画の上でシャトルが落ちた所をタップすると、コートのどこかに自動で変換する。
// 各部品をつなぐだけ。計算は court.js / homography.js、四隅のタップは corners.js、表示は overlay.js / miniCourt.js。
import { applyHomography } from './homography.js';
import { courtLines, toMySide, judge, pointName, CORNERS, CORNER_LABELS } from './court.js';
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
  // 見えない角の代わりに置いた点：コートのどの交わる点かを図で選んでもらう
  onNeedLabel: (i) => openPicker(i),
  onChange: redraw,
  onShuttle(pt) {
    video.pause();
    shots.push({ pt, time: video.currentTime });
    redraw();
  },
});

// 四隅・コートの線・シャトルの位置と、小さいコート図・判定を描き直す
function redraw() {
  fitStage();
  const hom = corners.homography();
  const lines = hom ? courtLines().map(([a, b]) => [applyHomography(hom.Hinv, a), applyHomography(hom.Hinv, b)]) : [];

  const n = corners.points().length;
  const sub = corners.wantSub();
  document.getElementById('cornerStep').textContent = corners.problem()
    ? '① ' + corners.problem()
    : sub ? '① 「' + CORNER_LABELS[n] + 'の角」の代わりに、動画で見えている「線が交わる点」を1つタップ（あとで、コートのどの点かを選びます）（' + n + '/4）'
    : corners.nextLabel()
      ? '① コートのいちばん外側の線の四隅を、奥の左 → 奥の右 → 手前の右 → 手前の左 の順にタップ（' + n + '/4）'
      : '① 四隅OK。黄色い線が実際のコートの線と重なっているか確かめる（ずれていたら黄色い点を指で動かす）';
  // 角が見えないとき：四隅を置いている途中で、代わりの点をまだ選んでいないときだけ
  document.getElementById('hiddenCornerBtn').hidden = !corners.nextLabel() || sub || !pickerBox.hidden;
  // どの角の代わりなのかが分かるよう、ボタンに今の番の角の名前を入れる
  if (n < 4) document.getElementById('hiddenCornerBtn').textContent = CORNER_LABELS[n] + 'の角が見えない';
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
  // 動画が出たら、動画の枠がいちばん上に来るまで動かす（動画全体が下のボタンより上に見えるように）
  video.addEventListener('loadeddata', () => document.getElementById('stage').scrollIntoView({ block: 'start' }), { once: true });
});
// 縦長の動画でも全体が画面に収まるよう、動画の枠の幅を決める（下のボタンの段に隠れて、手前の角が押せなかったため）
//   動画の上は2本指の拡大のため指でスクロールできないので、はみ出さないようにする
//   iPhone は再生するまで「大きさが分かった」合図を出さないことがあるので、描き直すたびに毎回合わせる
function fitStage() {
  if (!video.videoWidth) return;
  const dockH = document.querySelector('.dock').getBoundingClientRect().height;
  const avail = window.innerHeight - dockH - 16;
  const w = Math.max(160, Math.floor(avail * video.videoWidth / video.videoHeight)) + 'px';
  const stage = document.getElementById('stage');
  if (stage.style.maxWidth !== w) stage.style.maxWidth = w;
}
['loadedmetadata', 'loadeddata', 'canplay', 'play', 'resize'].forEach((t) => video.addEventListener(t, redraw));
window.addEventListener('resize', redraw);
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
  if (!pickerBox.hidden) { pickerBox.hidden = true; } // 図を開いたまま戻したときは、図も閉じる
  corners.undo();
};
document.getElementById('zoomResetBtn').onclick = () => zoom.reset();
// シャトルを1つ戻す：そのシャトルをタップした場面に戻って止める（そのまま付け直せるように）
document.getElementById('undoShotBtn').onclick = () => {
  const last = shots.pop();
  if (last) { video.pause(); video.currentTime = last.time; }
  redraw();
};
// 角が見えないとき：先に動画の上で見えている交わる点を置いてもらい、置いたあとで「コートのどの点か」を図で選ぶ
//   （図で選んでから動画に置く順番だと、iPhone で置けなかったため。置くのも選ぶのも、ふだんと同じ操作だけにする）
//   選んでもすぐには閉じない。選んだ点を目立たせて名前を出し、違っていたら押し直せる。「この点で決定」で閉じる
const pickerNote = document.getElementById('pickerNote');
const pickerOkBtn = document.getElementById('pickerOkBtn');
let pickedPoint = null;
let labelIndex = -1; // 今「コートのどの点か」を聞いている点の番号
function showPicker() {
  drawPicker(document.getElementById('picker'), {
    used: corners.usedCourt(labelIndex),
    target: CORNERS[labelIndex],
    chosen: pickedPoint,
    onPick(p) { pickedPoint = p; showPicker(); },
  });
  pickerNote.textContent = pickedPoint
    ? '選んだ点：' + pointName(pickedPoint) + '。合っていれば「この点で決定」（違っていたら押し直す）'
    : '今置いた点（' + (labelIndex + 1) + '番）は、コートのどの交わる点？（赤い枠＝見えない「' + CORNER_LABELS[labelIndex] + 'の角」）';
  pickerOkBtn.disabled = !pickedPoint;
}
function openPicker(i) {
  labelIndex = i;
  pickedPoint = null;
  showPicker();
  pickerBox.hidden = false;
  redraw();
}
document.getElementById('hiddenCornerBtn').onclick = () => corners.markHidden();
pickerOkBtn.onclick = () => {
  if (!pickedPoint) return;
  pickerBox.hidden = true;
  corners.setLastCourt(pickedPoint);
};
// やめる：置いた代わりの点も消す（コートのどこか分からない点は使えないため）
document.getElementById('pickerCancelBtn').onclick = () => { pickerBox.hidden = true; corners.dropLast(); };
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
