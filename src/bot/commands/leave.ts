import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { getVoiceConnection } from '@discordjs/voice';

export const data = new SlashCommandBuilder()
    .setName('leave')
    .setDescription('ボイスチャンネルから退出します。');

export async function execute(interaction: ChatInputCommandInteraction) {
    const connection = getVoiceConnection(interaction.guildId!);

    if (!connection) {
        return interaction.reply({ content: 'ガウッ！あたしは今どのチャンネルにもいませんよ！', ephemeral: true });
    }

    connection.destroy();
    await interaction.reply('切断しました！今日の修行はここまでですね！お疲れ様でした！');
}
