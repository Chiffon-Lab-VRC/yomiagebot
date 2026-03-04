# 読み上げBot (Yomiagebot) 🐯

ガウッ！Yomiagebot は、Discord用のテキスト読み上げBotです。
Webコンソールが内蔵されており、ブラウザから簡単に各サーバーの設定（話者、速度、ピッチ）を変更できます！
音声合成エンジンには [VOICEVOX ENGINE](https://github.com/VOICEVOX/voicevox_engine) を使用しています。

## ✨ 機能

- 特定テキストチャンネルの投稿を自動で読み上げ
- `/join` `/leave` によるVCへの参加・退出
- Webブラウザから設定を変更できる専用コンソール機能（`/web` コマンドでURL取得）
- サーバー（Guild）ごとに設定（話者・速度・ピッチ）を個別に保存

## 🚀 環境構築 (セットアップ)

### 1. 必要な環境
- Node.js (推奨 v18+)
- 外部の VOICEVOX ENGINE API エンドポイント

### 2. インストール
リポジトリをクローンまたはダウンロードし、依存パッケージをインストールします。

```bash
npm install
```

### 3. 環境変数の設定
`.env.sample` をコピーして `.env` を作成し、各種トークンや設定値を入力します。

```env
DISCORD_TOKEN=あなたのDiscord_Bot_Token
CLIENT_ID=あなたのDiscord_Client_ID
WEB_ADMIN_USER=admin
WEB_ADMIN_PASS=あなたの好きなパスワード
PORT=3000
VOICEVOX_URL=https://voicevox-engine.chiffon-lab.tech
```

### 4. 起動
以下のコマンドで起動します。

**開発用 (ファイル変更時に自動再起動):**
```bash
npm run dev
```

**本番用:**
```bash
npm start
```

## 🎮 使い方

1. DiscordでBotをサーバーに招待します。
2. ボイスチャンネルに参加した状態で、テキストチャンネルで `/join` コマンドを実行します。
3. 読み上げを開始します。（以降、そのチャンネルのチャットが読み上げられます）
4. `/web` コマンドを実行し、表示されたURLに `WEB_ADMIN_USER` と `WEB_ADMIN_PASS` でログイン。
5. 設定コンソールからサーバーIDを入力し、話者や速度の設定を変更して保存します。
6. 終わるときは `/leave` コマンドで退出させます。

---
*Created with ♥ by your trusted Mount Yunyang Senior Disciple! ガウッ！*
