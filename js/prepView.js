// 記録の準備の画面：画面いっぱいの専用の画面で、動画の上にコートの四隅を置いてもらう。
// 今の動画（同じファイル）を、この画面の中の別の動画で開く。本体の動画の場所や全画面の仕組みには手を入れない。
// 四隅の処理は calibration.js、拡大は calibZoom.js、点を選ぶ図は calibPicker.js、描画は calibOverlay.js。
// ここは、それらをつないで画面を出し入れするだけ。
const PrepView = (() => {
  const $ = (id) => document.getElementById(id);
  const layer = $('prep');
  const video = $('prepVideo');
  const canvas = $('prepCanvas');
  const stage = $('prepStage');
  const pickerBox = $('prepPickerBox');
  const pickerNote = $('prepPickerNote');
  const pickerOkBtn = $('prepPickerOkBtn');
  const { CORNERS, CORNER_LABELS, pointName, lines } = CourtPoints;

  let onDone = null;
  let pickedPoint = null; // 図で今選んでいる点
  let labelIndex = -1;    // 今「コートのどの点か」を聞いている点の番号

  const overlay = CalibOverlay.create(canvas, video);
  const zoom = CalibZoom.create(stage, $('prepInner'), { onChange: () => redraw() });
  const calib = Calibration.create(canvas, video, {
    onChange: () => redraw(),
    // 2本指で拡大している間と、点を選ぶ図が開いている間は、点を置かない
    isBlocked: () => zoom.isPinching() || !pickerBox.hidden,
    onNeedLabel: (i) => openPicker(i),
  });

  // 縦長の動画でも全体が画面に収まるよう、動画の枠の幅を決める（動画の上は指でスクロールできないため）
  //   iPhone は再生するまで「大きさが分かった」合図を出さないことがあるので、描き直すたびに合わせる
  //   スマホで縦長の動画のときは、ボタンを動画の右に縦に並べる（side）。下に並べると高さが足りず、
  //   iPhone SE では動画の幅が画面の4割ほどになっていたため。横が余るので、そこにボタンを置く
  function fitStage() {
    if (!video.videoWidth) return;
    const ratio = video.videoWidth / video.videoHeight;
    const side = ratio < 1 && window.innerWidth < Settings.prepSideMaxWidth;
    layer.classList.toggle('side', side);
    const head = $('prepHead').getBoundingClientRect().height;
    const dock = $('prepDock').getBoundingClientRect();
    const byHeight = side
      ? (window.innerHeight - head - 8) * ratio
      : (window.innerHeight - head - dock.height - 16) * ratio;
    const byWidth = side ? window.innerWidth - dock.width - 16 : Infinity;
    const w = Math.max(160, Math.floor(Math.min(byHeight, byWidth))) + 'px';
    if (stage.style.maxWidth !== w) stage.style.maxWidth = w;
  }

  function redraw() {
    if (layer.hidden) return;
    fitStage();
    const n = calib.count();
    const hom = calib.homography();
    const problem = calib.problem();
    const checking = calib.checking();
    const sub = calib.wantSub() || checking || !pickerBox.hidden; // 角の代わりに交わる点を使っている途中
    $('prepStep').textContent = problem
      ? problem
      : checking
        ? '赤い輪の点が、線の交わる所に合っているか確かめる（2本指で拡大できる。違っていたら、正しい所をタップ）'
        : calib.wantSub()
          ? '代わりに、見えている「線が交わる点」を1つタップ（' + n + '/4）'
          : calib.nextLabel()
            ? '「' + CORNER_LABELS[n] + '」の角（いちばん外側の線）をタップ（' + n + '/4）'
            : !pickerBox.hidden
              ? '今置いた点が、コートのどの点かを図で選ぶ'
              : '黄色い線がコートの線と重なれば準備完了（ずれていたら点を指で動かす）';
    // 今の番の角を、小さなコート図で見せる（角が見えないときは、交わる点を黄色で、見えない角に赤い×）
    const target = sub ? (checking || !pickerBox.hidden ? n - 1 : n) : n;
    PrepHelp.drawMap($('prepMap'), {
      target: target < 4 ? target : null, numbers: !sub, intersections: sub, cross: sub,
    });
    // 確かめている間は、主ボタンを［この点でコート図へ］にする（主ボタンは1つだけ）
    $('prepSubOkBtn').hidden = !checking;
    $('prepDoneBtn').hidden = checking;
    // 角が見えないとき：四隅を置いている途中で、図が開いていないときだけ。どの角の代わりかを名前で出す
    const hiddenBtn = $('prepHiddenBtn');
    hiddenBtn.hidden = !calib.nextLabel() || calib.wantSub() || !pickerBox.hidden;
    if (n < 4) hiddenBtn.textContent = CORNER_LABELS[n] + 'の角が見えない';
    $('prepUndoBtn').disabled = n === 0 && !calib.wantSub();
    $('prepDoneBtn').disabled = !hom;
    const ls = hom ? lines().map(([a, b]) => [Homography.apply(hom.Hinv, a), Homography.apply(hom.Hinv, b)]) : [];
    overlay.draw({
      points: calib.points(), lines: ls, nextLabel: calib.nextLabel(), preview: calib.preview(), zoom: zoom.scale(),
      checking: checking ? n - 1 : -1,
    });
  }

  // 角が見えないとき：置いた所を動画の上で確かめたあと（［この点でコート図へ］）、「コートのどの交わる点か」を図で選ぶ。
  // 選んでもすぐには閉じず、
  // 選んだ点を目立たせて名前を出す（違っていたら押し直せる）。［この点に決める］で閉じる
  function showPicker() {
    CalibPicker.draw($('prepPicker'), {
      used: calib.usedCourt(labelIndex),
      target: CORNERS[labelIndex],
      chosen: pickedPoint,
      onPick(p) { pickedPoint = p; showPicker(); },
    });
    pickerNote.textContent = pickedPoint
      ? '選んだ点：' + pointName(pickedPoint)
      : '今置いた点は、コートのどこ？（赤い枠＝見えない角）';
    pickerOkBtn.disabled = !pickedPoint;
  }
  function openPicker(i) {
    labelIndex = i;
    pickedPoint = null;
    showPicker();
    pickerBox.hidden = false;
    redraw();
  }
  function closePicker() { pickerBox.hidden = true; redraw(); }

  // onDoneFn(結果)：［この準備で記録を始める］を押したとき。結果は { img: 映像の4点, court: コートの4点, w, h }
  // onClose()：閉じたとき（決めたとき・やめたときのどちらも）
  let onClose = () => {};
  function init({ onDone: done, onClose: closed }) {
    onDone = done;
    if (closed) onClose = closed;
    ['loadedmetadata', 'loadeddata', 'canplay', 'seeked', 'resize'].forEach((t) => video.addEventListener(t, redraw));
    window.addEventListener('resize', redraw);
    $('prepCancelBtn').onclick = close;
    // 1つ戻す：図が開いているときは、図を閉じて置いた所を確かめる所へ（ほかは calibration.js の undo）
    $('prepUndoBtn').onclick = () => {
      if (!pickerBox.hidden) { pickerBox.hidden = true; calib.backToCheck(); } else calib.undo();
    };
    // 角が見えない：最初は説明を出してから（次から出さないなら、すぐ）交わる点を置く番にする
    $('prepHiddenBtn').onclick = () => PrepHelp.show('hidden', calib.count(), () => calib.markHidden());
    $('prepZoomResetBtn').onclick = () => zoom.reset();
    const step = (sec) => { video.pause(); video.currentTime = Math.min(video.duration || 0, Math.max(0, video.currentTime + sec)); };
    $('prepBack3Btn').onclick = () => step(-3);
    // 押し続けると1コマずつ続けて動く（holdRepeat.js）
    HoldRepeat.attach($('prepBackBtn'), () => step(-Settings.frameSeconds));
    HoldRepeat.attach($('prepFwdBtn'), () => step(Settings.frameSeconds));
    $('prepFwd3Btn').onclick = () => step(3);
    pickerOkBtn.onclick = () => { if (pickedPoint) { calib.setLastCourt(pickedPoint); closePicker(); } };
    // 置いた所でいい → 図で選ぶ
    $('prepSubOkBtn').onclick = () => calib.confirmSub();
    // 動画の点を直す：図を閉じて、置いた所を確かめる所へ戻る（置いた点は残す）
    $('prepPickerCancelBtn').onclick = () => { pickerBox.hidden = true; calib.backToCheck(); };
    $('prepPickerSideBtn').onclick = () => {
      const left = pickerBox.classList.toggle('left');
      $('prepPickerSideBtn').textContent = left ? '右へ ▶' : '◀ 左へ';
    };
    $('prepDoneBtn').onclick = () => {
      if (!calib.homography()) return;
      const result = Object.assign(calib.result(), { w: video.videoWidth, h: video.videoHeight });
      onDone(result);
      close();
    };
  }

  // url：動画のURL（本体と同じファイル） / time：始める場面（秒）
  function open(url, time) {
    layer.hidden = false;
    document.body.classList.add('prep-open');
    pickerBox.hidden = true;
    zoom.reset();
    calib.reset();
    video.src = url;
    video.addEventListener('loadedmetadata', () => { video.currentTime = time || 0; }, { once: true });
    redraw();
    PrepHelp.show('start', 0, redraw); // 最初に1回、置き方の説明（次から出さないなら出さない）
  }

  function close() {
    layer.hidden = true;
    pickerBox.hidden = true;
    document.body.classList.remove('prep-open');
    video.pause();
    video.removeAttribute('src');
    video.load();
    onClose();
  }

  return { init, open, isOpen: () => !layer.hidden };
})();
