import { Events, Interaction } from 'discord.js';
import { client, commands } from '../client';

client.on(Events.InteractionCreate, async (interaction: Interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);

    if (!command) {
        console.error(`ガウッ！ ${interaction.commandName} というコマンドは見つかりませんでした！`);
        return;
    }

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'ガウッ！コマンド実行中にエラーが起きました！修行が足りません！', ephemeral: true });
        } else {
            await interaction.reply({ content: 'ガウッ！コマンド実行中にエラーが起きました！修行が足りません！', ephemeral: true });
        }
    }
});
