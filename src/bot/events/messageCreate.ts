import { Events, Message } from 'discord.js';
import { client } from '../client';
import { getVoiceConnection } from '@discordjs/voice';
import { getGuildSettings } from '../../db/database';
import { enqueueText } from '../voice/player';

// Bot自身のプレフィックスコマンドや、URL等は読まないようにする簡単なフィルタリング
function cleanText(text: string): string {
    let clean = text.replace(/https?:\/\/\S+/g, 'URL省略');
    clean = clean.replace(/<@!?\d+>/g, ''); // メンション削除
    clean = clean.replace(/<#\d+>/g, ''); // チャンネルリンク削除
    clean = clean.replace(/<a?:\w+:\d+>/g, ''); // カスタム絵文字削除

    // 長い場合はカット
    if (clean.length > 50) {
        clean = clean.substring(0, 50) + '...以下略';
    }
    return clean;
}

client.on(Events.MessageCreate, async (message: Message) => {
    // Botは無視
    if (message.author.bot) return;
    if (!message.guild) return;

    // VCにBotがいるか確認
    const connection = getVoiceConnection(message.guild.id);
    if (!connection) {
        console.log(`[Debug] VCに参加していません (Guild: ${message.guild.id})`);
        return; // 参加していなければ読まない
    }

    // 設定を取得
    const settings = getGuildSettings(message.guild.id);

    // 読み上げ対象のチャンネルが固定されている場合
    if (settings.read_channel_id && settings.read_channel_id !== message.channel.id) {
        console.log(`[Debug] 読み上げ対象外のチャンネルです (Channel: ${message.channel.id})`);
        return;
    }

    const textToRead = cleanText(message.content);
    if (!textToRead.trim()) {
        console.log(`[Debug] 読み上げるテキストが空です`);
        return; // 空なら読まない
    }

    console.log(`[Debug] 読み上げキューに追加します: ${textToRead} (User: ${message.author.id})`);
    // キューに追加して再生開始
    enqueueText(message.guild.id, textToRead, message.author.id);
});
