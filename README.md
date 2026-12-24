# なりきりとびだすえほん

自分で描いたキャラクターが主人公になる、飛び出す絵本の PWA です。要件は [docs/requirements.md](docs/requirements.md) にあります。

- 童話: 桃太郎・花咲かじいさん（各10ページ）
- 立体表示: Three.js（左右に開く飛び出す絵本。各ページの奥に背景の壁、手前に人物が立つ。めくると約1秒で紙が立ち上がる）
- 読み上げ: [chibi-tts](https://github.com/simulacra-inc/chibi-tts) を [chibi-runtime](https://github.com/simulacra-inc/chibi-runtime) でブラウザ内実行（声: やまと / みお）
- UI: Material Web + Material 3 Expressive 風のスタイル（基調色は朱色）
- 保存: 描いたキャラと名前は IndexedDB に最新1件だけ

## 公開のしくみ

`main` に push すると GitHub Actions（`.github/workflows/deploy.yml`）が動き、GitHub Pages に公開します。

1. `npm ci`
2. `npm run models` — chibi-tts と chibi-yomi のブラウザ用ファイル（GGUF）を Hugging Face からダウンロードし、`public/models/` に置く。版とハッシュは chibi-runtime のカタログで固定され、照合してから使う。リポジトリには入れない
3. `npm run build` — Vite でビルド
4. `dist/` を Pages に公開

リポジトリの Settings → Pages → Build and deployment の Source は「GitHub Actions」にしてください。

## 手元で動かす

```sh
npm ci
npm run models   # 読み上げを試すとき（Hugging Face に届く環境で）
npm run dev
```

## 絵の差し替え

今は仮の絵（コードで描いた絵）で動いています。本番の絵は次の手順で差し替えられます。

- 登場人物・小物: 透明背景の PNG を `public/art/<id>.png` に置く（白フチの切り抜きは自動）
- 背景: 横2:1 の PNG を `public/art/bg-<背景名>.png` に置く（左半分が左ページ、右半分が右ページの壁になる。2:1より縦長なら下寄りで切り取る）
- 置いた id を `src/art/manifest.ts` の `realArt` に追加する

id の一覧は `src/art/placeholder.ts` の `LABELS`、背景名は `src/stories/types.ts` の `Background` にあります。

## 文章

各ページの文章は `src/stories/momotaro.ts` と `src/stories/hanasaka.ts` にあります。`{name}` が主人公の名前に置き換わり、読み上げではひらがなの読みが使われます。

### 今入っている本番の絵

`public/art/` の WebP は、アセットシート2枚（桃太郎・花咲かじいさん）から切り出したものです。人物の下の白い台座は「のりしろ」として、ページの上に折って貼られた形で表示されます。桃太郎シートの背景（おじいさんの家、鬼ヶ島）は、下ののりしろを外して壁にしています。
