T-001 | L0 | 完了 | リポジトリ初期化（git, Next.js + Tailwind v4 雛形, ESLint/Prettier, .gitignore, .env.example）
T-002 | V2 | 完了 | デザイントークン抽出 → docs/design-tokens.md と globals.css @theme
T-003 | L1 | 完了 | 制作物データ works.json / how-i-work.json とプレースホルダ画像
T-004 | L1 | 完了 | ヘッダー + ヒーローセクション
T-005 | L1 | 完了 | Nisoine セクション（写真・アプリ画面・技術タグ）
T-006 | L1 | 完了 | その他の制作物グリッド（WorkCard × 8）
T-007 | L1 | 完了 | HOW I WORK セクション（夜空背景・4カード）
T-008 | L1 | 完了 | フッター + 問い合わせフォーム UI（Turnstile ウィジェット含む）
T-009 | L2 | 完了 | /api/contact Route Handler（zod・Turnstile 検証・Resend 送信）※監査ゲート対象
T-010 | L1 | 完了 | SEO（metadata・OGP・sitemap・robots）
T-011 | L2 | 完了 | GitHub Actions（lint/build/audit）+ OpenNext Cloudflare 設定
T-012 | V2 | 完了 | 全体の視覚突合とレスポンシブ最終調整
T-013 | L2 | 完了 | Cloudflare Pages 接続・環境変数設定・公開確認
T-014 | L1 | 完了 | プライバシーポリシーページ /privacy（監査指摘の対応。Resend 米国・30日保存、Turnstile のアクセス情報）
T-015 | L1 | 完了 | 初回公開後の文言・リンク修正（tagline / はじめるボタン / HOW I WORK 本文と見出し）
T-016 | — | 未着手 | フォーム失敗時に Turnstile をリセット（使用済みトークンによる 403 を防ぐ）
T-017 | L1 | 完了 | Nisoine 写真を横に広げ左右フェード
T-018 | L1 | 完了 | Nisoine の CSS 製スマホを実機モックアップ画像に差し替え（docs/reference/nisoine/phone-mockup.png 待ち）
T-019 | L0 | 完了 | 開発中の Steam ゲームをグリッド先頭に追加（Wan Wan 〇〇〇、伏せ字）
T-020 | L1 | 完了 | 伏せ字カードの演出（〇〇〇を珊瑚色、説明を一部見せる）
T-021 | L0 | 完了 | Orrery（対話式 AI エージェント）をグリッド2枚目に追加
T-022 | L1 | 完了 | リンク未指定の制作物カードはクリックで画像を拡大（ライトボックス）
T-023 | L0 | 完了 | カード button 化で中身が縦中央に寄る不具合（T-022 の回帰）
T-024 | L0 | 完了 | ホームページ運用代行サービスをグリッド3枚目に追加
T-025 | L0 | 完了 | ヒーローのサブ文言から「— 東京から、ていねいに。」を削除
T-026 | L1 | 完了 | AI-Manager をグリッド4枚目に追加し、タイトル押下で GitHub を開く
T-027 | L0 | 完了 | 仮の制作物カード4件を削除
T-028 | L0 | 完了 | Moni-to をグリッド5枚目に追加
T-029 | L2 | 完了 | 依存パッケージの脆弱性対応（next RCE ほか、CI の audit 失敗）
T-030 | L1 | 完了 | ページタイトル変更とヘッダーの「N」ロゴ削除
T-031 | L2 | 完了 | 制作物のローカル編集ツール（tools/admin、pnpm admin）
T-032 | L2 | 完了 | Codex 用ハーネスへの移行と Claude Code 用バックアップ
T-033 | L0 | 完了 | Codex の視覚レビューに GPT-6.1 Terra の max を指定
T-034 | L2 / V2 | 完了 | ネオン配色のポートフォリオと初期表示アニメーション
T-035 | L2 | 完了 | 依存関係の監査指摘を解消してプッシュ
T-036 | L1 | 完了 | FieldSprigの制作物カードを追加
T-037 | L2 | 完了 | ポートフォリオと編集ツールの日本語を推敲
T-038 | L2 / V2 | 完了 | 粒子のポートフォリオと過去版の閲覧（既存の開発依存の監査残件はstate記載）
T-039 | L2 / V2 | 完了 | 丸い粒子とポインター操作
T-040 | L3 / V2 | 完了 | 粒子の輪の慣性と立体波
T-041 | L2 / V2 | 完了 | 作品目次と大判の展示
T-042 | L2 / V2 | 完了 | 立体筐体と作品選択を備えたアーケード版ポートフォリオ
T-043 | L3 / V2 | 完了 | Three.js の立体展示版ポートフォリオ
T-044 | L2 | 完了 | 立体展示の自動開始と案内欄の簡素化
T-045 | L1 | 完了 | AsaSiftをポートフォリオに追加
T-046 | L3 / V2 | 完了 | 灯りのある円環回廊で個人開発作品を巡るHaunted Hall版
T-047 | — | 完了 | Codex と Claude Code のハーネスを共通化し、作業の進め方をメインエージェントに一任する
T-048 | L2 / V2 | 完了 | Astryxを更新して通常版のナビゲーション・作品展示・問い合わせのUIを磨く
