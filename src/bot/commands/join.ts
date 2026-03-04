import { ChatInputCommandInteraction, SlashCommandBuilder, VoiceChannel } from 'discord.js';
import { joinVoiceChannel } from '@discordjs/voice';

export const data = new SlashCommandBuilder()
    .setName('join')
    .setDescription('ボイスチャンネルに参加して読み上げを開始します！ガウッ！');

export async function execute(interaction: ChatInputCommandInteraction) {
    const member = interaction.member as any;
    const voiceChannel = member.voice?.channel as VoiceChannel;

    if (!voiceChannel) {
        return interaction.reply({ content: 'ガウッ！先にお弟子ちゃんがボイスチャンネルに入ってください！', ephemeral: true });
    }

    const connection = joinVoiceChannel({
        channelId: voiceChannel.id,
        guildId: interaction.guildId!,
        adapterCreator: interaction.guild!.voiceAdapterCreator,
        selfDeaf: true,
        selfMute: false,
    });

    // 接続状態の細かなログ出力を追加
    connection.on('stateChange', (oldState, newState) => {
        console.log(`[Debug] [Voice: ${interaction.guildId}] State: ${oldState.status} -> ${newState.status}`);
    });
    connection.on('error', error => {
        console.error(`[Debug] [VoiceError: ${interaction.guildId}]`, error);
    });

    await interaction.reply(`接続しました！ \`${voiceChannel.name}\` で読み上げ修行を開始します！`);
}
