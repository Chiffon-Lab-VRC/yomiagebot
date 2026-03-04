import axios from 'axios';

// 虎威との通信先！（ VOICEVOX ENGINEのエンドポイント ）
const VOICEVOX_URL = process.env.VOICEVOX_URL || 'https://voicevox-engine.chiffon-lab.tech';

export interface Speaker {
    name: string;
    speaker_uuid: string;
    styles: {
        id: number;
        name: string;
    }[];
    version: string;
}

// 話者情報の取得
export async function getSpeakers(): Promise<Speaker[]> {
    try {
        const response = await axios.get(`${VOICEVOX_URL}/speakers`);
        return response.data;
    } catch (error) {
        console.error('ガウッ！音声エンジンの話者リストが取れません！', error);
        return [];
    }
}

// テキストから音声合成用クエリを作成し、即座に音声バイナリ(ArrayBuffer)を取得する
// 今回は高速化のため、audio_query と synthesis を連続して実行します。
export async function synthesizeAudio(text: string, speakerId: number, speedScale: number = 1.0, pitchScale: number = 0.0): Promise<ArrayBuffer | null> {
    try {
        // 1. audio_query を投げる
        const queryRes = await axios.post(`${VOICEVOX_URL}/audio_query`, null, {
            params: {
                text: text,
                speaker: speakerId
            }
        });

        const query = queryRes.data;
        query.speedScale = speedScale;
        query.pitchScale = pitchScale;

        // 2. synthesis を投げて音声データをもらう
        const synthRes = await axios.post(`${VOICEVOX_URL}/synthesis`, query, {
            params: {
                speaker: speakerId
            },
            responseType: 'arraybuffer' // 音声ファイルとして受け取る
        });

        return synthRes.data;

    } catch (error) {
        console.error('ガウッ！音声合成に失敗しました！エーテリアスの妨害かもしれません！', error);
        return null;
    }
}
