import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
    .setName('web')
    .setDescription('読み上げ設定用のWebコンソールのURLを表示します。');

export async function execute(interaction: ChatInputCommandInteraction) {
    // 実際の運用では環境変数等でホスト名を持たせるのが理想ですが、今は仮でlocalhostとして表示します
    // もしくは ngrok等のURLなど。
    const port = process.env.PORT || 3000;
    const adminUser = process.env.WEB_ADMIN_USER || 'admin';
    const serverId = interaction.guildId;

    // このURLは自分だけに表示される（ephemeral）
    const msg = `ガウッ！Webコンソールの設定画面はこちらです！
URL: http://localhost:${port}/
ID: \`${adminUser}\`
パスワード: \`設定したパスワード\`

設定画面でこのサーバーID \`${serverId}\` を入力して設定を変更してくださいね！`;

    await interaction.reply({ content: msg, ephemeral: true });
}
