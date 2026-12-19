// テスト用の入口：アドレスの最後に ?test を付けて開くと、本物の記録とは別の保存場所で、
// テスト用の試合（testData.js）が最初から入った状態で始まる。動作確認のたびに、サンプルを開いて1点ずつ記録しなくていいように。
// 保存場所の切り替えは Store.prefix（storage.js）。画面のいちばん上に、テスト中だと分かる帯を出す。
// ?test を付けずに開けば、いつもの記録に戻る（テスト用のデータは消えずに残る）。
// Vercel のプレビュー（settings.js の previewHostEnd）では、?test がなくてもいつもテスト用になる。
const TestMode = (() => {
  const preview = location.hostname.endsWith(Settings.previewHostEnd);
  const on = preview || new URLSearchParams(location.search).has('test');
  if (on) Store.prefix = 'test:'; // ほかのファイルが保存を読む前に切り替える（どのページでも storage.js のすぐあとに読み込む）

  // testData.js の試合を、Matches.importData に渡せる形にする
  //   試合の id は試合の日の時刻（一覧の並びと日付に使われる）。記録の id もいつも同じにする
  //   sameAs：ほかの試合と同じ記録を使う / take：その記録の最初の何点だけを使う
  function build(list = TestData.matches) {
    const byKey = new Map(list.map((m) => [m.key, m]));
    const empty = { course: null, winType: null, missType: null, cause: null, setupShot: null, memo: null };
    return {
      matches: list.map((m) => {
        const src = m.sameAs ? byKey.get(m.sameAs).records : m.records;
        const records = m.take ? src.slice(0, m.take) : src;
        return {
          id: String(Date.parse(m.date)), name: m.name, autoName: false, videos: [],
          records: records.map((r, i) => Object.assign({}, empty, r, { id: 'test-' + m.key + '-' + (i + 1), time: i * 30, videoKey: null })),
        };
      }),
    };
  }

  // テスト用の入口のときで、試合が1つもなければ、テスト用の試合を入れる（matches：Matches / upgrade：Rules.upgrade）
  //   起動したときは試合を選んでいない状態にしたいので、入れたあとに選択を外す
  function seedIfEmpty(matches, upgrade) {
    if (!on || matches.list().length > 0) return;
    matches.importData(build(), upgrade);
    matches.select(null);
  }

  // 帯の［日記を空にして試す］を押したあと（初めての人の画面を確かめるため）。［テスト用のデータを入れ直す］で消える
  const NO_DIARY_KEY = 'badminton-test-no-diary';

  // テスト用の入口のときで、日記が1つもなければ、テスト用の日記を入れる（diary：Diary）
  function seedDiaryIfEmpty(diary) {
    if (!on || Store.load(NO_DIARY_KEY, false)) return;
    const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return diary.dateStr(d); };
    diary.seed(TestData.diary.map(({ daysAgo, ...e }) => Object.assign({ date: day(daysAgo) }, e)), TestData.diaryExtraMenus);
  }

  // テスト用のデータを全部消して、開き直す（開き直すと seedIfEmpty でまた入る）
  function reset() {
    Store.clearPrefixed();
    location.reload();
  }

  // テスト用の日記だけを消して、日記を書いたことがない状態で開き直す（日記のページだけ。本物の日記は消えない）
  //   'badminton-diary' は diary.js の保存の名前
  function emptyDiary() {
    Store.remove('badminton-diary');
    Store.save(NO_DIARY_KEY, true);
    location.reload();
  }

  // ふだんの記録に戻る（アドレスから ?test を外して開く）
  function leave() {
    location.href = location.pathname;
  }

  // 画面のいちばん上の帯
  function showBanner() {
    const bar = document.createElement('div');
    bar.className = 'test-banner';
    bar.appendChild(document.createTextNode(TestData.bannerText));
    const again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'テスト用のデータを入れ直す';
    again.onclick = reset;
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = 'ふだんの記録にもどる';
    back.onclick = leave;
    bar.append(again);
    if (location.pathname.endsWith('diary.html')) {
      const empty = document.createElement('button');
      empty.type = 'button';
      empty.textContent = TestData.emptyDiaryLabel;
      empty.onclick = emptyDiary;
      bar.append(empty);
    }
    if (!preview) bar.append(back); // プレビューはいつもテスト用なので、戻る先がない
    document.body.prepend(bar);
  }

  if (on) showBanner();

  return { on, seedIfEmpty, seedDiaryIfEmpty, build };
})();
