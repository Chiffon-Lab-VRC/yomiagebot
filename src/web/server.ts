import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import path from 'path';
import { db, getGuildSettings, saveGuildSettings, GuildSettings, getAllUserSettings } from '../db/database';
import { getSpeakers } from '../voicevox/api';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.DISCORD_TOKEN || 'yomiagebot_secret_key'; // 代替の秘密鍵（本番は専用を推奨）

// JSONやURLエンコードデータのパース設定
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// 管理者情報
const ADMIN_USER = process.env.WEB_ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.WEB_ADMIN_PASS || 'password';

// ログインAPI
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (username === ADMIN_USER && password === ADMIN_PASS) {
        // トークンの発行 (24時間有効)
        const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '24h' });
        // Cookieにセット (HttpOnlyでJavaScriptからのアクセスを防ぐ)
        res.cookie('token', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 });
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

// 認証ミドルウェア
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = req.cookies.token;
    if (!token) {
        return res.redirect('/login');
    }

    try {
        jwt.verify(token, JWT_SECRET);
        next();
    } catch (error) {
        res.redirect('/login');
    }
};

// API用認証ミドルウェア (リダイレクトせず401を返す)
const requireApiAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    try {
        jwt.verify(token, JWT_SECRET);
        next();
    } catch (error) {
        res.status(401).json({ error: 'Unauthorized' });
    }
};

// ログイン画面
app.get('/login', (req, res) => {
    // 既にログイン済みならダッシュボードへ
    const token = req.cookies.token;
    if (token) {
        try {
            jwt.verify(token, JWT_SECRET);
            return res.redirect('/dashboard');
        } catch (e) {
            // トークンが無効ならそのままログイン画面を表示
        }
    }
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// ダッシュボード画面 (認証必須)
app.get('/dashboard', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ルートアクセス時はダッシュボード(要認証)へリダイレクト
app.get('/', (req, res) => {
    res.redirect('/dashboard');
});

// publicディレクトリの静的ファイル配信 (直接アクセス防止のため認証チェックを挟むか、APIだけ守るか)
// 今回はAPIとHTMLを分離して保護します
app.use('/public', requireAuth, express.static(path.join(__dirname, 'public')));

// ======== 以下、APIエンドポイント (すべて requireApiAuth を適用) ========

// API: すべてのギルド設定を取得
app.get('/api/guilds', requireApiAuth, (req, res) => {
    const stmt = db.prepare('SELECT * FROM guild_settings');
    const rows = stmt.all();
    res.json(rows);
});

// API: 特定のギルドの設定を取得
app.get('/api/settings/:guildId', requireApiAuth, (req, res) => {
    const guildId = req.params.guildId as string;
    const settings = getGuildSettings(guildId);
    res.json(settings);
});

// API: 話者情報の取得
app.get('/api/speakers', requireApiAuth, async (req, res) => {
    const speakers = await getSpeakers();
    res.json(speakers);
});

// API: 設定の更新
app.post('/api/settings/:guildId', requireApiAuth, (req, res) => {
    const guildId = req.params.guildId as string;
    const { voice_speaker_id, voice_speed, voice_pitch } = req.body;

    // 現在の設定を取得して書き換え
    const settings = getGuildSettings(guildId);
    settings.voice_speaker_id = Number(voice_speaker_id);
    settings.voice_speed = Number(voice_speed);
    settings.voice_pitch = Number(voice_pitch);

    saveGuildSettings(settings);

    res.json({ success: true, settings });
});

// ==========================================
// ユーザー別設定 API
// ==========================================

// ユーザー別設定一覧を取得
app.get('/api/usersettings/:guildId', requireApiAuth, (req, res) => {
    const guildId = req.params.guildId as string;
    const users = getAllUserSettings(guildId);
    res.json(users);
});

// ユーザー別設定を保存
app.post('/api/usersettings/:guildId', requireApiAuth, (req, res) => {
    const guildId = req.params.guildId as string;
    const { user_id, voice_speaker_id, voice_speed, voice_pitch } = req.body;

    if (!user_id || !voice_speaker_id) return res.status(400).json({ error: 'Missing parameters' });

    import('../db/database').then(({ saveUserSettings }) => {
        saveUserSettings({
            guild_id: guildId,
            user_id: String(user_id),
            voice_speaker_id: Number(voice_speaker_id),
            voice_speed: Number(voice_speed || 1.0),
            voice_pitch: Number(voice_pitch || 0.0)
        });
        res.json({ success: true });
    });
});

// ユーザー別設定を削除
app.delete('/api/usersettings/:guildId/:userId', requireApiAuth, (req, res) => {
    const guildId = req.params.guildId as string;
    const userId = req.params.userId as string;

    import('../db/database').then(({ deleteUserSettings }) => {
        deleteUserSettings(guildId, userId);
        res.json({ success: true });
    });
});

// ==========================================
// 辞書 API
// ==========================================

// 辞書一覧を取得
app.get('/api/dictionaries/:guildId', requireApiAuth, (req, res) => {
    const guildId = req.params.guildId as string;
    import('../db/database').then(({ getDictionaries }) => {
        const dicts = getDictionaries(guildId);
        res.json(dicts);
    });
});

// 辞書エントリを保存
app.post('/api/dictionaries/:guildId', requireApiAuth, (req, res) => {
    const guildId = req.params.guildId as string;
    const { word, reading } = req.body;

    if (!word || !reading) return res.status(400).json({ error: 'Missing parameters' });

    import('../db/database').then(({ saveDictionary }) => {
        saveDictionary({
            guild_id: guildId,
            word: String(word),
            reading: String(reading)
        });
        res.json({ success: true });
    });
});

// 辞書エントリを削除
app.delete('/api/dictionaries/:guildId/:word', requireApiAuth, (req, res) => {
    const guildId = req.params.guildId as string;
    const word = req.params.word as string;

    import('../db/database').then(({ deleteDictionary }) => {
        deleteDictionary(guildId, word);
        res.json({ success: true });
    });
});

export function startWebServer() {
    app.listen(PORT, () => {
        console.log(`ガウッ！Webコンソールが http://localhost:${PORT} で起動しました！`);
    });
}
