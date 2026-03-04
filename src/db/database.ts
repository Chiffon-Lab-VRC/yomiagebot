import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// データベースファイルのパスを設定
const dbPath = path.join(process.cwd(), 'data', 'yomiagebot.db');

// dataディレクトリが存在しない場合は作成
const dir = path.dirname(dbPath);
if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
}

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// データベースの初期化
export function initDB() {
    // ギルド（サーバー）ごとの設定を保存するテーブル
    db.exec(`
        CREATE TABLE IF NOT EXISTS guild_settings (
            guild_id TEXT PRIMARY KEY,
            read_channel_id TEXT,
            voice_speaker_id INTEGER DEFAULT 3, -- ずんだもん等、デフォルトの話者ID
            voice_speed REAL DEFAULT 1.0,
            voice_pitch REAL DEFAULT 0.0
        );

        -- ユーザー別の音声設定テーブル
        CREATE TABLE IF NOT EXISTS guild_user_settings (
            guild_id TEXT,
            user_id TEXT,
            voice_speaker_id INTEGER DEFAULT 3,
            voice_speed REAL DEFAULT 1.0,
            voice_pitch REAL DEFAULT 0.0,
            PRIMARY KEY (guild_id, user_id)
        );

        -- 辞書（読みがな置換）テーブル
        CREATE TABLE IF NOT EXISTS dictionaries (
            guild_id TEXT,
            word TEXT,
            reading TEXT,
            PRIMARY KEY (guild_id, word)
        );
    `);
}

export interface GuildSettings {
    guild_id: string;
    read_channel_id: string | null;
    voice_speaker_id: number;
    voice_speed: number;
    voice_pitch: number;
}

// 設定の取得
export function getGuildSettings(guildId: string): GuildSettings {
    const stmt = db.prepare('SELECT * FROM guild_settings WHERE guild_id = ?');
    const row = stmt.get(guildId) as GuildSettings | undefined;

    if (row) {
        return row;
    }

    // 存在しない場合はデフォルト値で作成して返す
    const defaultSettings: GuildSettings = {
        guild_id: guildId,
        read_channel_id: null,
        voice_speaker_id: 3, // デフォルト: 3 (ずんだもん) にしておく例
        voice_speed: 1.0,
        voice_pitch: 0.0
    };

    saveGuildSettings(defaultSettings);
    return defaultSettings;
}

// 設定の保存・更新
export function saveGuildSettings(settings: GuildSettings) {
    const stmt = db.prepare(`
        INSERT INTO guild_settings (guild_id, read_channel_id, voice_speaker_id, voice_speed, voice_pitch)
        VALUES (@guild_id, @read_channel_id, @voice_speaker_id, @voice_speed, @voice_pitch)
        ON CONFLICT(guild_id) DO UPDATE SET
            read_channel_id = excluded.read_channel_id,
            voice_speaker_id = excluded.voice_speaker_id,
            voice_speed = excluded.voice_speed,
            voice_pitch = excluded.voice_pitch
    `);

    stmt.run(settings);
}

// ==========================================
// ユーザー別設定 (User Settings)
// ==========================================
export interface UserSettings {
    guild_id: string;
    user_id: string;
    voice_speaker_id: number;
    voice_speed: number;
    voice_pitch: number;
}

export function getUserSettings(guildId: string, userId: string): UserSettings | undefined {
    const stmt = db.prepare('SELECT * FROM guild_user_settings WHERE guild_id = ? AND user_id = ?');
    return stmt.get(guildId, userId) as UserSettings | undefined;
}

export function getAllUserSettings(guildId: string): UserSettings[] {
    const stmt = db.prepare('SELECT * FROM guild_user_settings WHERE guild_id = ?');
    return stmt.all(guildId) as UserSettings[];
}

export function saveUserSettings(settings: UserSettings) {
    const stmt = db.prepare(`
        INSERT INTO guild_user_settings (guild_id, user_id, voice_speaker_id, voice_speed, voice_pitch)
        VALUES (@guild_id, @user_id, @voice_speaker_id, @voice_speed, @voice_pitch)
        ON CONFLICT(guild_id, user_id) DO UPDATE SET
            voice_speaker_id = excluded.voice_speaker_id,
            voice_speed = excluded.voice_speed,
            voice_pitch = excluded.voice_pitch
    `);
    stmt.run(settings);
}

export function deleteUserSettings(guildId: string, userId: string) {
    const stmt = db.prepare('DELETE FROM guild_user_settings WHERE guild_id = ? AND user_id = ?');
    stmt.run(guildId, userId);
}

// ==========================================
// 辞書機能 (Dictionary)
// ==========================================
export interface DictionaryEntry {
    guild_id: string;
    word: string;
    reading: string;
}

export function getDictionaries(guildId: string): DictionaryEntry[] {
    const stmt = db.prepare('SELECT * FROM dictionaries WHERE guild_id = ?');
    return stmt.all(guildId) as DictionaryEntry[];
}

export function saveDictionary(entry: DictionaryEntry) {
    const stmt = db.prepare(`
        INSERT INTO dictionaries (guild_id, word, reading)
        VALUES (@guild_id, @word, @reading)
        ON CONFLICT(guild_id, word) DO UPDATE SET
            reading = excluded.reading
    `);
    stmt.run(entry);
}

export function deleteDictionary(guildId: string, word: string) {
    const stmt = db.prepare('DELETE FROM dictionaries WHERE guild_id = ? AND word = ?');
    stmt.run(guildId, word);
}
