# v2.0.0 開発終了時棚卸し・証跡一覧（#122）

2026-12-07 管理者承認：過去ブランチは参照と履歴保全後に整理、重要成果物は保存しその他は自然失効、リポジトリ内ファイルは原則保持、現行文書整合、今後のマージ後ブランチ自動削除を採用する。正式公開は別承認。

## 整理完了時の判断（2026-12-07、管理者確認）

管理者から証跡のダウンロード済みとの報告を受領（PC上の再ハッシュは未実施）。過去58本のブランチは当面保持し、追加のGitバックアップ・復元試験・Codex委託は省略する。自動削除設定は管理者による任意の後続作業とし、総合検証・正式公開の前提にしない。以下の棚卸し・保全待ちの記載は当時の調査結果として保持する。文書整理PR #123は管理者のマージ承認済み。

## 基準

- 機能完了main: `b724cc953c89bdb8660a27e3a8ba2264a9202c12`、開発版v2.0.0-dev.1、スキーマ7、正式配布v1.0.1。
- 全10段階の機能PRと追加修正#112はマージ済み。機能完了mainの [verify](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47755885174)・[Pages](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47755885311) は成功。
- 初回棚卸し：main上74ファイル、7,103,687 bytes（作業ツリーのblobサイズ合計）、59ブランチ、閉じたPR58、未マージPRなし。Actions成果物163件（検証154、Pages9）、約1.92 GB。正式Releaseはv1.0.0・v1.0.1。アプリ・テスト・サンプル・旧版の文書と正式資産は保持する。

## 優先証跡13件

2026-12-07、下記13件の実ZIPを取得し、GitHub APIのSHA-256、ZIP CRC、内部browser-result.jsonのHEADを全件照合した。原本合計313,210,518 bytes。別保存用の2 ZIP（manifest同梱）を生成したが、永続保管先は未指定で管理者の保存確認が必要。公開リポジトリにZIPはコミットしない。残りのActions成果物は手動削除せず、期限による自然失効とする。これは優先保存の初期集合であり、独立監査コメント、Windows/Office等の手動証跡、AI比較の制約を代替しない。

| 対象 | HEAD | run / artifact | bytes | SHA-256 | 期限（UTC） |
|---|---|---|---:|---|---|
| #106 | `7b024b3d35f952aa579c8492b7bfd11be7964441` | [47513228976 / 15930085822](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47513228976/artifacts/15930085822) | 14778210 | `f3ee54b567afbde926af55f8ef6b767d210062e6940a32f9c22da5b6f0dfa2d6` | 2026-12-19T11:12:45Z |
| #107 | `c9fab45ac5e01579e35a850f4e0a430483daefb2` | [47539112109 / 15940368473](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47539112109/artifacts/15940368473) | 15136291 | `61f4cd9d6ae9376d4cd2d825d559ddc98cb9ae9ec91d96cda0df479e3c889500` | 2026-12-19T15:57:45Z |
| #108 | `f7325a6b66eb7d4dc2a1304a97b151e74394e804` | [47587459518 / 15961108067](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47587459518/artifacts/15961108067) | 16135844 | `70b1cfdec73468dd298175362cc99f7d9195429ad4ff584fc62655845a4dd537` | 2026-12-20T00:24:27Z |
| #109 | `b77d780d5751d716f299ae643941cbe4be5cd1ae` | [47610974017 / 15970889847](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47610974017/artifacts/15970889847) | 21194753 | `e358c19e28354b07334542889df23c50832d880396503944c1db676331e7c8a6` | 2026-12-20T05:02:26Z |
| #112 | `4cee147dd2c57dc6b3f59ed25047e0c691d9c9b8` | [47616609003 / 15973413575](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47616609003/artifacts/15973413575) | 22008532 | `25a4e33b762552a755510654aa4fa4e909c7f4bd2b6a5191951c61c742dd7007` | 2026-12-20T06:12:18Z |
| #113 | `281bacabf9765b62656d7fbbd2740ace29886fe8` | [47703872789 / 16009992139](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47703872789/artifacts/16009992139) | 21877914 | `9188b356d2982caebb6b04ad01549a31f70a0f4e73a9637d7edcd130d603a516` | 2026-12-20T21:27:43Z |
| #114 | `cc6e507776534540d07b8f3ecf87ce909db9f1af` | [47716293956 / 16015711922](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47716293956/artifacts/16015711922) | 23107224 | `36bcddf3700a30a6e255e0ce2231cad075e41d3c9319e397b3f2ba1077339665` | 2026-12-20T23:28:12Z |
| #115 | `a295c0bbafd9c130f71b0a34f05823ee84af8d36` | [47720891930 / 16018095393](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47720891930/artifacts/16018095393) | 24547687 | `d0575e8732b8fc497fbd0f5d4c58392dcc37cc864d4a5a5214360f2a92e9ef87` | 2026-12-21T00:14:40Z |
| #119 | `c88d1da2af3ff18a105b9f44b01bc9813a43c63d` | [47730162500 / 16021521842](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47730162500/artifacts/16021521842) | 26784372 | `d1429b1a84f163adf5eb9903fa883942047d2a6a401b9866c8f0d2403f76c70e` | 2026-12-21T01:38:50Z |
| #120 | `48c906277a87b77b5210262b2841a3e13f8b14f2` | [47737541108 / 16024209272](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47737541108/artifacts/16024209272) | 29404638 | `ad74d877f18dce7d052e0e06c4f6c525a02b6115ffd0184bd8b2a5705914f34e` | 2026-12-21T02:45:47Z |
| #121 修正前 | `3afa868cd8a449faa2835d03a99f5d195ff339dd` | [47744740106 / 16027936105](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47744740106/artifacts/16027936105) | 32581975 | `e39bfd77264c88ee2641508ae3b8985b89fc82aecf9826c5c35bb4e61af24225` | 2026-12-21T03:48:38Z |
| #121 最終 | `5dab4f0c806777bd3e3c38897fd28f4cd60df3bf` | [47749017626 / 16029078807](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47749017626/artifacts/16029078807) | 32866632 | `fd8dfe2368272e321067ac8199ee1e451e4f7d9023f5c7caeefb89d281d5a40d` | 2026-12-21T04:26:08Z |
| 機能完了main | `b724cc953c89bdb8660a27e3a8ba2264a9202c12` | [47755885174 / 16032197197](https://github.com/rmatsuoka-jpn/org-transition-maker/actions/runs/47755885174/artifacts/16032197197) | 32786446 | `4d46fad65ab63a33e75eaf2c56dac86b0a29bb93e02ac6dd9830c746471d7180` | 2026-12-21T05:25:37Z |

別保存用ファイル（管理者保管未確認）：
- v2.0.0-evidence-part1.zip: 111135640 bytes、SHA-256 `125b0b4ef2b31b55cfdc880d9c2ed08220cbec5212e9a3e103a649dbe4df017a`
- v2.0.0-evidence-part2.zip: 202083202 bytes、SHA-256 `bfbaa739c5a3fe9dadbb54d92ad0e38fcf05c837cd14ed41cf5f4af6a5d42284`

## 作業ブランチ棚卸し

全58本の現在HEADと対応するmain向けマージ済みPRのHEADが一致。mainのコミット一覧（384件）に45本のHEADが存在し、13本は未到達。未到達はマージ済みであっても元のコミット履歴を失わないよう別保全／追加確認が済むまで削除しない。到達済みも削除直前にHEAD・未マージPR・リンクを再確認する。GitHubプラグインにブランチ削除・リポジトリ設定更新操作がないため、今回その実行は未実施。mainやタグは対象外。自動削除設定は取得時false。管理者による変更・再確認が必要。

| ブランチ | HEAD | PR | main履歴照合 |
|---|---|---|---|
| `chore/103-release-script` | `58f27883eeaa1ecb40b9a7e1afc598ff2c8a2d6d` | #104 | 保全待ち |
| `docs/add-mit-license` | `08787419f3d3e9e47f7e7127b6398b1f9d9849cb` | #2 | 保全待ち |
| `docs/agents-design-samples` | `e5bdac879f4dc1a33d254cff4ed7a2c21b098290` | #24 | 保全待ち |
| `docs/codex-validation-policy` | `fcceacf2af6b88b6a40856cd64d5acfdf0f6b11c` | #110 | 到達済み・削除候補 |
| `docs/19-group-related-issues` | `a1314e6be49aa896dc218b565b6dd6a579b054f5` | #29 | 到達済み・削除候補 |
| `docs/19-stage2-plan` | `ed7d1d02a3b5400be1850c772ca81500606756ec` | #33 | 到達済み・削除候補 |
| `docs/38-operation-guide` | `2fa6a2ba88462943604f01f283502df84409fdf1` | #54 | 到達済み・削除候補 |
| `docs/78-user-manual` | `45609848f9ba64064718c8a71fe2d16ce95fac74` | #86 | 保全待ち |
| `docs/85-release-alignment` | `e1548a3070eb175433bd8e5a20df2ac018f39daa` | #89 | 保全待ち |
| `docs/85-v100-release-final` | `25b5cf0d21c66e92ed335699bf522f8d5e5fa0e0` | #91 | 保全待ち |
| `docs/92-readme-introduction` | `b71f3d9a16758d01147621c93e10c05465c946d5` | #93 | 保全待ち |
| `feat/4-drag-and-drop` | `3eaa9c25e8b3b07ed75e15176e9eb4ae7983e053` | #44 | 到達済み・削除候補 |
| `feat/6-8-interaction` | `2760cbb61a71db2fdaf555ec1c38925eae2db29d` | #30 | 到達済み・削除候補 |
| `feat/9-5-7-diagram-navigation` | `739ba1a639ba16f79da6b59322470a51b00e3d3a` | #36 | 到達済み・削除候補 |
| `feat/10-collapse-departments` | `d90e578cde7160dfefb4dd53aabcc107cdca5634` | #46 | 到達済み・削除候補 |
| `feat/11-import-tree-preview` | `1688ff6e47540a3995028e9ed54b9ad51d4b566c` | #50 | 到達済み・削除候補 |
| `feat/12-32-design-ui` | `b5d8c71e16fdc827ff4a4b38c9422d9efb2d0a98` | #34 | 到達済み・削除候補 |
| `feat/13-17-18-diagram-presentation` | `de32cf35fe03fbabdcdd2d08868d5fa275e9ccad` | #31 | 到達済み・削除候補 |
| `feat/14-slide-export-zip` | `7f97246fc744e7fcb06c32e469f32caa367fe17c` | #37 | 到達済み・削除候補 |
| `feat/15-diagram-dimensions` | `e66a52e5e48c68db791334690db5d904351c015d` | #51 | 到達済み・削除候補 |
| `feat/16-reduce-arrow-crossings` | `cd8097ea1f58eaae429500a51e5e212d3ecd811b` | #45 | 到達済み・削除候補 |
| `feat/20-row-alignment` | `c90c5fb0b81299718f388349e3682367aba9b701` | #25 | 到達済み・削除候補 |
| `feat/21-sticky-notes` | `04d68983e862b6bbb875b7f2c64bac15ba313491` | #27 | 到達済み・削除候補 |
| `feat/22-task-details` | `83277e72d9acb08c33a6b07c1a28d874941eeb6a` | #26 | 到達済み・削除候補 |
| `feat/23-elbow-arrows` | `cd5075368e98170c9a929b56698e22ba964e6ded` | #28 | 到達済み・削除候補 |
| `feat/42-39-diagram-readability` | `385eb377e99cc4f60d7f7b07dcf1dafed3673ce2` | #53 | 到達済み・削除候補 |
| `feat/57-56-onboarding` | `258c0cb1c95f5f17631853af3e2c3ea7c1503d7a` | #59 | 到達済み・削除候補 |
| `feat/60-pages-demo` | `fcf060381d3bf8af04e8c548a3dbb0565048d4a1` | #61 | 到達済み・削除候補 |
| `feat/62-tutorial-visibility` | `5dcb2b9aed39982f526cf4f0c3658771c70b50c9` | #63 | 到達済み・削除候補 |
| `feat/68-development-ci` | `af87efbb7824489cc571e4bc8936be249e2ddb39` | #69 | 到達済み・削除候補 |
| `feat/76-77-dialog-app-info` | `f70ef9a60bec65d893a930a609ff6396d5c8c3fe` | #79 | 到達済み・削除候補 |
| `feat/80-bulk-org-drag` | `bbd26f897ddefdf5e937c7ba829005ac2219262e` | #83 | 保全待ち |
| `feat/88-a-csv-next-current` | `281bacabf9765b62656d7fbbd2740ace29886fe8` | #113 | 到達済み・削除候補 |
| `feat/88-b-managed-csv-import` | `cc6e507776534540d07b8f3ecf87ce909db9f1af` | #114 | 到達済み・削除候補 |
| `feat/90-section-to-department` | `df35df0715f88624087094a88bab2420e7f155a9` | #100 | 保全待ち |
| `feat/94-a-schema7-foundation` | `7b024b3d35f952aa579c8492b7bfd11be7964441` | #106 | 到達済み・削除候補 |
| `feat/94-b-organization-transfer` | `c9fab45ac5e01579e35a850f4e0a430483daefb2` | #107 | 到達済み・削除候補 |
| `feat/94-c-json-converter` | `f7325a6b66eb7d4dc2a1304a97b151e74394e804` | #108 | 到達済み・削除候補 |
| `feat/95-layer-visibility` | `b77d780d5751d716f299ae643941cbe4be5cd1ae` | #109 | 到達済み・削除候補 |
| `feat/96-release-security` | `4cdf4b57a1b4eedc93c625325f00326217254f99` | #98 | 到達済み・削除候補 |
| `feat/97-app-data-security` | `55789cb4ea6882a9aaf2337834d05302346b3368` | #99 | 保全待ち |
| `feat/105-popup-tutorial` | `a295c0bbafd9c130f71b0a34f05823ee84af8d36` | #115 | 到達済み・削除候補 |
| `feat/116-import-usability` | `c88d1da2af3ff18a105b9f44b01bc9813a43c63d` | #119 | 到達済み・削除候補 |
| `feat/117-menu-usability` | `48c906277a87b77b5210262b2841a3e13f8b14f2` | #120 | 到達済み・削除候補 |
| `feat/118-tutorial-final-usability` | `5dab4f0c806777bd3e3c38897fd28f4cd60df3bf` | #121 | 到達済み・削除候補 |
| `fix/41-40-organization-layout` | `44a3552f1e2766366c47730deec850d609d227bc` | #43 | 到達済み・削除候補 |
| `fix/47-35-arrow-readability` | `8cb3ced77f091b4eab65f2b5af286453ab80647b` | #52 | 到達済み・削除候補 |
| `fix/48-linked-organization-layout` | `0f3160510fc9f0eb891dd4b190e953bcbbbb9971` | #49 | 到達済み・削除候補 |
| `fix/55-department-layout` | `837582eee2f0daa6215e0b7bc5e3106bc93a2c9c` | #58 | 到達済み・削除候補 |
| `fix/65-field-labels` | `3bcd22715cc53a30130b5fe58a37f2fff9bbdde6` | #66 | 到達済み・削除候補 |
| `fix/70-72-edit-interaction` | `b582c6979c79330ac9d007b5652e9670a9555065` | #75 | 到達済み・削除候補 |
| `fix/71-73-detail-transfer` | `e3c673234373f31f5546b6840efcb66211b8b7a9` | #74 | 到達済み・削除候補 |
| `fix/81-org-auto-match` | `52a2920b7c143ae52dde86aa62a46c8326f3fa0f` | #82 | 到達済み・削除候補 |
| `fix/111-team-parent-continuity` | `4cee147dd2c57dc6b3f59ed25047e0c691d9c9b8` | #112 | 到達済み・削除候補 |
| `release/0.9.8-validation` | `c005719b70734e09220a111af47855b67d1882f5` | #67 | 到達済み・削除候補 |
| `release/101-v1.0.1` | `a0f382206e9e9af10dbaeffa5585fe37994384da` | #102 | 保全待ち |
| `setup/repo-basics` | `29dab45b178980451a02daf068a4194624b98ebf` | #1 | 保全待ち |
| `test/64-release-verification` | `236449ce8df1ac9e762b19e905fa8922466fcfaa` | #84 | 保全待ち |

## 参照リンク保全

確認した5つの文書はブランチHEADと対応マージコミットのblob SHAが一致。PR #69/#93/#113、Issue #88、#86/#78の3コメント（7399899992、7399900808、7400912338）の計7箇所について、本文のリンクのみをマージコミットSHAに変更した。元の文書・議論内容は保持。

| 旧ブランチ | 恒久参照（マージコミット） |
|---|---|
| feat/68-development-ci | [開発環境](https://github.com/rmatsuoka-jpn/org-transition-maker/blob/7d70f22158f6930e284d4d09de768ae6da390588/docs/chatgpt-development-environment.md) |
| docs/92-readme-introduction | [README](https://github.com/rmatsuoka-jpn/org-transition-maker/blob/521d25311aaee5a255e14d98492eeac16e3b6021/README.md) |
| feat/88-a-csv-next-current | [管理CSV設計](https://github.com/rmatsuoka-jpn/org-transition-maker/blob/e106100112ce79404cdc5be67ae63747cb1f96a9/docs/plans/issue-88-a-csv-next-current.md) |
| docs/78-user-manual | [レビュー](https://github.com/rmatsuoka-jpn/org-transition-maker/blob/d3fcfe448e0952c2371862b983bb3de5ddb1e571/docs/manual/REVIEW_v0.9.8.md)・[Word原本](https://github.com/rmatsuoka-jpn/org-transition-maker/blob/d3fcfe448e0952c2371862b983bb3de5ddb1e571/docs/manual/manual-v100.docx) |

## 次工程

文書整理のみをPRにまとめ、アプリ本体・変換HTML・サンプル・テスト・CI・旧正式配布資産は不変更とする。過去の設計計画は履歴として維持し、現行規則をAGENTS、TESTING、RELEASE、開発環境の先頭で明示する。README・正式マニュアル・CHANGELOGの正式版更新は配布準備時に行う。総合検証の実施計画は#122の次工程で作成し、管理者確認後に実施する。正式公開・タグ／Release変更は未承認。
