import { GoogleGenAI } from '@google/genai';

function getBody(req: any) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  try {
    const { transcript = [] } = getBody(req);

    if (!transcript || transcript.length === 0) {
      return res.status(400).json({ error: 'Nenhuma fala enviada para narração.' });
    }

    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      return res.status(200).json({
        fallback: true,
        message: 'Usando narração instantânea do navegador.',
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const uniqueSpeakers = Array.from(new Set(transcript.map((t: any) => t.speaker)));

    if (uniqueSpeakers.length >= 2) {
      const spk1 = String(uniqueSpeakers[0]);
      const spk2 = String(uniqueSpeakers[1]);

      const parts = transcript.slice(0, 16).map((item: any) => {
        const isSpk1 = item.speaker === spk1;
        return {
          text: `${item.speaker}: ${item.text}`,
          speechMetadata: {
            speaker: item.speaker,
            style: isSpk1
              ? 'Apresentador brasileiro animado e curioso falando português do Brasil natural'
              : 'Professora brasileira acolhedora e didática falando português do Brasil natural',
          },
        };
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [{ role: 'user', parts }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: [
                {
                  speaker: spk1,
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } },
                },
                {
                  speaker: spk2,
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                },
              ],
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        return res.status(200).json({
          success: true,
          audioBase64: base64Audio,
          mimeType: 'audio/wav',
        });
      }
    } else {
      const fullText = transcript
        .slice(0, 16)
        .map((t: any) => t.text)
        .join(' ');

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: fullText,
                speechMetadata: {
                  style: 'Narradora de audiobook educacional brasileira, voz calma, acolhedora e muito clara em português do Brasil',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        return res.status(200).json({
          success: true,
          audioBase64: base64Audio,
          mimeType: 'audio/wav',
        });
      }
    }

    return res.status(200).json({
      fallback: true,
      message: 'Usando narração sincronizada do navegador.',
    });
  } catch (error: any) {
    console.warn('Gemini TTS fallback (Vercel):', error.message);
    return res.status(200).json({
      fallback: true,
      message: error.message || 'Usando narração sincronizada do navegador.',
    });
  }
}
