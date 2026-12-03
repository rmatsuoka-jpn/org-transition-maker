# ChatGPT・GitHub Actions 開発環境（#68）

## 方針
原則としてChatGPTが実装、検証、修正、PR作成を担当する。GitHubプラグインを使用し、直接のgit/npm通信が使えなくてもActionsで代替する。双方で実施不能な作業のみ理由・範囲・完了条件を明示してCodexへ依頼。実機LGWAN・Windows Edge/Chrome固有の挙動、Office貼付、物理印刷は人または必要に応じCodexで確認。CI成功は実機の全項目成功ではない。

参照：[offline-qr-transfer 開発環境の実測記録](https://github.com/rmatsuoka-jpn/offline-qr-transfer/blob/main/docs/chatgpt-development-environment.md)。アプリ本体へのnpm依存・ビルド・分割は導入しない。CIのみPlaywright CoreとOS日本語フォントを使用する。

## CIの実行条件と省コスト方針
- main向けPR（ドラフトを含む）、main更新、手動実行。開発ブランチのpushイベントは別途起動しない。アプリ・サンプル・テスト・検証workflowの変更時に自動実行。文書だけのPRは対象外。検証必要な最終HEADでCIが未実行なら手動実行等で確認する。pathsでスキップされるworkflowをそのまま必須チェックに設定しない。
- 同一PRの旧runをキャンセルする。mainの各対象コミットと手動実行は独立。15分のタイムアウト。標準ubuntu-latestを使用し、slim/ARM、キャッシュ追加、並列化は必要性・実測効果が出るまで保留。
- 参考：[GitHub Actionsのコスト改善事例](https://handat.hatenablog.com/entry/github-actions-cost-reduction)。公開標準ランナーであっても実行時間、待ち時間、無駄な実行を抑える。機能単位で変更をまとめてからpushし、失敗を隠さない。
- PRはhead SHAを明示checkoutし、HEAD一致を確認。mainはpush SHA。#68開始時のmainは40桁SHA-1（fda8f4c76c119441b9a79523a39c019719f4cb5a）。標準checkoutを維持し、形式不一致が実際に生じたときだけ参照先の手順を検討する。
- 権限はcontents: read、認証情報をcheckoutに残さない。Pages公開とは独立し、公開処理は変更しない。

## 実行方法
Node.js、npm、Chrome/Chromium、日本語フォントがある場合：
```sh
node --test tests/*.test.cjs
npm ci --prefix tests/browser --ignore-scripts --no-audit --no-fund
BROWSER_BIN="$(command -v google-chrome || command -v chromium)" node tests/browser/smoke.cjs
```
テスト専用のpackage.json・lockfileはtests/browser内に限定。初期lockは参照リポジトリでnpmが生成したPlaywright Core 1.56.1（依存なし）のエントリをそのまま転用し、npm ciで照合。更新時はnpmでlockを再生成し、ハッシュを推測しない。アプリのビルドは不要。

## GitHubプラグインでの作業
1. 最新main・AGENTS.md・対象Issueを読む。ブランチを作る。
2. HEADとGit commit APIからtree SHAを取得。変更ファイルをcreate_tree（base_tree_shaとUTF-8 content）にまとめ、create_commit（親HEAD）→update_ref（expected_sha指定、forceなし）。競合・通信断時は再送前にHEADと内容を確認する。
3. PR作成後、対象head SHAのrun一覧、job一覧、ログ、artifact一覧を取得。runのconclusionとcheckoutログのHEADを照合。
4. artifact ZIPを取得し、実際に展開できることを確認。画面PNGと出力PNG/SVG、browser-result.jsonを確認し、失敗なら修正・再検証。保存期限は14日。PRにrun URL・HEAD・目視結果・未実施を記録する。未取得や未実施を成功扱いしない。
5. 実在組織データ・認証情報をコード・ログ・artifactに含めない。mainへの直接コミット・自動マージは禁止。

## 確認範囲
既存関数テスト4本、オフラインfile://で初回案内・チュートリアル・内蔵見本、タイトル編集、移管リンク作成、Undo/Redo、JSON実ダウンロードと再読込、都市サンプル、プレビュー、PNG/SVG実出力、狭幅・例外・外部通信・CSP。スクリーンショットは目視で日本語グリフ・重なり・文字切れを確認する。図内部のすべての組合せ・実機Office/印刷までは保証しない。既存の重点確認方針を維持する。
