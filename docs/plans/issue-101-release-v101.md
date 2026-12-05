# v1.0.1 リリース準備（#101）

- 基準main：`15a99fe944d756889b6dcc2f2c1ba97b730725e2`（#100マージ後）
- [マージ後CI #58](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47450122330)・[Pages #21](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47450122364) は成功。#100の最終HEADの既存関数8,820項目・実ブラウザ28確認・代表v1.0.0 JSON2例・CSP／外部通信検証を再利用。
- #96・#97・#90のみを対象とする。#94・#95・#88はv1.1.0候補（#87は#88に統合済み）。
- 版番号2箇所と変更履歴を更新し、スキーマ6・CSP・アプリの機能コードは維持する。

## マニュアル
[追加・変更点](../manual/v101-changes.md) は最新USER_GUIDEを基にした差分原稿。既存v1.0.0 Word原本とPDFは保管する。v1.0.1の原本・PDFは、原本の版変更と差分の追記・必要箇所の修正だけで作成する。旧画面を撮り直さず、必要なら#100のCI画像（39-section-department-sample-choice.png、40-section-department-sample-confirmed.png）を利用する。生成後に対象版・変更頁・ページ数・読みやすさを確認し、READMEのリンクを同版PDFに差し替える。現時点ではバイナリ原本・PDFをGitHub接続から取得できず、未生成。GUIやCodexによる全編再制作は不要。

WindowsでWordが利用できる場合は、リリース準備ブランチで `powershell -NoProfile -File docs/manual/prepare-v101.ps1` を実行する補助スクリプトを用意した。Wordを非表示で起動し、既存原本のコピーの版表記を更新、差分原稿を末尾に追記、PDFを生成する。元ファイルは変更せず、既存の候補ファイルは上書きせず、gitの操作や公開は行わない。現在の環境ではWord実機と原本を取得できないため未実行。生成結果の表紙・追記頁・既存頁の崩れ・版を確認し、必要に応じ差分だけ修正する。

## Excel実機確認（#97）
架空データで遷移サマリーCSVを出力し、Excelで開く。先頭記号のある名称が数式として実行されず文字列として扱われること、通常の日本語・カンマ・引用符を含む代表値が意図どおり表示されることを短時間で確認する。アプリの元データ・JSONが変わっていないことを確認。実施不能なら未確認として記録する。全機能の実機再検証は行わない。

## 配布準備
1. リリース準備PR最終HEADのCI、版番号・原本/PDFの整合を確認。管理者承認までドラフトを維持。
2. マージ後、最終mainのCI・Pages・ファイルを確認する。
3. HTML・同版PDFをZIPに収録し、SHA-256を記録。Releaseの変更不可設定を確認する。
4. 最終mainを対象にドラフトReleaseを作成。必要なら認証済みGitHub CLIの `gh release create ... --draft --target <検証済みSHA>` を使う。本文・添付のdigestとZIP内容を照合する。
5. 正式公開は別途管理者承認後。公開後に再取得・開封・ハッシュ照合を記録。未確認事項を明示する。
