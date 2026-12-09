# #155・#143 公開後照合の限定復旧設計

## 対象と境界
- 基準main・公開承認SHA: 27ff6883b11c71789db69725fc090cfe52f59363、Release 474676212（v2.1.0、immutable=true）、plan blob 8819fc53810dbcabe97236d7beabfa3559f11ff8。
- 管理者着手承認 [#155 comment 7540904533](https://github.com/rmatsuoka-jpn/org-transition-maker/issues/155#issuecomment-7540904533)。リスク3。[独立設計レビューB](https://github.com/rmatsuoka-jpn/org-transition-maker/pull/157#issuecomment-7541035255) の4件を [管理者限定修正承認](https://github.com/rmatsuoka-jpn/org-transition-maker/pull/157#issuecomment-7541108653) に基づき反映。限定独立再レビューと管理者実装開始承認前に実装しない。マージ・復旧実行は別判断。
- [自動run 48232212064](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/48232212064) attempt1 は release イベントで起動、entry success、published/terminal failure、draft skipped、artifactなし。公開成立と照合失敗を区別する。
- 既存公開資産、タグ、Release本文、承認コメント、候補manifest、原本、アプリ、schema、版、配布計画、旧経路、設定、権限を変更しない。再公開・期限切れ待ち・自己照合への置換禁止。#141/#143/#155 open、#142別管理。

## 原因調査と限定方針
1. P2-01: published job 148058694315 の curl HTTP 415 / exit22。現行 release-flow.ps1 の Download は認証付きGETに一律 application/octet-stream を付ける。AssertPublishedApproval の期限内artifact ZIP取得でも使用し、Release添付GETとAPI契約が異なる。GitHub公式 [artifact download](https://docs.github.com/en/rest/actions/artifacts#download-an-artifact) は application/vnd.github+json 推奨、[release asset](https://docs.github.com/en/rest/releases/assets#get-a-release-asset) は application/octet-stream でバイナリを取得する。現ログに対象URL/段階がないため、artifact取得が有力だが失敗先の確定は未了。公式仕様と実失敗位置の両方で評価し、修正後実API成功まで原因確定扱いしない。
2. P2-02: 公開後実API本文は全23改行がCRLF。元SHAのCHANGELOG生成本文はLF、raw比較false、全CRLF→LF変換のみで完全一致。既存 Assert-TwoAssets は生文字列のhash比較。公開UI等の変換主体は未確定。415解消後の潜在停止要因。現在の公開済み本文を編集しない。

## 変更設計（承認後）
### A. 取得の用途別明示
- release-flow.ps1 の Download を用途明示の閉じた選択（Pages / ReleaseAsset / ApprovedArtifact）にする。固定repo、HTTPS、固定path/正のID、想定ファイル名を検証し、任意URLに認証を付けない。Pagesは認証なし（latest公開URLは下記AI確認で認証なし）、ReleaseAssetの認証は octet-stream、ApprovedArtifactの認証は vnd.github+json。APIのバージョン変更・新しい権限は原則不要。認証付きで別hostへ資格情報を転送する設定は追加しない（location-trusted禁止）。HTTPSリダイレクト、timeout、既存出力拒否、HTTP失敗停止を維持。
- curl実行前後に用途・固定ID・段階・終了コード・安全な最終HTTP statusのみをログ出力（P3-01）。302はHTTPS追従の中間応答のみ、最終HTTP 200かつ終了コード0を必須とし、410/415等の非200・取得失敗は停止。curlの生stderr・例外・出力をそのままログへ流さず、署名URL・トークン・headers・本文・コマンド引数の漏出を防ぐ（PowerShellのnative error経路を含む）。実バイトのみhash照合。JSON/HTMLのエラー本文を合格扱いしない。既存artifactの有効期限・metadata・ZIP digest・manifest・実添付の照合は全て維持。
- 追加のlive診断が必要なら読み取り専用で既存証跡のGETのみ（PR用の一時権限・新規workflow・公開試験Releaseの作成は原則不要）。PR内では用途分岐と引数組立の確認に加え、既存CLI統合fixtureで実呼出し側の用途・認証・失敗停止まで検証（下記）。失敗先の確定は復旧実行ログで行い、不一致なら停止・再調査。

### B. 公開本文だけの限定比較
- release-contract.ps1 の本文検証を明確に分離。元候補のLF本文生成、bodyHash、manifest、承認レコードは不変。既定は従来のraw SHA-256一致。VerifyPublishedの明示的な経路、draft=false・prerelease=false・immutable=true を確認済みの対象に限り、raw hash不一致なら全改行がCRLF（孤立CR・裸LFなし、少なくとも1箇所）であり、CRLF→LFのみ変換したSHA-256が元の承認bodyHashと完全一致するときだけ許容。混在改行、孤立CR、末尾改行追加、空白・Unicode・文字・リンク・hash行の変更は拒否。Trimや汎用正規化はしない。タイトル・添付集合・ID・size・digestのチェックは従来どおり。
- VerifyPublishedの取得前後2箇所に明示的に適用し、前後raw本文hashも一致させ、途中変化を拒否。Create/Prepare/VerifyDraftはraw厳格一致のまま。既存3/4添付経路は対象外。生の公開後release.jsonを保持し、ログにraw SHA256・承認bodyHash・比較方式（exact / CRLF-only）を明記。manifestのbodyHashは承認済みLFの値で維持し、照合意味をRELEASE.mdに明記。後続AI監査はraw差を記録し正規化後のhashを独立照合する。

### C. 復旧・利用者向けリンク
- 変更範囲は scripts/release-contract.ps1、scripts/release-flow.ps1、tests/release-assets.test.ps1、tests/release-flow.test.ps1、必要な docs/RELEASE.md と本設計書。workflow権限・起動条件・終端判定は変更しない。最新mainへの移行でPagesが新mainに追従するため、修正後mainの成功push CI/Pages runと両URL実バイトを確認し、元承認SHAと別管理。現verify.ymlは scripts/tests変更で起動、pages.ymlはmainへの全pushで起動（pathsなし、確認済み）。通常は追加の手動Pages実行不要。失敗/欠落時は停止し、必要時のみ既存main手動Pages経路を別判断で利用する（承認時push証跡の代用はしない、P3-03）。
- 独立最終監査A・管理者マージ承認後、承認済み元SHA 27ff6883b11c71789db69725fc090cfe52f59363 / release_id 474676212 / mode VerifyPublished / ref main を指定して読み取り専用の既存workflowを実行（復旧実行の管理者判断を記録）。元タグの失敗runの再試行は旧コードなので行わない。GITHUB_SHAは修正後main、Commitは元承認SHA。元CI/Pagesのpush/attempt、期限内実artifact、監査・公開承認・時系列・immutable・タグ・添付・公開本文・Pagesを全照合する。
- latest APIが元Release ID/tagを示すこと、latest/download固定名HTML/PDFのHTTP最終200・実バイトhash/sizeを確認。現行RELEASE.mdどおり既存のAI確認工程で読み取り専用・認証なしの公開リンクを確認し、汎用VerifyPublishedへのlatest必須条件や新規workflowは追加しない（P3-03）。過去版の正当な照合を阻害しない。実HTTP/実バイト確認不能なら#141/#155は完了保留とし、必要な取得方法は別判断。#155の初回実証ではlatest一致を必須、API digestのみで代用不可。相対ガイドの実到達性は確認できなければ残P3と記録。README固定名PDFリンクは復旧合格後に別承認の文書更新、切替後に再確認する。
- 失敗時はsuccess扱い・手動再公開・資産変更なし。元run failureと復旧runを両方保持。自動起動は実証済み、自動照合の成功と通常操作2回完遂は未達。修正後の手動復旧を自動実証と混同しない。完了条件（P3-02）：今回は#141/#143/#155をopen維持。#141は2添付・latest実2リンクのHTTP200/hash/size・別承認のREADME切替後再確認。#143は次回承認済み正式配布で自動照合成功、通常2操作/PC要否・例外等を実証するまで残す案。#155は元承認に拘束した手動復旧の最終success/VERIFIED_PUBLISHED/実artifact再取得・hash照合、修正後main CI/Pages、固定名リンク・README切替後確認、#148更新、管理者完了承認を要し、既存完了条件の自動VerifyPublished成功と#141/#143完了処理を無断緩和しない。#143を次回まで残して#155を先に閉じる場合は、未達条件・代替復旧・継続先を明示して管理者の別承認を得る。

## 検証計画
- 既存 release-assets.test.ps1（release-flow.test.ps1を呼ぶ）全群・verify.yml の既存全工程を維持。用途別正しいAccept・URL/ID不正・認証のない呼出しを確認。純粋関数/AST抽出は必要な場合だけ補助とする。非破壊テストのみで新規Releaseは作らない。
- P2-01（前回レビュー）：既存 release-flow.test.ps1 の実release.ps1/flow・実Git fixture・gh/curl doublesを拡張。GETスタブは実呼出しの用途別Accept（artifact JSON型/asset octet-stream）・Authorizationの有無/固定宛先・HTTPS redirect制約を検査し、誤指定/余計な認証を拒否する。自動releaseイベントと手動VerifyPublished双方で全CRLF本文の成功、Prepare/VerifyDraftのCRLF拒否、取得前後でLF↔CRLF等raw本文が変わる場合の拒否を実経路で確認。artifact 302→200成功/HTTP415・410・最終非200/破損ZIP・digest/manifest/添付不一致の代表失敗でVERIFIED_PUBLISHED出力なし、失敗終端、公開後writeカウンタ増加ゼロを確認。合成トークン・署名URLを含むstderr/例外を模擬し安全な診断以外に漏出しないことを確認（P3-01）。
- 同CLI fixtureに元公開承認SHAとは異なる実Gitコミットの現mainを用意（元承認plan/blob/manifest/CI/Pages push証跡を保持、現mainのHTML/Pages hashは判別可能な値）。手動VerifyPublishedのcheckout/GITHUB_SHAと元Commit、RemoteMain/現Pages run・両URLの実バイトを分離して成功すること、元証跡のすり替え、現main/Pages不一致・失敗時は停止することを代表試験。自動イベントは元タグSHAで検証。全組合せの重複や新規live workflowは不要。
- 本文LF成功、全CRLFの公開後のみ成功、draft/PrepareのCRLF拒否、混在/孤立CR、空白・末尾改行・Unicode差・本文/リンク/ハッシュ行の変更、title違い、未immutable・prerelease・draft、取得中のraw本文変化を拒否。元manifest/bodyHashを変えないこと。旧版3/4添付テスト、2添付・承認異常系、最新run選択、終端fail closedを維持。
- PR最終HEADのCI・実詳細/軽量artifact・検証ログ、重点セルフ確認、別セッション独立最終監査を実施。アプリ・PDF・plan blob不変。実機Windows/Office/LGWANの再検証は対象外（配布照合のみ）。公開後の実API復旧はマージ後であり、PR検証だけで成功扱いしない。
- 実装前独立設計レビューの重点：取得先判定と認証境界、ログ安全性、改行限定の厳密さ、元承認の保持、前後照合・過去版適合、main/Pages分離、異常系テストと復旧・完了条件、過剰な運用負荷の有無。
