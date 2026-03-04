import { Client, GatewayIntentBits, Collection, REST, Routes } from 'discord.js';
import * as joinCmd from './commands/join';
import * as leaveCmd from './commands/leave';
import * as webCmd from './commands/web';

export const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

export const commands = new Collection<string, any>();
commands.set(joinCmd.data.name, joinCmd);
commands.set(leaveCmd.data.name, leaveCmd);
commands.set(webCmd.data.name, webCmd);

const commandsData = [
    joinCmd.data.toJSON(),
    leaveCmd.data.toJSON(),
    webCmd.data.toJSON(),
];

client.once('ready', async () => {
    console.log(`ガウッ！ ${client.user?.tag} としてログインしました！`);

    // 全サーバーにコマンドを登録 (キャッシュの都合で反映に時間がかかる場合があります)
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN!);
    try {
        console.log('スラッシュコマンドの登録を開始します...');
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID!),
            { body: commandsData },
        );
        console.log('スラッシュコマンドの登録が完了しました！');
    } catch (error) {
        console.error('ガウッ！スラッシュコマンドの登録に失敗しました！', error);
    }
});

export async function loginBot() {
    const token = process.env.DISCORD_TOKEN;
    if (!token) {
        console.error('ガウッ！DISCORD_TOKEN が設定されていません！.envファイルを確認してください！');
        process.exit(1);
    }

    try {
        await client.login(token);
    } catch (error) {
        console.error('Discordへのログインに失敗しました！', error);
    }
}
