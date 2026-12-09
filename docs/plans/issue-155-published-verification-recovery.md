# #155・#143 公開後照合の限定復旧設計

## 対象と境界
- 基準main・公開承認SHA: 27ff6883b11c71789db69725fc090cfe52f59363、Release 474676212（v2.1.0、immutable=true）、plan blob 8819fc53810dbcabe97236d7beabfa3559f11ff8。
- 管理者着手承認 [#155 comment 7540904533](https://github.com/rmatsuoka-jpn/org-transition-maker/issues/155#issuecomment-7540904533)。リスク3。設計の独立レビュー前に実装しない。マージ・復旧実行は別判断。
- [自動run 48232212064](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/48232212064) attempt1 は release イベントで起動、entry success、published/terminal failure、draft skipped、artifactなし。公開成立と照合失敗を区別する。
- 既存公開資産、タグ、Release本文、承認コメント、候補manifest、原本、アプリ、schema、版、配布計画、旧経路、設定、権限を変更しない。再公開・期限切れ待ち・自己照合への置換禁止。#141/#143/#155 open、#142別管理。

## 原因調査と限定方針
1. P2-01: published job 148058694315 の curl HTTP 415 / exit22。現行 release-flow.ps1 の Download は認証付きGETに一律 application/octet-stream を付ける。AssertPublishedApproval の期限内artifact ZIP取得でも使用し、Release添付GETとAPI契約が異なる。GitHub公式 [artifact download](https://docs.github.com/en/rest/actions/artifacts#download-an-artifact) は application/vnd.github+json 推奨、[release asset](https://docs.github.com/en/rest/releases/assets#get-a-release-asset) は application/octet-stream でバイナリを取得する。現ログに対象URL/段階がないため、artifact取得が有力だが失敗先の確定は未了。公式仕様と実失敗位置の両方で評価し、修正後実API成功まで原因確定扱いしない。
2. P2-02: 公開後実API本文は全23改行がCRLF。元SHAのCHANGELOG生成本文はLF、raw比較false、全CRLF→LF変換のみで完全一致。既存 Assert-TwoAssets は生文字列のhash比較。公開UI等の変換主体は未確定。415解消後の潜在停止要因。現在の公開済み本文を編集しない。

## 変更設計（承認後）
### A. 取得の用途別明示
- release-flow.ps1 の Download を用途明示の閉じた選択（Pages / ReleaseAsset / ApprovedArtifact、必要なら LatestAsset）にする。固定repo、HTTPS、固定path/正のID、想定ファイル名を検証し、任意URLに認証を付けない。Pages・latest公開URLは認証なし、ReleaseAssetの認証は octet-stream、ApprovedArtifactの認証は vnd.github+json。APIのバージョン変更・新しい権限は原則不要。認証付きで別hostへ資格情報を転送する設定は追加しない（location-trusted禁止）。HTTPSリダイレクト、timeout、既存出力拒否、HTTP失敗停止を維持。
- curl実行前後に用途・固定ID・段階・終了コードをログ出力。必要ならHTTP statusのみ、トークン・署名URL・headers・本文を出さない。失敗時は停止、200/302経路で取得した実バイトのみhash照合。JSON/HTMLのエラー本文を合格扱いしない。既存artifactの有効期限・metadata・ZIP digest・manifest・実添付の照合は全て維持。
- 追加のlive診断が必要なら読み取り専用で既存証跡のGETのみ（PR用の一時権限・新規workflow・公開試験Releaseの作成は原則不要）。PR内では用途分岐と引数組立を純粋関数/AST抽出＋curlスタブで検証。失敗先の確定は復旧実行ログで行い、不一致なら停止・再調査。

### B. 公開本文だけの限定比較
- release-contract.ps1 の本文検証を明確に分離。元候補のLF本文生成、bodyHash、manifest、承認レコードは不変。既定は従来のraw SHA-256一致。VerifyPublishedの明示的な経路、draft=false・prerelease=false・immutable=true を確認済みの対象に限り、raw hash不一致なら全改行がCRLF（孤立CR・裸LFなし、少なくとも1箇所）であり、CRLF→LFのみ変換したSHA-256が元の承認bodyHashと完全一致するときだけ許容。混在改行、孤立CR、末尾改行追加、空白・Unicode・文字・リンク・hash行の変更は拒否。Trimや汎用正規化はしない。タイトル・添付集合・ID・size・digestのチェックは従来どおり。
- VerifyPublishedの取得前後2箇所に明示的に適用し、前後raw本文hashも一致させ、途中変化を拒否。Create/Prepare/VerifyDraftはraw厳格一致のまま。既存3/4添付経路は対象外。生の公開後release.jsonを保持し、ログにraw SHA256・承認bodyHash・比較方式（exact / CRLF-only）を明記。manifestのbodyHashは承認済みLFの値で維持し、照合意味をRELEASE.mdに明記。後続AI監査はraw差を記録し正規化後のhashを独立照合する。

### C. 復旧・利用者向けリンク
- 変更範囲は scripts/release-contract.ps1、scripts/release-flow.ps1、tests/release-assets.test.ps1、必要な docs/RELEASE.md と本設計書。workflow権限・起動条件・終端判定は変更しない。最新mainへの移行でPagesが新mainに追従するため、修正後mainの成功push CI/Pages runと両URL実バイトを確認し、元承認SHAと別管理。現verify.ymlは scripts/tests変更で起動、pages.ymlは実際のpathsを確認し、必要時に既存main手動Pages経路で同SHAの成功runを確保する（承認時push証跡の代用はしない）。
- 独立最終監査A・管理者マージ承認後、承認済み元SHA 27ff6883b11c71789db69725fc090cfe52f59363 / release_id 474676212 / mode VerifyPublished / ref main を指定して読み取り専用の既存workflowを実行（復旧実行の管理者判断を記録）。元タグの失敗runの再試行は旧コードなので行わない。GITHUB_SHAは修正後main、Commitは元承認SHA。元CI/Pagesのpush/attempt、期限内実artifact、監査・公開承認・時系列・immutable・タグ・添付・公開本文・Pagesを全照合する。
- latest APIが元Release ID/tagを示すこと、latest/download固定名HTML/PDFのHTTP最終200・実バイトhash/sizeを確認。必要なら既存VerifyPublished内に読み取りのlatest確認を明示的に追加する設計とし、対象がlatestでない過去版の再照合と区別（過去版の正当な照合を阻害しない）。#155の初回実証ではlatest一致を必須、API digestのみで代用不可。相対ガイドの実到達性は確認できなければ残P3と記録。README固定名PDFリンクは復旧合格後に別承認の文書更新、切替後に再確認する。
- 失敗時はsuccess扱い・手動再公開・資産変更なし。元run failureと復旧runを両方保持。自動起動は実証済み、自動照合の成功と通常操作2回完遂は未達。修正後の手動復旧を自動実証と混同しない。#143は次回正式配布の自動実行成功まで残す案を管理者に提示し、#141/#155はそれぞれ残条件に従う。

## 検証計画
- 既存 release-assets.test.ps1 全群・verify.yml の既存全工程を維持。純粋関数またはAST抽出で用途別正しいAccept・URL/ID不正・認証のない呼出し・エラー停止・秘密を出さない診断を確認。スタブでartifact成功/HTTP415/リダイレクト・破損ZIP/hash不一致・manifest不一致・添付不一致の拒否経路を確認。非破壊テストのみで新規Releaseは作らない。
- 本文LF成功、全CRLFの公開後のみ成功、draft/PrepareのCRLF拒否、混在/孤立CR、空白・末尾改行・Unicode差・本文/リンク/ハッシュ行の変更、title違い、未immutable・prerelease・draft、取得中のraw本文変化を拒否。元manifest/bodyHashを変えないこと。旧版3/4添付テスト、2添付・承認異常系、最新run選択、終端fail closedを維持。
- PR最終HEADのCI・実詳細/軽量artifact・検証ログ、重点セルフ確認、別セッション独立最終監査を実施。アプリ・PDF・plan blob不変。実機Windows/Office/LGWANの再検証は対象外（配布照合のみ）。公開後の実API復旧はマージ後であり、PR検証だけで成功扱いしない。
- 実装前独立設計レビューの重点：取得先判定と認証境界、ログ安全性、改行限定の厳密さ、元承認の保持、前後照合・過去版適合、main/Pages分離、異常系テストと復旧・完了条件、過剰な運用負荷の有無。
