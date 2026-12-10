// 記録画面の［🎤 声で選ぶ］（表示と、ブラウザの音声認識を動かすだけ）
// 聞き取った文をどのボタンに当てはめるかは、init で受け取る onHeard に任せる（voiceParse.js）。
// iPhone の Safari では、声は Apple に送られて文字になる（動画や記録は送らない）。ネットが要る。
const VoiceInput = (() => {
  // 押したときに探す（あとから差し替えて試せるように）
  const recognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  const dialog = document.getElementById('dialog');
  const row = document.getElementById('voiceRow');
  const btn = document.getElementById('voiceBtn');
  const status = document.getElementById('voiceStatus');
  const HINT = '例：「相手 スマッシュ 決まった 甘い球 ロブ」と話すと、ボタンが選ばれる';
  const IDLE_LABEL = '🎤 声で選ぶ';
  const ERRORS = {
    'not-allowed': 'マイクが使えません。ブラウザの設定でマイクを許可して（iPhone は 設定 → Safari → マイク）、もう一度押してください',
    'service-not-allowed': 'マイクが使えません。ブラウザの設定でマイクを許可して（iPhone は 設定 → Safari → マイク）、もう一度押してください',
    'no-speech': '声が聞こえませんでした。もう一度押して、話してください',
    'audio-capture': 'マイクが見つかりません。マイクをつないで、もう一度押してください',
    network: 'ネットにつながっていないと使えません。つながってから、もう一度押してください',
  };
  let rec = null; // 聞いている間だけ持つ

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = 'voice-status' + (kind ? ' ' + kind : '');
  }

  function stop() {
    if (rec) { rec.abort(); rec = null; }
    btn.textContent = IDLE_LABEL;
    btn.classList.remove('listening');
  }

  // onHeard(texts)：聞き取った文の候補（よさそうな順）を受け取り、選んだ名前の配列を返す
  function start(onHeard) {
    const Recognition = recognition();
    rec = new Recognition();
    rec.lang = 'ja-JP';
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    const mine = rec;
    let done = false;
    rec.onresult = (e) => {
      if (rec !== mine) return; // 止めたあとに届いた結果は使わない
      const result = e.results[e.results.length - 1];
      const text = result[0].transcript;
      if (!result.isFinal) { setStatus('聞いています：「' + text + '」'); return; }
      done = true;
      const texts = Array.from(result, (alt) => alt.transcript);
      const picked = onHeard(texts);
      if (picked.length > 0) {
        setStatus('「' + text + '」→ ' + picked.join('・') + ' を選んだ。違う所は押し直してください', 'ok');
      } else {
        setStatus('「' + text + '」と聞こえたが、選べる言葉がなかった。ボタンに書いてある言葉で話してください', 'error');
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'aborted') return;
      done = true;
      setStatus(ERRORS[e.error] || '聞き取れませんでした（' + e.error + '）。もう一度押してください', 'error');
    };
    rec.onend = () => {
      if (rec !== mine) return; // すでに止めた・次を始めた
      if (!done) setStatus('声が聞こえませんでした。もう一度押して、話してください', 'error');
      stop();
    };
    btn.textContent = '■ 聞くのをやめる';
    btn.classList.add('listening');
    setStatus('聞いています…話し終わると自動で止まります');
    try {
      rec.start();
    } catch (err) {
      stop();
      setStatus('聞き始められませんでした。もう一度押してください', 'error');
    }
  }

  function init({ onHeard }) {
    // 設定で止めているとき（settings.js の voiceInput）と、音声認識がないブラウザでは、ボタンごと出さない
    if (!Settings.voiceInput || !recognition()) return;
    row.hidden = false;
    setStatus(HINT);
    btn.onclick = () => {
      if (!rec) { start(onHeard); return; }
      stop();
      setStatus(HINT);
    };
    // 記録画面を閉じたら（保存・やめる・見直す）、聞くのをやめて案内を元に戻す
    dialog.addEventListener('close', () => { stop(); setStatus(HINT); });
  }

  return { init };
})();
