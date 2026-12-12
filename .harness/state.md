# 現在地
更新: 2026-12-13

## 進行中
なし

## 直前に完了
T-051 回廊の壁・床・額装の処理を軽量化。高精細版比でSwiftShaderの移動時FPSが約32〜33%向上。RTX 4070のChromeでは約200fpsを維持。

## 次にやる
T-016 フォーム失敗時に Turnstile をリセット。

## 依存監査
2026-12-13 の監査で本番依存の指摘は0件。high・critical は0件。開発依存に moderate 5件・low 1件。

## メモ
- `/hall` はアーチと灯りの映る床を備えた円環回廊。作品一覧・検索・端末内の保存リストがある。T-049の表示確認は192条件。T-051は操作36項目に合格、モバイルLighthouse性能95、アクセシビリティ100、CLS 0.0066。
- T-051は内壁に遮られる円弧を除外し、照明と金具をまとめて描く。壁と床の色補間には微差がある。4Kの正面の2作品で中央領域の画素が一致。比較条件と結果は .harness/archive/tasks/T-051.md、docs/reference/shots/t051-*。
- T-050は移動中の三角形数を約52〜55%削減。初期化時に高さ1440px以上の横画面ならポスターを各辺1.5倍で作る。初回描画とメモリの負担は増える。計測条件・4K比較画像は .harness/archive/tasks/T-050.md と docs/reference/shots/t050-*。
- `/3d` はページを開くと自動で回転する。動きを減らす設定では静止し、案内欄には「作品一覧へ」だけを表示する。自動開始版のモバイルLighthouseは性能91・アクセシビリティ100・CLS 0。
- `/3d` は Three.js の観測機に作品を展示する。入口は通常版のヘッダーと `/versions`。作品パネルを選び、手前でもう一度押すと作品の詳細へ移動する。初期表示は実シーンの静止画。作品情報は静的HTMLでも閲覧できる。
- T-043 は Chromium・WebKit の8条件35項目と320〜1440pxの19幅を確認。モバイルLighthouseは標準Chrome 158で性能94、アクセシビリティ100、CLS 0。計測環境による差と内訳は T-043 に記録。
- /arcade は通常版と同じNisoine・作品JSONを使い、カートリッジを選んで詳細を表示する。コイン投入、立体コイン、浮遊、手動停止、動きを減らす設定に対応。通常版のヘッダーと /versions に入口がある。
- T-042 はChromium・WebKitでPCとスマホを確認。320〜1920pxで横はみ出し0。モバイルLighthouse性能93・アクセシビリティ100・CLS 0。画面画像と検証記録は docs/reference/shots/t042-*。
- T-038 の参照は Refero に掲載された Dala。リンクと配色は docs/design-tokens.md。粒子は src/components/particles、初期画像は public/images/particle-orbit.webp。
- T-039 は翡翠・薄紫・桃色の丸い粒子。クリック・タップで波、ドラッグで回転。画面上の操作案内は省き、読み上げに対応。検証記録は docs/reference/shots/t039-gestures.json、t039-layout.json、t039-lighthouse-final.json。
- T-040 はWebGLで点群を一括描画し、使用不可時は2Dに切り替える。輪の前後に伝わる波と接点からの回転追従、リリース後の慣性に対応。タッチ条件での変更前後の実測は docs/reference/shots/t040-{before,after}-bench.json。
- /versions にクラシック版（456d740）・ネオン版（0113f86）を保存。個別のHTML・CSSと画像は public/editions にあり、制作物データの編集から独立している。
- トップの粒子は停止・再開に対応。画面外・非表示タブでは描画を停止し、動きを減らす設定とJavaScript無効時は静止画を表示する。
- T-038 の証跡は docs/reference/shots/t038-checks.json、t038-hero-*.png、t038-page-*.png、t038-lighthouse-final.json。320〜1440pxで横はみ出し0、Lighthouseモバイル性能92・アクセシビリティ100・CLS 0。
- Nisoineと7件の作品を掲載。末尾のAsaSiftは毎朝のニュースをDiscordに配信する。制作物は pnpm admin で編集し、ツールの「公開」は未pushコミットもまとめてpushする。
- 作品一覧は /#works-all、各作品は /#project-<slug>。目次と横スワイプ、大判の実画像、2倍表示に対応。
- 既存の公開URLは https://dev-portfolio.sarada7739.workers.dev 。GitHub sarada7739/dev-portfolio の main push で自動デプロイする。
- 通常版のヘッダーから回廊・3D・アーケードへ移動できる。展示リンクは src/data/exhibitions.ts で /versions と共有。通常版のモバイルLighthouseは性能99・アクセシビリティ100・CLS 0。画像と検証結果は docs/reference/shots/t048-*。
- 現行サイトはAstryx 0.7.23のButton・IconButton・入力欄と専用テーマを使用。日本語は端末標準、欧文は自前配信のGeist。テーマの再生成手順は docs/architecture.md。
- フォームはcompact Turnstileを近接・フォーカス時に読み込み、検証スキーマを送信時に読み込む。模擬送信を確認し、実メール送信は未検証。
- Runtime に RESEND_API_KEY / CONTACT_TO_EMAIL / TURNSTILE_SECRET_KEY、Builds に NEXT_PUBLIC_TURNSTILE_SITE_KEY。Resend送信元は onboarding@resend.dev。
- WindowsでのOpenNextビルドにはsymlink権限の制約がある。Cloudflare向けビルドはCIで検証する。
- Codex と Claude Code の共通指示は AGENTS.md。Claude Code は CLAUDE.md から読み込む。作業状態と決定は .harness/ に記録する。

## バックログ候補
- site.jsonの仮メールとSNS、編集ツールのURLトークン消去・画像パス・予約名slugを確認する。
- Netlify移行、独自ドメイン、Resendドメイン認証はユーザー検討中。
