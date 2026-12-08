# リリース（配布）の手順

正式版は GitHub Releases で単一HTMLと同じ版の操作マニュアル（PDF）を配布します。v2.0.0は本体HTML・同版PDF・通常ZIPの3添付とします。独立JSON変換HTMLは正式Release・通常ZIPに含めません。GitHub Pagesはmain追従の体験版であり、正式配布物とは区別します。

## 版番号の付け方

`メジャー.マイナー.パッチ`（例：`1.0.0`）の形にします。

| 変更の種類 | 上げる番号 | 例 |
|---|---|---|
| 不具合の修正だけ | パッチ | 1.0.0 → 1.0.1 |
| 機能の追加・改善 | マイナー | 1.0.0 → 1.1.0 |
| 保存データの互換性がなくなる、画面が大きく変わる | メジャー | 0.9.0 → 1.0.0 |

- 1.0.0未満は運用開始前の検証版とします。正式版1.0.0は #64 の総合確認、#78 のマニュアル承認、管理者の正式公開承認を経て公開します。
- v1.0.1は管理者承認済みの#96・#97・#90をまとめて公開する例外的なパッチ版です。以後は上記の版番号基準を適用します。
- `SCHEMA_VERSION` はアプリ版とは別に管理します。v1.0.0/v1.0.1はスキーマ6。v2.0.0は#94の管理者承認済みのスキーマ7専用とし、後方互換性廃止に伴うメジャー更新です。
- v2.0.0は[当時のAGENTS.md（固定SHA）](https://github.com/rmatsuoka-jpn/org-transition-maker/blob/53c569fba6deeb25a71e41324c74c817c8016111/AGENTS.md)記載の全10段階の機能PR（#94-Aから#118、追加修正#112を含む）、#122の総合検証・完了承認、利用者文書・リリース関連文書の確定、配布準備、独立最終監査の後、管理者の正式公開承認を経て正式公開済みです（#132、実施履歴）。Pagesはmain追従の体験版を継続し、正式配布版はReleasesで確認します。v1.0.1以前の公開済みタグ・添付を変更しません。
- #94-Cの独立したschema6→7変換HTMLはv1.0.xからv2.0.0への移行時に限り、必要な利用者に管理者が個別に配布します（2026-12-07管理者方針変更、#94・#130）。従来の第4添付方針に優先し、正式Release・通常ZIPへの添付と継続的な同梱は行いません。変換HTMLと既存検証はリポジトリに保持します。

## 手順

1. 対象版のロードマップ・総合確認・操作マニュアル・文書整合の状況を確認します（v1.0.xまでの記録は#19、#64、#78、#85、v2.0.0の機能順序は[当時のAGENTS.md（固定SHA）](https://github.com/rmatsuoka-jpn/org-transition-maker/blob/53c569fba6deeb25a71e41324c74c817c8016111/AGENTS.md)、総合検証は#122、正式配布は#132（実施履歴））。実IME・実マウス・Office・実切断・実LGWAN・印刷等は実施結果と未確認事項を区別し、管理者が配布可否を判断します。v2.0.0の#122では物理印刷を対象外とし、Windows標準印刷プレビュー・代表PDF保存で確認しました（2026-12-07管理者承認）。縮小されたWindows/Office代表試験・LGWAN代表6項目・管理者の実ネットワーク切断確認を採用し、省略項目・未取得の実機証跡は[#122独立総合監査](https://github.com/rmatsuoka-jpn/org-transition-maker/issues/122#issuecomment-7483980542)の範囲を超えて合格扱いしません。
2. #122の総合検証完了承認と別途の正式配布準備承認後、リリース準備PRで `org-transition-maker.html` の冒頭コメント（`Version x.y.z`）と `const APP_VERSION`、`CHANGELOG.md`、README、USER_GUIDE、同じ版のマニュアルを照合・更新します。編集用Word原本と画面素材・架空データはリポジトリで管理します。
3. 最終候補HEADのCI、代表動作、HTMLの版・スキーマ・CSP、PDFの対象版と実画面を確認します。対象版の総合検証（v1.0.0は#64、v2.0.0は#122）の結果を活用し、版表示・文書のみの変更では無関係な実機試験を全面再実行しません。
4. 独立最終確認と管理者承認の後、PRをmainにマージします。最終mainのコミット、CI、配布ファイルの一致を確認します。
5. GitHub Releasesでドラフトを作成します。
   - タグ：`vx.y.z`（例：`v1.0.0`）。検証済みのmainのコミットを対象とする。
   - タイトル：`vx.y.z`
   - 本文：CHANGELOGの該当版と利用上の注意
   - 添付：`org-transition-maker.html`、同じ版の操作マニュアルPDF。通常ZIPにはこの2ファイルを格納し、個別添付と一致させる。通常ZIPを含む3添付とし、独立JSON変換HTMLは別途管理者が個別配布する。
6. VerifyDraftで再取得照合し、最終main・CI/Pages・ドラフトRelease本文・3添付・ZIP内2点・実ハッシュを対象に独立最終監査を実施・記録します。管理者の正式公開承認後にReleaseを公開します。VerifyPublishedで公開タグと実配布物を再照合します。配布ファイルのダウンロード・開封、版番号、Pages反映を確認し、関連Issueに記録します。

## 小規模な更新時の省コスト方針

- 既存のマニュアル原本・画面素材とCI結果を再利用し、操作変更・版番号・利用上の注意だけを更新します。未変更の画面は撮り直さず撮影版を明記します。PDF生成・ZIP・ハッシュ・Release登録はCLIやヘッドレス処理を優先し、GUI自動操作は必要な場合に限ります。
- GitHub接続で可能な処理はChatGPTと既存CIで行います。実機Office、バイナリ生成・Release登録等の接続でできない処理は、短い人の確認や決まったローカルコマンドに切り分けます。実施不能な確認は未確認と記録し、公開可否は管理者が判断します。
- 配布ファイルの照合、承認、公開後の再取得確認は省略しません。

### v2.0.1限定のマニュアル流用（#137）

2026-12-08の管理者承認により、操作手順・保存形式を変更しないv2.0.1では既存の承認済み `docs/manual/manual-v200.pdf` をバイト単位でそのまま使用する。Word/PDFの改版・新規生成は不要。README、USER_GUIDE、CHANGELOGに共用を明示し、配布物は本体HTML、`manual-v200.pdf`、`org-transition-maker-v2.0.1.zip` の3添付（ZIP内2点）とする。全照合モードで `-ManualPath docs/manual/manual-v200.pdf` を指定し、承認済みPDFのSHA-256・Git blob、ZIP内と個別添付の一致を確認する。表紙はv2.0.0のままであり、v2.0.1専用マニュアルとは表記しない。この例外はv2.0.1に限定し、以後の更新は別途判断する。独立監査・CI・配布照合・正式公開承認は省略しない。

## 共通リリーススクリプト（#103）

PowerShell 7、git、認証済みGitHub CLI（gh api --slurp対応）を使います。PrepareManualによるWord COM方式のマニュアル作成にはWindowsとMicrosoft Wordが必要です。手動で準備した承認済みPDFも使用できます。入口を `scripts/release.ps1` に統一し、承認を挟む段階ごとに実行します。

### 1. マニュアル準備（PRマージ前）

小規模な変更は承認済み前版Word原本と変更点のMarkdownを再利用し、Word COMを非表示で実行します。例（版番号は次回に読み替え、変更点原稿を先に用意）：

```powershell
pwsh -NoProfile -File scripts/release.ps1 -Mode PrepareManual -FromVersion 1.0.1 -Version 1.0.2 -ChangeNotes docs/manual/v102-changes.md
```

既存原本を保持して新しいDOCX・PDFを生成します。版表記は表紙・ヘッダー・フッターのみ更新し、過去の変更記録を一律置換しません。変更点を追記し、保存済みDOCXを別のWordセッションでPDF変換します。確認済み原稿の変更とPDF生成の自動化であり、スクリーンショットやマニュアル本文の正しさを自動判断するものではありません。表紙・変更頁・歴史的な版表記・原本・PDFを確認し、READMEリンク・CHANGELOG・HTML版を整合させ、PRで承認してからマージします。4階層対応等の大きな変更は必要な本文・画像を修正し、手動で同版PDFを準備しても構いません。既存候補は上書きしません。旧版専用スクリプトは記録として維持します。

### 2. 配布準備・照合（PRマージ・CI成功後）

検証済みmainの完全SHA・保存スキーマ・成功したmainの検証CI/Pages run ID・承認済み同版PDFのSHA-256を指定します。PDF標準パスは `docs/manual/manual-v101.pdf` のように版番号のドットを除いたものです。必要に応じて `-ManualPath` で指定します。

例（v1.0.1の既存ドラフトを読み取り専用で確認）：

```powershell
pwsh -NoProfile -File scripts/release.ps1 -Mode VerifyDraft -Version 1.0.1 -Commit e76b458b7f0dfb85d29935c0b6d38ccb85e707ee -SchemaVersion 6 -VerifyRunId 47458641715 -PagesRunId 47458641710 -ExpectedPdfSha256 d336f9378c136ada0b2d1ae1b9b0cf4efd4e7f4ff0e607918ef80bc47ac7dd65 -ExpectedZipSha256 c686e9b27f3c4b5dc0f81495b04d84b1ceb22899f8fe448797ee59673dc25a2f
```

- `Prepare`：コミット・CI・版・PDF・Git blobを確認し、ZIPとハッシュ付き本文を生成、新規ドラフトだけを作成して再取得照合します。既存Release・タグがあれば中止。新規作成時のZIP期待ハッシュは通常不要です。
- `VerifyDraft`：既存ドラフトを再取得して照合するだけ。Release変更不可設定を確認し、管理者の正式公開承認後に `gh release edit v1.0.1 --repo rmatsuoka-jpn/org-transition-maker --draft=false`（対象版に読み替え）を別途実行します。
- `VerifyPublished`：公開済みReleaseの実タグ・変更不可状態・承認済みドラフトZIPハッシュ（必須）・添付・再取得内容を照合します。変更不可が利用できない場合の例外は管理者承認を得てから `-AllowMutablePublishedRelease` を指定します。
- 作業ツリーを変更せず、一時ディレクトリに候補・照合用ファイルを残します。失敗時は記録を確認し、既存ドラフトがある場合はVerifyDraftで確認します。自動公開・上書き・削除はしません。GitHub認証情報はghで管理します。
- 初回の共通化はWindowsでの代表確認まで未検証として扱います。旧版の正式配布物は変更せず、次回の実配布で作成モードを確認します。無関係な全機能再検証は不要ですが、正式配布には対象mainの成功したpush CIとPagesが必須です。

## 配布物の整合性確認（#96）

正式公開の前に、検証済みのmainコミットとタグの対象が一致すること、添付するHTML・PDF（ZIPがある場合はその内容）が検証済みファイルと一致することを確認します。

- 配布候補の各ファイルについてSHA-256を計算し、ファイル名と値を記録します。Windows PowerShellでは `Get-FileHash -Algorithm SHA256 -LiteralPath 'ファイル名'`、Linuxでは `sha256sum ファイル名` を使用できます。
- GitHubが各Release assetに記録するSHA-256（digest）と配布候補の値を照合し、Release本文にも各配布ファイルのSHA-256を記載します。公開後にReleaseからファイルを再取得し、記録した値と照合します。ZIPを配布する場合は展開し、個別添付と内容が一致することも確認します。
- Releaseの変更不可設定（SettingsのReleases）を次回公開前に確認します。既存の公開済みReleaseに遡及適用されるとはみなさず、利用できない場合は管理者承認なしに公開済みのタグや添付を差し替えない運用とします。修正は原則として新しい版で公開します。
- 版、タグの対象コミット、公開後の照合結果、未確認事項を関連PRまたはIssueに記録します。ハッシュ照合はファイルの同一性の確認であり、公開元の真正性やアプリの安全性を単独で保証するものではありません。

## 利用者への案内

正式ReleaseからHTMLと同版PDFを取得し、HTMLをMicrosoft EdgeまたはGoogle Chromeで開きます。所属団体の情報管理ルールに従い、実務データは許可された環境で扱ってください。体験版では架空データのみ利用します。

再編集にはJSONが必要です。更新前にJSONを別途保管してください。v2.0.0本体は旧JSONを直接読み込めません。v1.0.0/v1.0.1のJSONが必要な場合は旧版で保存し、管理者から個別に入手した#94-Cの独立変換HTMLで新しいファイルに変換してから新版で再開します。旧原本・旧自動保存は上書きせず、変換不能時は中止します。新版のJSON往復・同梱見本・旧形式拒否を確認します。


### v2.0.0の移行用JSON変換HTML（管理者による個別配布）
Prepare・VerifyDraft・VerifyPublishedの各モードでは `-IncludeJsonConverter` を指定しません。既存の3添付経路を使用し、正式配布時にschema7での3添付・ZIP内2点の実照合を確認します。変換HTMLのリポジトリ内保持と既存3/4添付非破壊テストは維持し、既存CI内の3/4添付非破壊テストの成功条件は免除しません。今回の実配布候補で第4添付を作成・照合する試験は不要です。管理者が個別配布する際は、対象コミットの `org-transition-json-converter.html` と本体のschema整合、旧原本保護、Git blob・SHA-256を確認し、配布するファイルの同一性を確認します。正式Releaseのasset digestとは分けて扱います。


## v2.0.0 配布前後チェックリスト（#122・#128・#130・#132）

2026-12-07に#122の総合検証完了承認と#132の正式配布準備開始承認を記録済み。#129（利用者文書）と#131（リリース関連文書・本体版番号）を独立確認し、管理者承認後に#129、#131の順にマージする。最終mainは版番号変更を含む#131のマージ後のSHAとし、それ以後のコミットで変えない。正式公開は別承認。

### 正式配布準備の開始条件

- [x] #122の実機結果（Windows/Office・実切断・印刷プレビュー/PDF等）、LGWAN結果、未確認事項、指摘の扱いを確認し、独立総合監査と管理者の完了承認を記録。
- [x] 別途、管理者の正式配布準備承認を得る（#132）。

### 準備PR・最終main

- [ ] #129と#131の文書の独立レビュー、実機結果との整合、変更履歴案の公開前注記を解消し、公開前の表現が抽出されたRelease本文全体に残っていないことを確認。CHANGELOGの見出しは `## v2.0.0` とする（スクリプトの抽出条件）。
- [ ] 本体の冒頭Version/APP_VERSIONを2.0.0、SCHEMA_VERSIONを7とし、README・USER_GUIDE・同版Word/PDF・リンク・画面を確定。PDF標準パスは `docs/manual/manual-v200.pdf`。暫定版をそのまま正式添付にしない。
- [ ] 本体と独立変換HTMLのschema7整合・旧原本保護、候補PDF全頁、公開済み旧資産非変更を確認。独立最終確認・管理者承認後に準備PRをマージ。
- [ ] 最終mainの完全SHA、成功したverify.ymlとpages.ymlのmain push run ID、承認済みPDFのSHA-256を記録。文書のみのPRではverifyのpaths条件によりrunが発生しない場合がある。release.ps1はworkflow_dispatchのrunを受け付けないため、正式版番号変更を含む最終準備PRのmain pushで両CIを成功させる。SHAが変わった場合は証跡を再照合し、過去runで代用しない。

### ドラフトRelease（正式配布準備承認後のみ）

- [ ] v2.0.0・schema7・上記SHA/run ID/PDF SHA-256、必要ならManualPathを指定してPrepare。`-IncludeJsonConverter` は指定しない。既存タグ・Releaseとの競合時は中止。PrepareManualは別工程。
- [ ] 本体HTML、manual-v200.pdf、org-transition-maker-v2.0.0.zipの3添付。ZIP内は本体とPDFのみ。Release本文とasset digest・Git blob・再取得内容の照合、ZIP SHA-256を保存。
- [ ] 同じ入力と承認候補ZIP SHA-256でVerifyDraft（`-IncludeJsonConverter` なし）。公開直前にmain/対象SHA・設定・候補を再確認。公開前にReleaseの変更不可設定を確認し、変更不可が利用できない場合は管理者判断。正式公開承認なしに公開しない。
- [ ] VerifyDraft完了後、準備PRマージ前の独立確認とは別に、最終main・成功したpush CI/Pages・ドラフトRelease本文・3添付とZIP内2点・各SHA-256・再取得照合結果を独立最終監査し、結果を記録する。

### 公開・事後確認

- [ ] 管理者の正式公開承認を記録し、対象ドラフトのみ公開。
- [ ] 同じ入力と承認済みZIP SHA-256（必須）でVerifyPublished（`-IncludeJsonConverter` なし）。実タグ・変更不可状態・3添付・ダウンロード内容・ZIP内2点・版・Pages表示を確認。
- [ ] #132と関連Issue/PRへ結果を記録。失敗は成功扱いせず、既存公開資産を上書き・削除しない。修正は管理者判断のもと新しい版を原則とする。
