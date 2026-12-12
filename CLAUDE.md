# CLAUDE.md（このプロジェクト用）

全プロジェクト共通の決まり（日本語で返す・UI の原則・ファイルを役割で分ける など）は `C:\Users\samur\.claude\CLAUDE.md`。
ここには、このアプリだけの決まりを書く。

## このアプリ
- バドミントンの試合動画を見ながら、1点ごとに「誰が・どのショットで・どうなったか・失点の原因」を記録し、集計で弱点を見るアプリ
- 使う人：中学生の選手とコーチ・保護者。スマホ（とくに iPhone の Safari）で使うのが中心
- 公開：https://badminton-analyzer-delta.vercel.app （main にマージすると Vercel が自動で公開）
- ふつうの HTML / CSS / JavaScript だけ（ビルドなし・ライブラリなし）。記録はブラウザの中（localStorage）に保存し、動画はどこにも送らない
- README.md は作り始めのころのままで古い。今の機能は FEATURES.md を見る

## 動かして確かめる
- 確認用のサーバーは `.claude/launch.json` の `badminton-analyzer`（ポート 5175）。画面に出る変更は、ここで動かして確かめてから報告する
- 記録が入った状態で確かめたいときは、アドレスの最後に `?test` を付けて開く（`testMode.js`）。本物の記録とは別の保存場所に、テスト用の試合（`testData.js`）が入った状態で始まる。iPhone でも同じ
- iPhone だけで起きる不具合がある（押した合図が届かない、全画面の形が違う など）。PC で動いても、iPhone で確かめたかどうかを報告で分けて書く

## ファイルの分け方
`js/` は1つの部品＝1ファイル。各ファイルの1行目に役割が書いてあるので、直す前にそこを読む。

- **つなぐだけ**：`main.js`。部品どうしをつなぐだけにする。すでに大きいので、処理を足すときは新しい部品のファイルを作って、main.js にはつなぐ行だけ足す
- **表示だけ**：`player.js` `list.js` `statsView.js` `pastMatches.js` `finishView.js` `endNotice.js` `undoBar.js` `trashView.js` `voiceInput.js` `themeView.js` `stepGuide.js` `focusMode.js` など
- **計算だけ（画面に触らない）**：`stats.js` `weakness.js` `homography.js` `courtPoints.js` `cutDetect.js` `voiceParse.js` `progress.js`（練習テーマを前の試合と比べる）
- **データ**：`matches.js`（試合と記録）、`clips.js`（開いている動画）、`trash.js`（最近削除した項目）、`theme.js`（練習テーマ）、`storage.js`（保存の仕組みだけ）
- **設定（増やす・変えるときはここだけ直す）**
  - 選択肢：`options.js`（声で選ぶときの別の言い方は `voiceWords.js`）
  - 記録のルール（どの項目を出すか・必須か）：`rules.js`
  - 数字の調整値：`settings.js`
  - 集計の項目：`stats.js` の `SECTIONS`、弱点のひとこととテーマの文：`weakness.js` の `RULES`
  - 画面の文：`stepGuideData.js`（手順の案内）、`prepHelpData.js`（記録の準備の説明）、`sampleData.js`（サンプル）、`testData.js`（`?test` で入るテスト用の試合）
- `index.html` で `<script>` を並べた順に読み込む（モジュールは使っていない）。新しいファイルは、使う側より前に足す

## このアプリで決めたこと（変えるときはユーザーに聞く）
- **動画を開いている＝記録できる**。動画を開いていないとき（ホーム・前の試合を見ているとき）は見るだけ。再生・ここで記録・直す・削除は出さない（`body.no-video`）。「閲覧中／編集中」の切り替えボタンは作らない
- **［記録をおわる］は、開いてから記録を足した・直した・消したときだけ出す**。保存したら動画を閉じて、［集計を見る］［続きを記録する］［ホームにもどる］を選んでもらう
- **確認の画面は出さず、元に戻せるようにする**。消した試合・動画・記録は「最近削除した項目」（`trash.js`）に30日取っておき、直後は8秒の［元に戻す］、あとからはホームの一番下から戻せる。新しく「消す」操作を足すときも、ここに入れる。取り消せない［完全に削除］だけは2回押してもらう
- **記録は1点ごとに自動で保存**。［記録をおわる］で保存するのは試合名だけ
- 「誰が」「ショット」は、いつも最後にシャトルを打った人とその球（`rules.js` の冒頭）
- **動画は残さない。残すのは記録と集計だけ**（スマホの容量を食うため。YouTube に上げる案はやめた。作りはブランチ `feature/youtube-upload` に残っている）。このアプリの特徴は「練習テーマで、前の試合より良くなったかが分かる」こと。テーマは1つだけ、回数ではなく割合で比べる

## 不具合を直すとき
- 推測で直さず、先に原因を確かめる。画面に「押した合図がどこに届いたか」などを一時的に出して調べる（iPhone の不具合を推測で10回以上直そうとして、調べたら2回で分かった失敗から）
- iPhone では SVG の上を押しても合図が届かないことがある。押す所は HTML のボタンにする（`calibPicker.js` の冒頭）
- 全画面で操作ボタンが黒い幕の下に隠れたことがある（親の `position: sticky` が原因）。重なり順の不具合は、まず親の要素の position・z-index を疑う

## 機能を足した・変えたとき
- `FEATURES.md` の表に1行足す、または書き直す（足した日・何のため）。ユーザーが使って困ったことが元なら「（使ってみた感想から）」と添える
- 週報は `C:\Users\samur\Desktop\weekly-reports\YYYYMMDD.md`（土曜）。そのときに FEATURES.md も見直す

## Git
- 1つの PR＝1つの話題。ブランチは `feature/〜`（直しも同じ）
- コミットと PR の文は日本語で、「何をしたか」と「なぜ」を書く
- 画面に出る変更の PR は、説明のいちばん上に iPhone で確かめるリンクを書く：`https://badminton-analyzer-git-<ブランチ名の / を - にしたもの>-nobu-chines-projects.vercel.app/?test`（例：`feature/test-mode` → `...-git-feature-test-mode-...`）。メールの［Preview］から開くと `?test` が付かず、テスト用の試合が入らないため（使ってみた感想から）
- PowerShell では `git commit -F -` にヒアストリングを渡すと失敗する。文は一時ファイルに書いて `git commit -F <ファイル>`、`gh pr create --body-file <ファイル>` を使う
- マージしたら、聞かずにブランチ（手元と GitHub）を消し、その PR の GitHub 通知メールを Gmail のゴミ箱へ移す（完全には消さない）
