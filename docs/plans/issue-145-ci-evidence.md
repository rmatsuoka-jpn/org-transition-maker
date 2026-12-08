# #145 CI検証サマリー・開発版HTML取得の省力化 — 独立設計レビュー指摘対応版

## 位置づけ
- 基準main: e69e9486d5b0942cd05dfa985ebd837ab6c1e7fe。PR-A #147 マージ後のAGENTS.md適用。#145、#148および[#145着手承認](https://github.com/rmatsuoka-jpn/org-transition-maker/issues/145#issuecomment-7505854584)に基づく。
- レベル3（CIの合否・証跡・開発成果物の経路に影響）。[独立設計レビューB判定](https://github.com/rmatsuoka-jpn/org-transition-maker/pull/149#issuecomment-7506167611)と[管理者の全4件限定設計修正承認](https://github.com/rmatsuoka-jpn/org-transition-maker/pull/149#issuecomment-7506192143)に基づく。指摘解消確認前に実装しない。独立最終監査、管理者マージ承認、正式公開承認は別。
- 本体・変換HTML・サンプル・保存形式・CSP・依存・正式配布スクリプト・Pages・Release・タグ・公開資産は変更しない。#140/#141/#143の配布改定、キャッシュ・並列化、#142の転送実証は対象外。

## 現行構成と課題
verify.ymlはmain push / main向けPR（ドラフト含む）の対象パス変更 / workflow_dispatchで実行し、PR旧runをキャンセル。contents: read、checkout認証情報非保持、既存のSHA固定Action、ubuntu-latest・15分を維持。PRの検証対象はmerge SHAでなくpull_request.head.sha、その他はgithub.sha。checkout後に実HEADを照合する。
現行順序はHEAD/環境→Node関数テスト（pipefail、unit-test.txt）→旧正式タグ取得→PowerShell配布資産非破壊→ブラウザ依存導入→npm audit→CI用日本語フォント→file://実ブラウザ→always()でverification-HEAD（artifacts/、14日）。
browser/smoke.cjs は checks（成功したグループ名）、errors/network/csp/dialogs の配列、失敗時failureをbrowser-result.jsonに保存する。ただし早期起動失敗・キャンセル・finally失敗ではJSONが無い場合がある。checksは全assertion数ではなく、失敗で後続未実行の総件数も不明。PowerShellログもPASSグループでありassertion数ではない。現状は集計とHTML取得が手作業。

## 設計案
### 1. verify内の証跡生成
- 既存ステップに固定idを付け、steps.<id>.outcomeを環境変数等で受け取る（conclusionによる失敗隠蔽、continue-on-error、テスト条件変更を禁止）。checkout実SHAと環境（runner OS/arch、Node/npm、PowerShell・実ブラウザのバージョンを取得可能な範囲）を実測記録。期待SHA、実SHA、event、PR番号（無い場合null）、run ID、run attempt、run URL、生成スキーマ版をJSONへ。実SHAが不明ならnull、期待SHAの転記で代用しない。メタデータに不正・欠落があれば成功にしない。
- Node標準機能のみの集計スクリプトを tests/ 配下（例 tests/ci/verification-report.cjs）とし、単体テストは既存globに含まれる tests/ci-report.test.cjs 等。既存pathsでworkflow/script/test変更を捕捉。実装段階で具体ファイル名を確定。新規Action・npm依存なし。
- Node既存テストを明示的TAP reporterで実行してpipefail/ログ保存を維持。末尾のトップレベル集計を行境界・順序・TAP planと照合し、実Nodeの reporter 形式をfixtureとして確定する。tests/pass/fail/cancelled/skipped/todo（suitesは別計数）をそれぞれ一意の非負安全整数として読み、tests > 0、tests = pass + fail + cancelled + skipped + todo を実出力で検証する。ログ途中やインデントされた診断・コメントにある類似文字列を集計として採用しない。末尾集計の欠落・重複・矛盾・未完結、未知形式は不明/不備。失敗時の部分結果は部分結果と明示。skip/todo/cancelledをpassに合算しない。全既存6ファイルと追加テストを同一globで実行し、件数を固定して試験を削らない。
- PowerShellは既存の終了結果と実ログのPASSグループを利用。成功候補では現行の3 assets、4 assets、legacy note formatsで始まる3つの実PASS行（現行release-assets.test.ps1の出力と照合、最終PASS必須）が重複なく完結していることを確認し、非ゼロ終了・空/途中ログは合格にしない。npm auditは既存終了結果（高以上・監査失敗を維持）。ブラウザは実JSONのhead・checks・errors/network/csp/dialogs/failureとステップ結果を利用し、browser値と非空の成功グループ列、最終グループ「外部通信・CSP違反・例外なし」、finally後に保存したJSONでerrors/network/csp/dialogsがすべて空かつfailureなしを確認する。headは期待SHA由来のため独立したcheckout実測SHAで裏付ける。CSP取得失敗等の追加記録も不合格。型・範囲・必須項目とHEADを検証、破損/不一致/空/途中の報告を明示。監査件数・PowerShell内部assertion数・ブラウザ未実行グループ数は推定せず、PASS/checksは成功グループ数のみ。記録がなければnull/不明であって0ではない。元ログ・PNG/SVG等は保持。必要なら既存ログ出力形式のみ変更し、assertion・非破壊試験を削らない。
- 検証結果と証跡生成結果は別フィールド。各段階の実outcome（success/failure/skipped/cancelled/unknown）と証跡状態（valid/missing/invalid/not-applicable）を分け、成功は全必須段階successかつ必要証跡妥当・HEAD一致・失敗記録なしの場合に限定。skip/todo等のある関数試験は件数と理由を示し、必要試験の未実施を成功扱いしない。今回の合格候補は未承認skip/todo/cancelledなし。失敗/未実行/不明を全体合格へ繰り上げない。Windows実Office・実LGWAN・物理印刷等はCI対象外/未確認と表示。
- always()の報告生成ステップで可能な限りJSON（artifacts/verification-summary.json）とJob Summary用の構造化情報を出力。検証失敗時にも報告生成自体は成功し得るが、元ステップの失敗を打ち消さない。必要証跡の欠落/矛盾、報告生成不能は失敗として非ゼロ終了（既存試験結果と別）。キャンセル・runner喪失・checkout失敗等でスクリプトやSummaryが実行できない場合もあるため、runのconclusionを最終正本とし、欠落は合格にしない。実行可能時の最終Summaryに状態を表示し、取得不能時はrunと元ログで判断。
- 公開Summary/JSONに生のエラー文・外部URL・環境変数全量・認証情報を転記しない。固定ラベル・数値・検証済み識別子に限定。生ログは既存詳細証跡扱い、実務データなし。GitHubコンテキストをrunスクリプトへ直接式展開せずenv経由、固定パス、適切な引用、入力値検証を行う。

### 2. 成果物の分離
- 詳細artifactは既存prefixを保った verification-完全HEAD-runID-attempt とする（artifacts/、14日、always()、if-no-files-found: warnを維持）。再実行時も別名・別IDで、overwrite/deleteしない。既存のログ・画面・出力・JSON等を削らず、機械可読サマリーを追加。成功時に詳細artifactのIDが空・アップロード失敗なら合格案内しない。従来名の過去証跡はそのまま保持し、新しい導線はPRと開発環境文書でID/URLから辿れるようにする。
- 成功候補の詳細必須最低集合は unit-test.txt、release-assets.txt、browser-result.json、verification-summary.json、01-welcome.png、03-sample-edit.png、04-city-edit.png、05-city-preview.png、sample-saved.json、sample.png、sample.svg、134-result.json、134-print.pdf（現行試験出力）。各ファイルは通常ファイル・非空・期待パス（リンク/代替ファイル不可）、JSONは解析・所定の構造、ログは上記集計契約、PNGは署名/寸法、SVGはSVG文書、PDFは署名等を検証する。生成スクリプトはsummary書込み後にも集合を検証し、不備は報告/証跡エラーとして非ゼロ終了させる。残る既存成果物は全て保持し、実ZIPで既存出力との集合・実内容を照合する（最低集合は既存出力を削る許可ではない）。失敗時は欠落リストと不明/部分結果を表示し、詳細は可能な限り保存。upload IDだけでは内容の完全性を保証しない。
- 軽量artifactは別ディレクトリに固定許可リストの本体HTML、架空の samples/sample-city-reorg.json（架空・schema7を実装前に再確認）、SHA-256一覧、verification-summary.json、開発版であることと取得手順を示す短文を収録。実装で固定ファイル名を確定し、許可リストの完全一致（不足/余分/リンク不可）、各ファイルの非空・ハッシュ一致をアップロード前と取得した実ZIPで確認する。必要性のないファイル、マニュアル、秘密情報、実務データ、変換HTMLは含めない。HTML内の版番号を変更せず、対象HEADのGit blobとcheckoutの実バイトを照合してコピーし、コピーのSHA-256を再照合。サンプルも同様。JSONや案内文の生成後にSHA-256一覧を作る（一覧自身の自己参照なし）。
- 名称は development-pr-番号-完全HEAD-runID-attempt 等、PR以外はeventを区別。14日保持。既存SHA固定upload-artifactを再利用、if-no-files-found: error、上書き不要。軽量artifact準備/アップロードは必須検証・証跡生成・詳細uploadの成功時のみ。失敗・キャンセル時に合格した開発版と案内しない。後段のSummary生成失敗やキャンセルで既にuploadされたものが残る可能性は明記し、run completed/success・対象HEAD・attempt・artifact IDの照合を必須とする。
- artifact ID/URLはupload後の各step outputsからJob Summaryへ記録（JSON/ZIP内への自己参照なし）。同一run ID/attempt/実HEADの詳細・軽量upload出力を一組とし、旧attemptのartifact一覧や名前から推測・代用しない。最終Summaryはalways()相当の実行可能な場合に、検証・報告・詳細/軽量uploadの状態とrunリンク、取得可能なartifactリンクを区別。リンクが無い場合は欠落/対象外を明示。成功候補で必要なID/URL欠落や矛盾、最終Summary生成失敗はrun失敗にする。案内文・Summaryではrun completed/successと対象HEAD/attempt/IDの照合が必須で、途中Summaryや残存ZIPのみでは合格確定しない旨を明記する。
- PRの節目に最終HEAD/run/attempt/両artifact ID/リンク・必要なSHA-256を記録。管理者はPRから軽量artifactだけ取得→ZIP展開→HTMLを開く。正式配布と区別し、ActionsのZIP・GitHubログイン/権限・期限の制約は残る。詳細・失敗調査・重要な監査には従来の詳細artifactと元ログを使用。期限切れは対象SHAの再実行可否を確認し、新runを別証跡として扱う。重要成果物は14日以内に保全。

## 検証計画（実装後）
| 観点 | 確認 |
|---|---|
| 集計単体 | 実形式の成功、失敗、skip/todo/cancelled、途中失敗→後続skip、HEAD不一致、各JSON/TAP/ログ欠落・破損・矛盾・重複・類似集計行、空配列と欠測の違い、報告生成/書込み失敗、ブラウザfailure/通信/CSP/例外/dialogsとfinally追加異常、成功outcomeなのに空/途中ログや代表必須ファイル欠落/破損、軽量の余分ファイル・ハッシュ不一致、表示の安全性をfixtureで自動確認。合格誤認しないことを重点確認 |
| CI配線 | workflow差分・paths・イベント・権限・固定Action・タイムアウト・concurrency・checkout/pipefail・既存全テスト・always/条件式を照合。検証失敗時に報告成功でrun成功にならないこと、詳細は可能な限り生成、軽量は生成しないことを確認。報告生成失敗、詳細upload失敗/ID欠落、軽量upload失敗、最終Summary失敗後の残存artifactについて状態と失敗伝播を確認 |
| 実失敗系 | ドラフト作業ブランチ上の一時的な合成失敗/結果欠落の注入でrun失敗・後続skip・Summary/詳細artifact・軽量なしを確認。成功outcome＋代表証跡欠落、報告生成失敗、詳細/軽量upload失敗または最終Summary失敗後の残存artifactも実CIで代表例を確認し、その他は条件テストと未実施理由を記録。恒久的な故障フラグや本体変更を残さない。キャンセルは可能なら旧runキャンセル実例、実行不能なら合成テストと制約を記録。最終HEADから注入を除去し全CIを再実行 |
| 再実行 | 同一runの失敗後・成功後の再実行でattemptが増加し、詳細/軽量が衝突せず同一attemptのIDと結びつくことを実確認（失敗attemptに軽量がない場合も区別）。既存IDが期限内に存続し上書き/削除されないこと、旧attemptや別HEADを案内しないことを確認。実行手段が制約される場合は管理者に必要操作を提案し、未確認を記録 |
| 最終成功 | 最終HEADの全既存テスト＋追加テスト、run/job/stepログを元データと照合。両artifact実ZIP取得・展開・ファイル集合/実バイト/HEAD Git blob/SHA-256照合。詳細内ブラウザJSONと代表PNG/SVGの独立目視に必要な証跡を維持 |
| 負担 | 従来詳細artifactと新軽量artifactの実サイズ、実CI時間（待ち時間区別）、取得/展開手順・操作数を記録。既存15分上限内に収まるか評価し、必要試験の削減や上限変更で帳尻を合わせない。実測と見込み、同一条件でない比較を区別。PRから実リンクを辿れることを実証し、管理者のブラウザでの取得・開封確認が必要なら提案（未実施は明記）。開発環境文書の現行6ファイル表記と成果物導線は追加テスト・命名に合わせて更新（歴史記録は保持） |
| 保護 | main比差分、アプリ/変換HTML/サンプル・配布スクリプト・Pages・Release/タグ/資産非変更を確認。新しい依存・権限・費用サービスなし |
- 本体やOS固有動作を変更しないため、Windows/Office/LGWAN実機の再試験は本PRの直接対象外とする案。管理者の軽量artifact取得・開封の代表確認は実運用導線の確認として提案し、実施可否は管理者判断。正式配布時の必要実機・CI/Pages・公開前後照合条件を免除しない。
- 重点セルフ確認は合否の誤認/失敗経路と、実バイト/権限/既存テスト/取得負担の観点で実施。独立最終監査は別セッション、最終HEAD・実run・artifactを根拠とする。#145完了条件を満たすまでRefsとし、#148は常にRefs。
- ノウハウは#148に課題、採用方法、適用条件、実測、失敗・制約、証跡、残事項を節目で記録。実装前は見込みのみ。only-CGPT-manualへの転記は別承認。

## 現時点の判定
全4件の限定設計修正案。P2-01（詳細命名/再実行）、P2-02（必須集合/証跡妥当性）、P3-01（集計契約）、P3-02（失敗系/運用）の解消確認後に実装へ。実装・CI試験・成果物取得・工数実測・独立最終監査は未実施。既存CI・配布契約を維持する。
