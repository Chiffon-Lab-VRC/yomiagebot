import { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, getVoiceConnection, VoiceConnectionStatus } from '@discordjs/voice';
import { GuildMember, VoiceBasedChannel } from 'discord.js';
import { synthesizeAudio } from '../../voicevox/api';
import { getGuildSettings } from '../../db/database';
import { Readable } from 'stream';

// サーバー(Guild)ごとの読み上げキューを管理
interface QueueItem {
    text: string;
    userId: string;
}
const queues = new Map<string, QueueItem[]>();
// サーバー(Guild)ごとのAudioPlayerを管理
const players = new Map<string, ReturnType<typeof createAudioPlayer>>();
const isPlaying = new Map<string, boolean>();

export function enqueueText(guildId: string, text: string, userId: string) {
    if (!queues.has(guildId)) {
        queues.set(guildId, []);
    }
    const arr = queues.get(guildId);
    arr?.push({ text, userId });

    // 現在再生中でなければ、再生開始
    if (!isPlaying.get(guildId)) {
        playNext(guildId);
    }
}

async function playNext(guildId: string) {
    const queue = queues.get(guildId);
    if (!queue || queue.length === 0) {
        isPlaying.set(guildId, false);
        return;
    }

    const item = queue.shift();
    if (!item) return playNext(guildId);

    const connection = getVoiceConnection(guildId);
    if (!connection || connection.state.status === VoiceConnectionStatus.Destroyed) {
        isPlaying.set(guildId, false);
        return;
    }

    // 接続がReadyになるまで待つ (最大20秒)
    const { entersState } = await import('@discordjs/voice');
    try {
        await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    } catch (error) {
        console.error(`[Debug] [Voice: ${guildId}] 接続が準備できませんでした。`, error);
        isPlaying.set(guildId, false);
        return;
    }

    isPlaying.set(guildId, true);

    // 1. 辞書置換の適用
    let processedText = item.text;
    const { getDictionaries } = await import('../../db/database');
    const dicts = getDictionaries(guildId);
    for (const d of dicts) {
        // 単純な文字列置換 (正規表現エスケープなしの簡易版)
        const regex = new RegExp(d.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
        processedText = processedText.replace(regex, d.reading);
    }

    // 2. 設定の取得 (ユーザー別設定を優先)
    const { getGuildSettings, getUserSettings } = await import('../../db/database');
    const guildSettings = getGuildSettings(guildId);
    const userSettings = getUserSettings(guildId, item.userId);

    const speakerId = userSettings?.voice_speaker_id ?? guildSettings.voice_speaker_id;
    const speed = userSettings?.voice_speed ?? guildSettings.voice_speed;
    const pitch = userSettings?.voice_pitch ?? guildSettings.voice_pitch;

    // 音声を合成
    const buffer = await synthesizeAudio(processedText, speakerId, speed, pitch);
    if (!buffer) {
        // エラーなら次へ
        return playNext(guildId);
    }

    console.log(`[Debug] 音声データのサイズ: ${buffer.byteLength} bytes`);

    // AudioResourceを作成 (一時ファイルとして保存してから再生する)
    const { writeFileSync, unlink } = await import('fs');
    const { tmpdir } = await import('os');
    const { join } = await import('path');

    const tmpFilePath = join(tmpdir(), `yomiage_${Date.now()}_${guildId}.wav`);
    writeFileSync(tmpFilePath, Buffer.from(buffer));
    console.log(`[Debug] 音声データを一時ファイルに保存しました: ${tmpFilePath}`);

    // inlineVolume属性をつけることで、FFmpegのパージング処理が強制的に入り、
    // 音が鳴らない不具合が解消するケースがあります。
    const resource = createAudioResource(tmpFilePath, { inlineVolume: true });
    resource.volume?.setVolume(1.0);

    // プレイヤーがなければ作成
    if (!players.has(guildId)) {
        const player = createAudioPlayer();
        player.on(AudioPlayerStatus.Playing, () => {
            console.log(`[Debug] [Guild: ${guildId}] プレイヤーがPlayingになりました`);
        });
        player.on(AudioPlayerStatus.Idle, () => {
            console.log(`[Debug] [Guild: ${guildId}] プレイヤーがIdleになりました`);

            // 一時ファイルの削除処理 (ここでは簡易的に削除を試みる)
            // 実際は再生しているファイル名を状態管理して削除するのが望ましいですが、
            // 今回はデバッグのため、次の曲へ行く前に削除は行わず残すか、適宜クリーンアップします。

            playNext(guildId);
        });
        player.on('error', error => {
            console.error('ガウッ！音声再生中にエラー発生:', error.message);
            playNext(guildId);
        });
        players.set(guildId, player);
        connection.subscribe(player);
    }

    const player = players.get(guildId);
    console.log(`[Debug] 再生を開始します: ${processedText}`);
    player?.play(resource);
}
