# architecture.md — 構成と技術選定

## 技術選定
| 領域 | 選定 | 理由 |
|---|---|---|
| フレームワーク | Next.js (App Router) | ユーザー指定。フォームAPIを Route Handler で同居させられる |
| スタイル | Tailwind CSS v4 / Astryx | ボタン・アイコン・入力欄を専用テーマで統一する |
| フォント | next/font（Geist）/ 日本語の端末標準ゴシック | 欧文をself-host、日本語はHiragino / Yu Gothic / Meiryoで表示し、分割フォント読込を省く |
| ホスティング | Cloudflare Pages + @opennextjs/cloudflare | Nisoine と同じ管理画面。無料枠。Route Handler が Workers 上で動く |
| メール送信 | Resend | 無料 3,000通/月。API が単純。送信内容を保存しない |
| スパム対策 | Cloudflare Turnstile | 無料。同一プラットフォームで完結 |
| Lint/Format | ESLint + Prettier | Next.js 標準構成に従う |
| CI | GitHub Actions | lint と build のみ。デプロイは Cloudflare の Git 連携に任せる |
| パッケージ管理 | pnpm | ロックファイルの差分が読みやすい |

## ディレクトリ方針
```
src/
  app/
    layout.tsx            # フォント読込・メタデータ
    page.tsx              # セクションを順に並べるだけ。ロジックを持たない
    api/contact/route.ts  # フォーム受信 → Turnstile 検証 → Resend 送信
  components/
    sections/             # Hero, Nisoine, Works, HowIWork, Footer
    ui/                   # Button、WorkGallery、Lightbox などの表示部品
  data/
    works.json            # 制作物データ。素材差し替えはここだけ触る
    how-i-work.json       # HOW I WORK の4項目
  lib/
    contact-schema.ts     # フォーム入力の zod スキーマ（クライアント・サーバー共用）
public/
  images/works/           # 制作物のサムネイル（初回はプレースホルダ）
docs/
  design-tokens.md        # 参照と実装で使うデザイントークン（80行以内）
  reference/              # 参照画像
```

## デザイントークンの扱い
- `docs/design-tokens.md` を唯一の出典とし、`src/app/globals.css` の `@theme` に転記する
- コンポーネントはトークン（Tailwind クラス）のみ使い、生の px / 色コードをハードコードしない
- 外観が受入条件の場合は、参照の配色や余白をデザイントークンに整理してから実装する

## 表示と粒子
- Astryx の `src/theme/portfolioTheme.ts` に配色・フォント・角丸・フォーカスを定義。ThemeProvider は dark に固定する。Tailwind の初期化がボタンと入力欄を上書きしないよう、`globals.css` 冒頭で base の後に astryx-base、astryx-theme の順でレイヤーを宣言する。
- テーマ更新後は `pnpm dlx @astryxdesign/cli@0.7.23 theme build src/theme/portfolioTheme.ts --out src/theme/portfolio.css` を実行し、生成したJS/CSS/型定義もコミットする。ビルド後に `pnpm dlx @astryxdesign/cli@0.7.23 doctor --built .next/static` で配信CSSを確認できる。
- 欧文は `next/font/local` で Geist を配信し、日本語は端末標準ゴシックで表示する。
- ヒーローは最初に `public/images/particle-orbit.webp` を表示する。画面に入ると同じ配置の点群をWebGLで一括描画する。GPUコンテキストを使えない場合や描画中に失った場合は、用意した光点の画像をCanvas 2Dで描く。
- 動きはブラウザの画面更新に同期し、慣性・減衰は経過秒で計算する。手動停止、画面外、非表示タブでは連続描画を止める。動きを減らす設定では静止画を表示する。
- タップ位置の手前の粒から、輪の周方向と管の断面方向に沿った距離で波の到達時刻を求める。到達した粒は表面の法線方向に変位する。ドラッグは接点近傍から追従し、離したときの角速度を引き継ぐ。
- タッチの縦方向はページスクロールに使う。キーボードからも波と回転を操作できる。
- 共有画像は同じ粒子の静止画を使った `src/app/opengraph-image.png`。色と寸法の根拠は `docs/design-tokens.md` に記録する。

## 作品の展示
- Nisoineの紹介に続き、`WorkGallery` が `works.json` の掲載順で目次と展示を生成する。全作品の説明とリンクは初期HTMLに含める。
- 横スクロールが止まる位置をCSSで作品ごとに設定し、表示位置から目次と前後ボタンを同期する。各作品は `#project-<slug>` で直接開ける。
- 画像は拡大画面で全体表示と2倍表示を切り替えられる。JavaScript無効時は画像リンクで原本を開く。

## バージョン一覧
- 通常版の展示メニューと `/versions` は `src/data/exhibitions.ts` から回廊版 `/hall`、3D展示版 `/3d`、アーケード版 `/arcade` を表示する。`/versions` では保存済みの `/editions/classic`、`/editions/neon` を別の段に並べる。
- 回廊は `HallExperience` が鑑賞中の作品、一覧の検索と復帰位置を管理する。`createHallScene` はカメラと額の選択を担当。額に寄った状態で前後に進むと、同じ壁の近い額を優先する。保存するのは端末内の作品IDだけ。
- 回廊の壁・床・額の質感は初期化時にCanvasで描き、Three.jsのメッシュ間で共有する。シーンの見た目を変えたら、動きを減らす設定で静止したCanvasを1440×900と390×844で取得し、`public/images/hall/gallery.webp` と `gallery-portrait.webp` を更新する。
- 回廊は額ごとに照明と銘板を含む球を持ち、視野と内壁への接線から描画対象を絞る。表示対象が変わった時だけ行列を詰め直し、クリック判定でも同じ並びを使う。不透明面は作品から額、壁の順に描く。真鍮の縁と落ち影は中央を抜いた長方形で描き、斜めから見ても隙間ができないようにする。
- 壁・巾木・床は内壁に遮られない円弧だけを描く。円周の継ぎ目でも描画範囲が連続するよう、インデックスを2周分用意する。額の土台と照明の色は頂点に持たせてまとめて描画する。
- 照明を描き込んだ壁と床はCanvasの表示色で補間し、霧の前の色変換を省く。画像の補間色にわずかな差が出るため、作品や額縁の色処理はThree.js標準のまま使う。Three.jsを更新したら同じ視点の画像を比較する。
- 描画解像度は端末のピクセル比を最大2倍まで使い、移動中も維持する。初期化時に描画領域が横長で高さ1440px以上なら、ポスターを544×732から816×1098に拡大して生成する。元の写真と切り抜き範囲は共通。
- アーケード版の作品選択は通常版と同じ `featured.json` と `works.json` を参照する。問い合わせは通常版の `/#contact` へ案内する。
- `public/editions` のHTMLとCSSはクラシック版（456d740）とネオン版（0113f86）のホームを静的に保存したもの。写真と拡大画像も各コミットのデータから取り出し、同じ内容の画像を共有する。
- 過去版のページ内リンクと画像拡大は独立して動く。問い合わせは最新版へ案内する。作品編集ツールの変更は現行ページに反映する。

## フォームの境界
Astryx の TextInput、TextArea と FieldStatus で入力値と検証結果を対応付け、送信中は Button の読み込み状態を使う。必須表示と送信中の読み上げは日本語に設定する。

```
ブラウザ ──POST /api/contact──▶ Route Handler
                                 ├─ zod で入力検証
                                 ├─ Turnstile トークンを Cloudflare に検証
                                 ├─ Resend で自分宛にメール送信
                                 └─ 自サーバーでは保存しない（Resend 側では最大30日保持） 200/4xx を返す
```
- 状態を持たない。DB・KV は使わない
- レート制限は Turnstile に委ね、初回は独自実装しない

## 環境変数
| 変数 | 用途 | 置き場所 |
|---|---|---|
| `RESEND_API_KEY` | メール送信 | Cloudflare Pages の Secret |
| `CONTACT_TO_EMAIL` | 送信先（自分） | Cloudflare Pages の環境変数 |
| `TURNSTILE_SECRET_KEY` | Turnstile サーバー検証 | Cloudflare Pages の Secret |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile ウィジェット | 公開可 |
- ローカルは `.env.local`（git 管理外）。`.env.example` にキー名のみ置く

## デプロイ手順
1. GitHub リポジトリ（dev-portfolio）を Cloudflare Workers/Pages の Git 連携に接続（main ブランチ）
2. ビルドコマンド: `pnpm install --frozen-lockfile && pnpm exec opennextjs-cloudflare build`
3. 環境変数を上表のとおり設定
4. 独自ドメインを割り当て（任意）
5. ローカル確認は `pnpm preview`（build + wrangler preview）、本番デプロイは `pnpm deploy`（T-013 で実施）
6. ローカル Windows では OpenNext ビルドが symlink の権限で失敗する（開発者モード有効化または WSL で回避）。検証は CI と Cloudflare 側のビルドで行う

## 状態管理
- フォーム、画像拡大、粒子の再生状態は各コンポーネントで管理する。

## 対応環境
- モダンブラウザ最新2バージョン（Chrome / Safari / Firefox / Edge）。IE 非対応
- ブレークポイントはトークン文書で確定（想定: sm 640 / md 768 / lg 1024 / xl 1280）

## ローカル編集ツール（tools/admin）
- 作品一覧（works.json と public/images/works/）を GUI で編集するローカル専用ツール。`pnpm admin` で起動
- Next.js アプリとは独立した Node 標準モジュールのみのサーバー。本番ビルド・デプロイに一切含めない
- 127.0.0.1 のみで待ち受け。起動ごとのランダムトークンと Host / Origin 検証で他サイトからの操作を拒否
- 画像の切り抜き・縮小はブラウザの canvas で行い、サーバーは JPEG を書き込むだけ（sharp 等の追加依存なし）
- 「公開」は works.json と public/images/works/ だけを commit して main に push（Cloudflare が自動デプロイ）
