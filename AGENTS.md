# AGENTS.md — 開発を担当するAI・人向けの説明書

このリポジトリで作業を始める前に、必ずこのファイルを読んでください。
Codex、Claude Code など、どのツールから作業する場合も共通のルールです。

## このプロジェクトについて

組織改正・統廃合に伴う「現行 → 改正後」の業務移行を、1枚の遷移図にまとめるブラウザアプリです。
主な利用者は自治体職員で、LGWANなどインターネットに接続できない端末で使われます。

- アプリ本体：`org-transition-maker.html`（HTML・CSS・JavaScriptを1ファイルに格納）
- 利用者向けの紹介：`README.md`（目的・主要機能・画像・配布への導線に絞る）
- 詳細操作・仕様：`docs/USER_GUIDE.md`、利用者向け操作マニュアル：`docs/manual/`
- デザインの基本ルール：`docs/DESIGN_GUIDE.md`
- 確認用のチェックリスト：`docs/TESTING.md`
- リリースの手順：`docs/RELEASE.md`
- イシューの運用ルール：`docs/ISSUE_RULES.md`

## 最重要ルール：閉域環境で動くこと・外部ライブラリに依存しないこと

このアプリは、LGWANなど**インターネットに接続できない閉域環境**で使われます。次のルールは、どの改修でも例外なく守ってください。

- **外部ライブラリに依存しない。** CDNからの読み込み、npmパッケージ、外部のJavaScript・CSSライブラリを使わない。必要な処理は、HTMLファイルの中に自分で書く。
- **外部に通信しない。** 外部のAPI、アクセス解析、Webフォント（Google Fonts等）、外部URLの画像・アイコンを使わない。`fetch` や `XMLHttpRequest` で外部に接続しない。
- **ネットワークを切断した状態で、すべての機能が動く。** 確認は `docs/TESTING.md` のE1を参照する。運用開始前は改修範囲に応じた重点確認を行い、全機能の実機確認は運用開始前の最終確認で行う。
- HTML冒頭のContent Security Policy（`default-src 'none'`、`connect-src 'none'` など）を緩めない。これは、外部通信をブラウザ側でも禁止するための安全装置である。
- 外部ライブラリを使わないと実現が難しい機能（ZIPの作成など）は、自前で実装するか、機能の範囲を見直す。迷った場合は、実装の前にイシューで相談する。

## 必ず守る前提

1. **単一のHTMLファイルを維持する。** ファイルを分割しない。ビルド工程（npm、バンドラ等）を持ち込まない。
2. **閉域環境で動くこと**（上の「最重要ルール」）。フォントは端末にインストール済みのものを使う。
3. **図は純粋なSVGで描画する。** `buildSvg(mode)` の `mode === 'edit'` のときだけ編集用の表示（ボタン・選択枠・警告枠）を出し、**出力（PNG／SVG／画像コピー／印刷）には含めない。**
4. **v2.0.0本体はスキーマ7専用とする。** #94の管理者承認に基づき、旧形式を直接読み込む互換処理・旧構造・skip/legacySkipは廃止する。旧版の実務データは存在しない開発前提とし、正式版v1.0.0/v1.0.1のJSONは#94-Cの独立変換HTMLで救済する。旧自動保存のデータ・設定領域を変更せず、旧OFFを無条件にONへ戻さない。新版の厳格検証・入力上限・失敗時保護は維持する。
5. **実在の組織データをコミットしない。** サンプルは `samples/` の架空データだけを使う。
6. **見た目は `docs/DESIGN_GUIDE.md` に従う。** 色・文字の大きさ・余白を、その場の判断で増やさない。
7. 画面の文言・コメント・ドキュメントは日本語で書く。

## コードの地図（`org-transition-maker.html` の `<script>` 内）

| 区分 | 主な関数・定数 | 内容 |
|---|---|---|
| 図の寸法 | `DIAGRAM_SIZES`、`diagramWidths()`、`diagramMetrics()`、`applyDiagramDimensions()` | 保存設定から描画ごとに寸法を計算し、LYの標準値を変更しない。自動幅は全業務・詳細を対象とする。操作画面の文字サイズとは分離し、印刷用列幅に変更比率を反映する（#15） |
| 定数 | `APP_VERSION`、`SCHEMA_VERSION`、`COL`（色）、`LY`（寸法）、`ADD_H`、`FONT` | 版番号、データ形式の版、デザインの値（ADD_Hは追加ボタンの重ね表示用で計測に含めない） |
| データモデル | `mkNode()`、`mkTask()`、`mkDetail()`、`defaultState()`、`sampleState()`、`buildIndex()`、`walkTasks()`、`walkRows()`、`pathOf()` | 部・課・係（`children`）、業務（`tasks`）、詳細（`details`）。詳細は独立したIDと `kind: 'detail'` を持つ。`walkRows()` は詳細があれば詳細、なければ業務を走査する。`originId` は「現行のどれをコピーしたか」 |
| リンクの判定 | `linkScope()`（部内／他部）、`linkColor()`、`displayLinks()`、`deriveDecor()` | ハイライトは保存せず、リンクから毎回計算する。詳細非表示時は `displayLinks()` が描画用に親へ集約する（保存リンクは変更しない） |
| チェック | `runChecks()`（引き継ぎ漏れ／出所不明）、`changedDepts()`、`visibleDepts()` | |
| 部の背景 | `deptBackgroundRuns()`、`drawDeptBackgrounds()` | 実際の対応行から左右独立の連続区間を描画。空欄を塗らず、中央の矢印領域に延ばさない。行揃え・高さは変更しない（#42） |
| 付箋 | `addNote()`、`updateNote()`、`deleteNote()`、`pruneNotes()`、`layoutNotes()`、`panelNotes()`、`revealNote()` | 対象IDに紐付くメモ、履歴確定前の孤立除去、SVGの外周配置、一覧・出力設定、`noteLeaderAttrs()` による専用色の丸点（#39） |
| 状態・履歴 | `ui`、`setState()`、`commit()`、`undo()`、`redo()`、`persist()`、`normalize()` | `commit()` が履歴・自動保存・再描画をまとめて行う |
| 組織対応・行揃え | `makeBands()`、`bandRows()`、`nearbyOrgUnit()` | 直接の組織対応を優先。対応のない改正後の下位組織に既存親の対応がある場合は、別親からの移管リンクだけで行を移さず、所属内挿入を使う（#41・#48）。部自体の対応がない部では移管による帯対応を部単位で評価し、直接対応・部の連続性を優先する。直接対応のない組織の全業務移管による分割・統合は維持する（#55）。移管リンクの保存・描画は変えない |
| 描画 | `buildSvg()`、`layoutSide()`（内部に `place()`、`drawOrgBox()`、`drawTaskBox()`）、`renderDiagram()` | 矢印の合流・分岐は `buildSvgLayout()` の「遷移矢印」のブロック。折れ線は `allocateElbowLanes()`、`elbowRoutes()`、`elbowVisiblePaths()` で縦・横経路と非接続交点の切れ目を計算。描画と連続した当たり判定経路を区別する。跨ページ参照は `printReferences()` と `makePrintPagesAtGap()` で業務／係箱内の専用行を予約する（#47・#35）。edit／preview／exportを区別 | 
| 図の一時操作 | `buildConnectionIndex()`、`connectionFocus()`、`bindDiagramInteraction()`、`updateDiagramInteraction()`、`nearestArrowLinks()`、`addButtonVisible()` | 表示リンクの索引とイベント委譲による強調・追加ボタン。最近接の表示線で強調しクリックの当たり判定と分離。再描画時に初期化し保存や出力に含めない |
| 操作ガイド | `panelHome()`、`guideSec()`、`guideTopic()`、`guideMore()`、`normalizeGuideOpen()` | 8分類・手順・キー・注意。ガイドの開閉はブラウザ設定のみ、図・保存・履歴とは独立（#38） |
| パネル | `renderPanel()`、`panelHome()`、`panelNode()`、`panelTask()`、`panelLink()`、`panelMulti()`、`taskEditor()` | 右側の編集パネル |
| 編集操作 | `reorderItems()`、`moveIn()`、`addChild()`、`addSibling()`、`deleteNode()`、`removeTasks()`、`copyToRevised()` | |
| 部の折りたたみ | `ui.foldedDepts`、`foldDeptBands()`、`deptFoldCounts()`、`toggleDeptFold()` | 編集専用の一時状態。既存の対応行を保持し、部の最初の行を要約に置き換える。プレビュー・出力・保存・履歴に含めない |
| 自動整列 | `countOrderCrossings()`、`planOrderOptimization()`、`applyOrderOptimization()`、`setListOrder()` | 表示リンクの端点逆転数で候補を採点し、改正後の業務・係の同一リスト内順序だけを一括変更。計画時は状態・履歴を変更しない |
| ドラッグ・画面移動 | `dragSource()`、`dropPlan()`、`applyDrop()`、`objectDropAt()`、`panDrag`、`objectDrag`、`resetPan()` | 同じ親の並べ替え、既存移管への委譲、画面座標のヒット判定。ドラッグ・パンは一時状態 |
| 移す・つなぐ | `startLink()`、`startAddFrom()`、`performLink()`、`performMulti()`、`cleanupLeftovers()`、`selectTask()` | 複数選択（Ctrl／Shift）と統合を含む |
| 右クリック | `openCtx()`、`ctxForTask()`、`ctxForNode()`、`ctxForLink()`、`ctxForMulti()` | |
| 取り込み | `parseImport()`、`buildFromRows()`、`autoMatchRevised()`、`importPlan()`、`importTree()`、`normText()`、`AI_PROMPT` | 予測と確定は同じ計画処理。複製データを明示的に渡し、確定前に保存状態・履歴を変更しない。ツリーには入力対象と影響する詳細を表示 |
| 出力 | `toPngBlob()`、`exportPng()`、`copyPng()`、`exportSvg()`、`exportCsv()`、`doPrint()`、`saveJson()` | |

初回案内・新規作成・チュートリアル（#56）は `openProjectDialog()`、`createNewProject()`、`startTutorial()`、`refreshTutorialHighlights()` を参照する。既読はブラウザ設定、進行・強調は画面の一時状態。#62の再実行は `restartTutorial()`、目印・スクロールは `drawTutorialMarkers()`・`revealTutorialTarget()` を参照する。保存データ・履歴・SVG生成に混入させない。ツールバー（#57）の表示設定と編集パネル・付箋一覧の役割は区別する。

## 開発・検証環境（#68）

- 原則ChatGPTが実装・検証・修正・PR作成まで担当する。GitHub操作はプラグイン、実ブラウザ検証はGitHub Actionsを優先する。両方で実施不能な作業のみ理由・範囲・完了条件を添えてCodexへ依頼する。
- 開発専用のテスト依存・CIフォントは許容するが、アプリ本体・配布物へのnpm依存、ビルド、外部通信、CSP緩和は禁止のまま。詳細は [開発環境](docs/chatgpt-development-environment.md) を参照する。
- PR更新時のCIはドラフトでも実行し、古い同一PRのrunはキャンセルする。変更に関連するテストに限定し、最終HEADの結果と成果物を確認してPRに記録する。

- v2.0.0への更新は#94承認済みの互換性廃止方針に従う。外部入力・出力・ブラウザ保存を変更する際は、[セキュリティ開発ガイド](https://github.com/rmatsuoka-jpn/only-CGTP-manual/blob/main/docs/security-guide.md) と [開発環境](docs/chatgpt-development-environment.md) の検証範囲に従い、異常入力・状態保護・表示／出力・保存成否を重点確認する。未確認事項・未修正の問題の詳細は公開PRに載せない。

## 作業の進め方

1. **原則として1つのイシューにつき、1つのブランチ・1つのプルリクエスト**で対応する。
   - 改修箇所が共通し、一体的に実装・テストする方が合理的な場合は、管理者の承認を得て複数の関連イシューを1つのブランチ・PRにまとめてよい。
   - イシュー自体は分けたままとし、完了条件を個別に確認する。無関係な改修を同じPRに混ぜない。
   - ブランチ名：`feat/番号-短い説明`（不具合は `fix/`、文書は `docs/`）
   - 複数イシューの場合は番号をハイフンで並べる（例：`feat/6-8-interaction`）。
   - 例：`feat/20-row-alignment`
2. 作業の前に、対象イシューすべての「完了の条件」と「実装のヒント」を読む。
3. 実装したら、`docs/TESTING.md` のうち改修対象と直接影響する項目を重点確認する（`samples/sample-city-reorg.json` を使う）。運用開始前の各改修では全項目の確認を必須としない。
   - 運用開始前は省コストの重点確認を基本とする。既存のNode.js自動テスト4本は低コストなら一括実行する。新規テストは重要な処理・不具合リスクに限定し、既存テストとの重複やテスト件数の増加を目的としない。意図的なデザイン変更では旧寸法の固定値を守るためのテストを更新し、本来の不変条件（重なり・欠落・状態等）を確認する。実ブラウザは変更箇所と直接影響する代表条件を確認し、全組合せや全機能の繰り返し実機確認は不要。データ破損、リンク消失、出力欠落、外部依存・通信、CSPは重点確認する。総合実機確認、実際のOffice貼付・印刷等は運用開始前にまとめることを基本とする。ただし当該改修の完了条件に直接必要な確認は行う。実行済みと未実施の確認を区別してPRに記載する。
4. 操作が変わる場合は、アプリ内の操作ガイド（`panelHome()` の `guideSec`）と `docs/USER_GUIDE.md` を更新し、操作マニュアルへの影響を確認する。READMEは主要機能・利用開始方法・掲載画像など紹介内容に影響する場合だけ更新する。細かな操作仕様・例外をREADMEへ追記しない。
5. プルリクエストの本文に、イシューごとの変更内容・確認した項目・未確認事項・`Closes #番号` を書く。複数の場合は完了条件を満たした各イシューの `Closes #番号` を個別に記載する。管理者承認済みの分割PRは途中段階で `Refs #番号` とし、最終段階の完了条件確認後だけ `Closes #番号` を記載する。
6. **`main` に直接コミットしない。マージはリポジトリの管理者（R.Matsu）が判断する。**

## v1.0.xまでの開発経緯（履歴）

図の組み立てと保存データの形式に関わる基本改修は、次の順に1件ずつ完了した。

1. #20 左右の対応する組織を同じ行に揃える（部・課・係で単位を切り替え、印刷のページ分け）
2. #22 業務に「詳細」を持たせ、詳細ごとに移す（詳細を隠すと親の業務にまとめ、「一部」を表示）
3. #21 付箋（メモ）を貼る（出力に含めるかは全部／なしの2択）
4. #23 矢印の形に「折れ線」を追加する（曲線／折れ線／直線）
5. その後、#19（ロードマップ）の第1段階から順に進める。

2026-12-03 管理者承認により、第1段階は次の2グループを順に実装する。各グループを1PRとし、前のPRのマージ後に次へ進む。

- 第1回：#6・#8（編集・閲覧操作の改善）
- 第2回：#13・#17・#18（図の表現・資料品質の改善）

2026-12-03 管理者承認により、第2段階は次の3グループを順に実装する。各グループ1PR、前のPRの管理者マージ後に次に着手する。

- 第1回：#12・#32（デザインガイドへの全面移行と操作画面改善）
- 第2回：#9・#5・#7（ズーム・画面移動、直接編集、検索の順に同じPR内で実装）
- 第3回：#14（16:9の全画像出力、部別PNGのZIP一括出力）

各イシューの承認済み仕様を読むこと。第2段階当時はスキーマ5維持方針で、v1.0.xはスキーマ6だった。利用者の好み（操作画面の文字サイズ、編集パネル幅・開閉）はブラウザ内、検索・選択・ズーム・スクロール・16:9等は一時状態とし、保存JSON・履歴と分離する。検索の一時表示・強調や編集用UIは出力に混入させない。第3段階以降のグループ化は管理者が判断する。

当時の保存形式・互換性方針は履歴であり、v2.0.0の開発には#94の最新承認事項を適用する。

## v2.0.0の開発順序（2026-12-05 管理者承認）

正式公開版はv1.0.1（スキーマ6）。次期正式版v2.0.0（スキーマ7）の仕様・完了条件は、[Issue #94](https://github.com/rmatsuoka-jpn/org-transition-maker/issues/94)、#95、#88、#105の最新本文を正とする。旧版の検証・配布記録は各Issue、タグ、TESTING.md、RELEASE.mdに保持する。

1. #94-A：新データモデル・保存検証・基本編集・描画・既存移管・標準CSV・見本（PR #106）。
2. #94-B：組織移管拡張・品質チェック・集計。
3. #94-C：独立JSON変換HTML。#94の完了条件確認後にCloses #94。
4. #95：全6レイヤーの表示切替。
5. #88-A：CSV出力・次回現行の直接生成。
6. #88-B：CSV・Excel一括編集。#88の完了条件確認後にCloses #88。
7. #105：ポップアップ型チュートリアル。

各機能PRは先行PRの管理者マージ後に着手する。総合確認、Word/PDFマニュアル、README・配布物更新と管理者の正式公開承認は全機能PRの後。Pagesはmain追従の体験版として#94-Aのマージからv2.0.0開発版を明示するが、正式配布版は公開承認までv1.0.1のまま。

固定6レイヤー（組織L1〜L4、業務L5、詳細L6）、入れ子型正本・組織children共通・任意省略・直轄業務・空組織。ID接頭辞で種別判定しない。標準CSVは固定7列・見出し必須・前行補完なし。遷移サマリーは14列。組織自体・業務包括・個別の移管を区別する。#94-B等の後続操作は先行実装しない。

#94-Aでは[実装・重点確認計画](docs/plans/issue-94-a-schema7-foundation.md)を参照。段階的なドラフトコミットは可とするが、旧モデルを模擬する互換層や動作不能な途中状態をmainへ入れない。単一HTML、CSP、外部通信・依存なしを維持する。最終HEADのCI・成果物、2観点のセルフレビュー、管理者承認を確認してマージする。
