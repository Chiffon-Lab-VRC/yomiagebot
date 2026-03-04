import dotenv from 'dotenv';
dotenv.config();

import { initDB } from './db/database';
import { startWebServer } from './web/server';
import { loginBot } from './bot/client';
import './bot/events/messageCreate'; // イベントハンドラの読み込み (後で実装)
import './bot/events/interactionCreate'; // イベントハンドラの読み込み (後で実装)

async function main() {
    console.log('ガウッ！システムを起動します！');

    // 1. データベースの初期化
    initDB();
    console.log('データベースの初期化完了！');

    // 2. Webサーバー（設定コンソール）の起動
    startWebServer();

    // 3. Discord Botのログイン
    await loginBot();
}

main().catch(console.error);
