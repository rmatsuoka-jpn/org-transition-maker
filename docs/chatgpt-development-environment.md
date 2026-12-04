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

## 開発・配布経路の保護（#96）

参考：[セキュリティ開発ガイド](https://github.com/rmatsuoka-jpn/only-CGTP-manual/blob/main/docs/security-guide.md)。この公開リポジトリはmainへの変更をPR経由とし、管理者が最終HEADの検証結果を確認してマージする。Rulesetsはmainのみを対象とし、削除・非fast-forward更新を禁止、PR必須（必要承認数0、バイパスなし）を基本案とする。文書だけのPRではverifyが省略されるため必須ステータスチェックにはしない。設定の実施と確認は管理者が行い、適用結果をPRに記録する。

- workflowの直接の `uses:` は公式Actionリポジトリで確認した完全なコミットSHAに固定する。更新時も公式タグ・コミットを照合し、既存CIまたはPagesの動作を確認する。Action内部の依存まで完全に固定されることを意味しない。
- 検証CIはcontents: read、checkoutの認証情報を残さない。Pages公開はmainのみで、既存の公開権限を維持する。CI専用のnpm依存は既存verify内の `npm audit --prefix tests/browser --audit-level=high` で検査し、high以上や検査失敗を見逃さない。専用の新規workflowは設けない。アプリ本体に依存や通信を追加しない。
- 管理者はSettingsのAdvanced Security（表示名は環境による）でSecret Scanning、Push Protection、Dependency graph・Dependabot alerts、Private vulnerability reportingの利用可否と状態を確認する。アカウントの二要素認証は本人が確認する。利用不可・未実施は記録し、秘密情報や未修正の問題の詳細を公開Issueに書かない。非公開報告経路は有効化・確認できたものだけを案内する。
- Releaseの変更不可設定と配布候補・再取得物のSHA-256照合は [配布手順](RELEASE.md) に従う。設定変更は管理者承認、有料サービスや権限拡大は無断で導入しない。

## アプリのセキュリティ検証範囲（#97）

[セキュリティ開発ガイド](https://github.com/rmatsuoka-jpn/only-CGTP-manual/blob/main/docs/security-guide.md)を参考に、単一HTML・閉域・認証なしの構成では、外部入力の妥当性、表示・出力時の安全性、作業データ・履歴の保護、自動保存・消去の成否、外部通信・CSPを重点とする。通常の実装・レビュー・既存CIに組み込み、変更のリスクに応じて検証範囲を見直す。専用CIや一律の全面監査は設けない。正式配布済みv1.0.0（スキーマ6）の正規保存データとの互換性を確認し、実務データを試験に使用しない。

入力上限はJSON 32 MiB、テキスト約800万UTF-16文字・約2万行、組織・業務・詳細・リンク・付箋合計10万件、個別文字列16,384 UTF-16文字とする。既存の数百行規模の確認データより十分余裕を持たせた異常入力対策であり、上限付近の描画性能を保証するものではない。正常データの実測に応じて見直す。CSVの表計算向けセル処理は共通化し、#88の可逆な再取り込み形式とは別途設計する。引用符内の改行は従来どおり複数行の入力として扱い、正常な行のみの取り込みには明示確認を設ける。v1.0.0で保持される削除済み組織のコピー元IDは互換性のため許容するが、リンク・付箋の参照は検証する。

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

## 初回の実測記録（2026-12-04 JST）
PR [#69](https://github.com/rmatsuoka-jpn/org-transition-maker/pull/69) の初回HEAD `623380c20f7a4c66432a7f603ff8a6b7a63edf82` を [run 47221354879](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47221354879) で検証した。すべてのジョブ・ステップが成功。GitHubプラグインのtree/commit/ref更新、ドラフトPR作成、run・job・ログ・artifactの取得、ChatGPT環境でのZIP展開と画像確認を実施。Codexへの引継ぎは不要だった。

| 項目 | 実測 |
|---|---|
| checkout | actions/checkout@v6、SHA-1、期待HEAD一致 |
| Node.js / npm | Node.js v24.22.3、npm ci成功（1パッケージ、約1秒） |
| 関数テスト | 4本すべて成功、約2秒 |
| 日本語フォント | Noto Sans CJK JP、インストール・照合成功（約20秒） |
| ブラウザ | Chrome 158.0.8127.88、file://、offline:true |
| ブラウザ検証 | 7項目成功、約20秒、例外・外部通信・CSP違反各0件 |
| 成果物 | [artifact 15782990541](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47221354879/artifacts/15782990541)、1,748,843 bytes、ZIP整合性正常、11ファイル |
| 目視・内容 | 画面6枚（1440×900と1024×768）と出力PNG（4065×2055）を確認、日本語グリフ・主要表示に明白な欠落なし。SVGはXMLとして解析可能、text要素105、代表業務名を確認。都市サンプルの画面外の範囲・狭幅時の図内部の横スクロールは許容、全図の重なりを網羅検証したわけではない |
| 実行時間 | checkoutから成果物アップロードまで約53秒（待ち行列時間を除く参考値） |

実行時にupload-artifactのNode.js 20非推奨警告とpunycode警告が出た。成功を妨げていないが、将来のActions更新時に対応する。フォント取得が比較的大きいが、現時点ではキャッシュ・並列化を追加する必要はない。PRの最終HEADの検証はPR本文・コメントとrunを参照（この記録は初回実測であり、自己参照のため最終HEADを文書内に固定しない）。

## 新しい開発セッションへの引継ぎ文
> 最新mainのAGENTS.mdとdocs/chatgpt-development-environment.mdを最初に読み、対象Issueに対応してください。GitHubプラグインで機能単位のコミットとドラフトPRを作成し、検証CIの最終HEAD・ログ・成果物を確認してください。アプリ本体は単一HTML・ビルド不要・外部依存なし・閉域対応を維持します。CIでの検証が不能な部分のみ、理由・範囲・完了条件を明示してCodexへ切り分け、実機固有の項目は未実施として記録してください。マージは管理者判断です。
