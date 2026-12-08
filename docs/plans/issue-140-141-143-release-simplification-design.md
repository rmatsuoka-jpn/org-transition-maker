# PR-C 正式配布省力化設計（#140 #141 #143）

設計のみ・実装未承認。リスク3（配布契約、権限、CI合否、公開済み資産保護）。基準main 1d2858f908e7b048200dc2bd7608cdd611d61348。#148の計画と管理者の2026-12-08設計着手指示に基づく。独立設計レビュー後に実装の別承認を得る。版番号は決めない。既存公開資産への操作なし。

## 1. 現状と境界
- mainのAGENTS.md、#140/#141/#143/#148、docs/RELEASE.md、README、USER_GUIDE、scripts/release.ps1、tests/release-assets.test.ps1、verify.yml、pages.yml、release-v201.yml、PRテンプレートを確認。正式版v2.0.1 Release ID 473124525 immutable=true、3添付（HTML、manual-v200.pdf、ZIP）。公開資産不変。
- release.ps1のAssert-Runは同一SHA/main/push/path/completed/success、Assert-BlobはGit実バイト、Assert-ReleaseAssetsは集合/digest/本文、Assert-DownloadedAssetsとAssert-Zipは実バイト・ZIP内集合、Prepareは既存Release/tag競合拒否、VerifyPublishedは実タグとimmutableを確認。ZIP必須・可変PDF名、v201 workflowは版・PDF hash固定、3手動run、各回Pages実HTTP・証跡14日。旧published workflowはGITHUB_SHA=承認SHAを要求しmain進行に弱い。
- verify.ymlのpathsはrelease.ps1/testsを含むが、新規配布workflow単独変更を含まない。#145の集計/軽量artifact、関数・PowerShell・ブラウザ/監査・Pagesを維持。集計の配布群増加にも対応し固定件数化しない。
- 対象外：本体HTML/保存形式/CSP/部別画像ZIP、独立変換HTMLの個別配布、CI artifactのZIP、GitHub自動Source code ZIP/TAR、過去タグ/Release/添付、実機検証の一律免除。正式配布準備・マージ・正式公開の別承認は維持。開発PRで公開しない。

## 2. #140 マニュアル
- 版番号ではなく操作・重要な説明・安全性への影響で判断。操作手順の大幅変更、新機能で従来手順が通用しない場合は改版。操作影響なし/軽微なら直前の承認済みWord/PDFを原則バイトそのまま流用。軽微な補足はREADME/USER_GUIDE/CHANGELOG、重大誤記・安全性・適用性疑義は管理者に判断を求める。改版時のみWord/PDF生成・版面監査を必要範囲で実施。流用でも承認記録、原本パス、実際のマニュアル版、適用するアプリ版、Git blob/SHA-256、適用理由を配布準備PRに記録し独立確認。前版を無条件に選ばない。
- 次回正式配布準備PRで厳格なリリース計画JSON（例 docs/release-plan.json）を承認対象コミットに置く案。version/schema/manualPath/manualVersion/manualSha256/flowContract=2/release管理Issue番号/改版・流用理由と承認参照を持たせる。SHA自己参照を避け、対象SHAは外部入力で明示。原本PDF名/表紙/Wordを改名・変更せず、添付時のみ同一バイトを manual.pdf にコピー。ハッシュを原本・添付・再取得で照合。PDF署名とHTML版/schema/CHANGELOG/CSP等の既存確認を維持。JSON不正・不明キー・値欠落・パストラバーサル・対象版不一致を拒否。計画は正式配布準備PR時にのみ作成、今回は設計のみ。
- AGENTS/RELEASE/README/USER_GUIDE/開発環境文書/関連説明を整合。過去のv2.0.0/2.0.1固有記録は歴史として保持し現行手順と区別。

## 3. #141 新規配布契約
- 新経路の厳密な集合は org-transition-maker.html、manual.pdf の2点のみ。PDF原本は可変パス、配布名のみ固定。case-sensitive・重複/余分/欠落/未uploaded/digest不正拒否。Release本文にアプリ版、マニュアル実版・適用版、承認SHA、各asset名とSHA-256、リリース計画の識別子を明示。全文hashも候補証跡に固定。公開後はID・asset ID・名前・サイズ・digest・実ダウンロードhash・本文・タイトル・タグ・immutableを同一候補と比較。
- 新契約は明示的な2添付モード（例 AssetContract=TwoFiles）で分離し、ZIP生成/ZIP hash入力なし。過去3/4添付検証の既存ルート・テストを維持。旧経路は読み取り確認用として残す、既存release-v201.ymlは履歴保持し固定版Prepareの新規利用を停止する方向（実装時に誤起動防止と過去run参照を検証）。旧公開タグ/Releaseへの書込は禁止。内部git archive/CI artifact ZIPは別。
- README上部：本体必須は releases/latest/download/org-transition-maker.html（現行にも存在）、PDF任意は初回新契約公開までは releases/latest のAssets案内＋v2.0.1用の明示した直接PDFリンク（過去版専用）。新契約の最初の公開・照合成功後、別の小さな承認済み文書更新で releases/latest/download/manual.pdf を有効化。公開前に存在しない固定名へリンクしない。初回だけ直接リンク切替の追加文書作業が必要、以後は版ごとの変更不要。切替後もlatestページを予備導線にする。旧版へ戻す場合は案内再判断。Pages体験版は別、ソースアーカイブ不要、HTMLの保存/Edge・Chrome開封、JSON保管、実務データ扱いを明示。リンク遷移・公開前後の実HTTPは後工程で確認。

## 4. #143 汎用workflowと入力削減
- 新規 release.yml を手動Prepare/VerifyDraft/VerifyPublished と release: types:[published] に対応させる。通常手動入力はmodeと承認済み完全SHA（版/schema/manual情報/管理Issueは承認SHA内計画から取得）、復旧時だけ対象tag/Release ID/候補証跡IDなど。mainでのPrepareのみ、GITHUB_SHA/checkout SHA/承認SHA/remote main一致を開始時・作成直前・照合完了時に確認。CI/Pages IDはAPIで同一SHA・main・push・正しいworkflow path・completed/successを厳格検索、最新の該当run/attemptが成功であることを確認。失敗/実行中の新しいattemptを無視しない。曖昧・欠落は停止。明示IDの復旧も同条件。run attemptと成果物ID/digestを証跡に固定。勝手に最新mainへ変更しない。リリース計画の対象版とHTML版・schema一致、CHANGELOG該当節、マニュアルhash/承認、正式配布準備承認を照合。
- Prepareは新規draft作成のみ書込権限。前後に既存同タグ/Releaseの全ページ照合、競合は停止。タグを作成/削除する別コマンド、publish/edit/upload --clobber/delete禁止。新規draft作成後、読み取り検証（同一のVerifyDraftロジック）でRelease ID・tag/target/draft/non-prerelease、本文、asset集合/digest、実再取得、原本blob/hash、Pages index/HTML両方の実HTTP hashを同一承認SHAで確認。証跡upload成功とrunの最終successを全体合格条件にする。失敗時は部分draftを残し、自動上書き/削除せず管理者協議。再照合は既存候補の読取のみ、差替えや候補変更は新たな承認が必要。
- 管理者の正式公開承認前に独立配布監査を維持。成功したPrepare/必要時VerifyDraftの実証跡を独立再取得し、release ID・asset ID・本文hash等を再照合、immutable設定・最新main/Pagesを公開直前に確認。管理者は承認したdraftだけGitHub画面から公開し、候補が変わった場合は中止・再照合・再承認。手動操作2回はPrepare実行と公開ボタンの目標であり、独立監査・管理者による明示的な承認そのものは省略しない。公開前の競合窓は完全には閉じられないため公開後不一致検出を必須とする。
- VerifyPublishedは公開イベントのrepository/Release ID/tag/draft/prereleaseとAPIの実データを照合。GitHub eventのSHA/REFはタグ側であり、mainと等しいと仮定しない。承認済みコミットを実タグから独立証跡と照合し、承認SHAのGit blobを取得。実行コードは信頼されたマージ済みworkflow/スクリプト（タグの対象コミットに新workflowが存在することを準備時に確認、手動代替はmainの信頼済みコード、候補のデータをコードとして実行しない）。旧契約/旧Release/pre-releaseは明示的対象外、未知の新契約対象で証跡欠落なら失敗（対象外と混同しない）。イベント対象判別は実タグの固定計画と許可した契約で行い、Release本文の自己申告のみでスキップしない。入力/env/イベントJSONはデータとして検証、シェル直接展開禁止。
- 公開後は承認時CI/Pages runの正当性と公開前Pages実HTTPの保存証跡を確認。現在のPagesはmain追従なので別判定：main/Pagesが承認SHAなら実HTTPが候補HTMLと一致必須。main進行時は現在の成功Pages deployのSHA・実HTTPを対応するGit blobに照合し、承認版との差は正常なmain進行として明記。deploy進行中/失敗/照合不能ならPages未確認・全体完了保留、後で手動再照合。現在mainと承認SHAを混同せず、旧版の再公開は行わない。
- GitHub公式仕様：https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows （publishedはpre-releaseも発火し得る・タグref）、https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-when-your-workflow-runs/triggering-a-workflow （GITHUB_TOKENによるイベント抑制）、https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases 。管理者画面公開を前提に、自動起動は次回実公開で実証。デフォルトブランチ・対象タグにworkflow存在、repo設定/権限を確認。現行v2.0.1 immutable=trueは確認済みだが次回設定の保証ではない。設定確認不能時は管理者確認、例外自動許容なし。
- workflow既定contents/actions read、書込はPrepare作成jobに限定。VerifyDraft/Publishedはreadのみ、証跡参照に必要なpublic Issue読取の権限を確認（追加が必要なら実装前協議）。PR由来コードで書込jobを起動しない、固定SHA Action/checkout persist-credentials false、timeout、固定repo、同時実行を全配布共通groupで直列化/cancel-in-progress false。GitHub concurrencyはpending置換の可能性があり、cancel/未起動は成功扱いしない。外部サービス・PAT・新規secretなし。

## 5. 公開前証跡の独立性・保存
- 候補manifest（versioned schema、repo、tag、release ID、承認SHA、計画blob、schema、manual原本path/版/blob/hash、HTML blob/hash、asset名/ID/size/digest、本文UTF-8 hash/title、verify/pages run ID/attempt、Pages両URL実hash、prepare run/attempt/workflow path、timestamp）を成功run artifactへ保存。実ダウンロード/metadata/Pagesの実バイトも証跡に保持。artifact ID/digestはupload後のSummaryと管理Issueに記録し循環参照を避ける。14日保持を基本、必要な証跡は期限前保全。
- 自動公開後照合の期待値をReleaseの本文/digestから作らない。独立監査後、正式公開前に管理Issue（承認SHAの計画で固定）へ管理者承認の記録と機械可読候補manifest（完全値または規定の正規化JSON）、manifest hash、成功run/attempt/artifact ID/digestを一緒にコメントで保全。ChatGPTによる記録は明示承認後のみ。実装時に実管理者アカウント/許可した記録主体を確認し、APIでコメントID・author・時刻・更新有無・承認参照・対象release ID/tag/commitを検証する。複数承認/取消/変更が曖昧ならfail closed。訂正は新コメントで旧承認失効を明示、過去記録を編集しない。候補manifestの厳格schema/正規化・全文hash規則をテストする。公開後APIの公開日時より前の記録であることを確認。人の承認をプログラムが推測しない。
- 自動照合は計画指定Issueから一意の有効な承認記録を取得し、manifest hashと、未失効artifactがあればその実manifest/API digest/同一成功run/attemptを照合。期限切れの場合は事前に保全した完全manifest・成功run記録と固定SHAの実バイトで検証（証跡の期限切れと照合可能範囲を明示）。保全記録・run・信頼性不足なら未確認/失敗、管理者協議。Issueコメントはimmutableではなく信頼された管理者の監査証跡である点を明示、事後編集検出・候補のGit blob再導出と実監査を併用。Releaseから期待値を復元する代替は禁止。実装時にこの信頼境界が成立しない場合は設計再協議（固定SHAの別承認証跡など）。
- 自動runの有無と最終conclusionをChatGPTが公開後確認・管理Issue記録、イベント不発/権限不足/cancel/失敗は完了させない。手動VerifyPublishedは同じ承認記録とRelease ID/対象tagを使う読み取り代替、期待hashを現Releaseから作らない。失敗公開は既存資産の修正/削除禁止、原因調査・新しい版等を管理者判断。通知はActionsのfailure/明確なSummary・Issueへの結果記録を基本（外部通知依存なし）。自動起動不発はrunがないため自動run内で検出不可、管理者/担当AIが公開後runを確認する運用を維持。

## 6. 実装・非破壊検証計画（別承認後）
- release.ps1の純粋な集合/原本/候補/タグ/承認証跡/CI選択/Pages判定関数を分離。現行旧3/4添付試験を維持、新2添付の実バイト/名前/ハッシュ/本文/余分・欠落・重複・異常パス・不一致を追加。合成PDF/fixtureと一時Git repoで原本→manual.pdf、実Git blob、HTML版、旧版互換、公開前後リンクを確認。
- API/gh/HTTPのスタブまたは隔離fixtureで実行入口の正常・異常の終了コードとmutation呼出しを検証：成功Prepareでcreate draft一回のみ、競合/権限/途中失敗/アップロード欠落/再実行で上書きなし、全readモードwriteゼロ、誤SHA/旧run/失敗・再実行attempt/同時実行/Pages不一致、Release ID/tag/asset/immutable/本文変更、承認欠落/重複/取消/編集/期限切れ/偽証跡、旧/pre-release対象外、publishedイベント/手動代替、main進行/Pages待ち、イベント未起動を確認。テスト目的の実Release/タグ作成・公開はしない。正常/異常データをCIの実CLIで通し、fixtureだけの成功と本番実証を区別。
- verify.ymlのpathsへ新旧配布workflow/関連script（実装で追加するpath）・関連計画/テストを含め、新配布workflowに対する静的構文/権限/trigger/禁止操作テストを追加。既存CI/PR-B summaryの非破壊検証群集計が実出力を正しく数えることを確認。最終HEADのCI実成果物・軽量artifact確認、重点セルフレビュー（安全性・実務導線）、独立最終監査、管理者マージ承認。必要な実機を判断し、正式配布の既存実機/独立配布監査を変更しない。
- #140の完了：判断基準・案内・文書整合・流用同一性非破壊試験・独立レビュー/管理者承認。#141の完了：2添付生成/照合/拒否/旧資産保護/ZIP入力なしの非破壊実行・初回移行リンク/公開前後の実確認。初回固定名リンクの実HTTPが残る場合はopenを維持。#143は実際の次回承認済み公開でPrepare→公開→自動VerifyPublished（不発なら代替＋原因と管理者判断）、実成果物・実ダウンロード、immutable、候補同一性、操作回数を確認するまでopen。3 Issueとも設計段階ではRefs。#148もRefsのみ。
- ロールバックは未マージなら設計修正、マージ後は新PRで修正。公開済みタグ/資産は変更しない。正式版番号・次回公開時期は別判断。

## 7. 設計セルフ確認・未確定事項
- 設計時確認：旧添付検証を保存、固定名初回404防止、旧版と新契約識別、承認SHA・公開候補独立証跡、最終run結果、失敗・イベント不発・Pages進行、権限・非破壊・承認を網羅。実装/テストは未実施。設計文書のみならverify paths対象外、CI成功を主張しない。
- 独立設計レビュー重点：候補承認コメントの信頼境界（編集/取消/期限/一意性）、eventの実行コードと旧Release識別、main進行時のPages照合、公開直前競合窓、固定名導線の初回切替、実装でのCI paths/群集計/旧経路維持。管理者アカウント、設定/rulesetsの閲覧可能範囲と権限、イベント本番起動は未確定。レビューAでも実装開始は管理者別承認とする。
