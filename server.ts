import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const app = express();
app.use(express.json({ limit: '35mb' }));

const geminiApiKey = process.env.GEMINI_API_KEY || '';

const ai = new GoogleGenAI({
  apiKey: geminiApiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const COVER_IMAGES = [
  '/assets/images/hero-estudo.jpg',
  '/assets/images/lesson_neural_networks_1794315060413.jpg',
  '/assets/images/lesson_quantum_physics_1794315057377.jpg',
  '/assets/images/lesson_history_rome_1794315059123.jpg',
];

// Endpoint: Gerar aula em áudio estruturada a partir de PDF, texto ou tema
app.post('/api/generate-lesson', async (req, res) => {
  try {
    const {
      topic = '',
      sourceText = '',
      pdfBase64 = '',
      fileName = '',
      format = 'podcast',
      targetAudience = 'Aluno de EAD',
      voiceStyle = 'conversational',
      durationLevel = 'standard',
    } = req.body;

    if (!topic && !sourceText && !pdfBase64) {
      return res.status(400).json({
        error: 'Envie um arquivo PDF, cole o conteúdo ou informe o tema da matéria.',
      });
    }

    const durationGuide =
      durationLevel === 'quick'
        ? 'cerca de 2 a 3 minutos de áudio (direto ao ponto, alta retenção, 8 a 11 falas na transcrição)'
        : durationLevel === 'deep-dive'
        ? 'cerca de 6 a 8 minutos de áudio (explicação aprofundada com exemplos práticos, 16 a 22 falas na transcrição)'
        : 'cerca de 3 a 5 minutos de áudio (equilibrado, envolvente, 11 a 15 falas na transcrição)';

    let formatInstructions = '';
    if (format === 'podcast') {
      formatInstructions = `
Formato: Podcast leve entre dois apresentadores brasileiros:
1. "Lucas" (apresentador curioso e gente boa, faz as perguntas que todo aluno de EAD tem vergonha de perguntar e traz exemplos do cotidiano)
2. "Prof. Bia" (professora descomplicada, traduz o academicês para linguagem simples usando analogias memoráveis do dia a dia)
`;
    } else if (format === 'lecture') {
      formatInstructions = `
Formato: Audiobook / Aula Solo narrada pela "Prof. Bia", em tom acolhedor de conversa com um amigo, usando analogias do cotidiano e zero academicês.
`;
    } else if (format === 'crash-course') {
      formatInstructions = `
Formato: Resumo Express pré-prova narrado por "Gabi", focado no que mais cai, conceitos-chave explicados sem enrolação e macetes fáceis de lembrar.
`;
    } else {
      formatInstructions = `
Formato: Diálogo Socrático entre "Rafa" (estudante curioso) e "Prof. Helena" (mentora), construindo o entendimento passo a passo por meio de perguntas simples e descobertas.
`;
    }

    const styleNote =
      voiceStyle === 'academic'
        ? 'Rigoroso nos conceitos, mas ainda assim claro, acessível e bem estruturado.'
        : voiceStyle === 'storytelling'
        ? 'Em formato de história envolvente, conectando ideias como cenas de um documentário.'
        : 'Conversa leve, bem-humorada, linguagem de gente, com analogias cotidianas (ônibus, café, série, aplicativo).';

    const promptText = `
Você é o criador pedagógico do "Matéria em Dia", especialista em transformar apostilas, slides e PDFs densos da faculdade em aulas leves, fáceis de entender e perfeitas para ouvir como audiobook.

IDIOMA OBRIGATÓRIO: Português do Brasil (pt-BR) natural e fluido.
TEMA / ARQUIVO: "${topic || fileName || 'Material enviado pelo estudante'}"
${sourceText ? `CONTEÚDO DE REFERÊNCIA:\n"""${sourceText.slice(0, 30000)}"""` : ''}
${pdfBase64 ? 'INSTRUÇÃO DO PDF: Leia com atenção o documento PDF anexado e transforme os principais conceitos, definições e exemplos em uma aula completa e fiel ao material.' : ''}
PÚBLICO: ${targetAudience}
DURAÇÃO ALVO: ${durationGuide}
ESTILO DA FALA: ${styleNote}
${formatInstructions}

Retorne APENAS um JSON válido seguindo exatamente o schema solicitado:
1. "title": título atraente e claro da aula (em português).
2. "subtitle": subtítulo curto explicando o que o aluno vai dominar.
3. "category": disciplina ou área (ex: "Administração", "Direito", "Psicologia", "Tecnologia").
4. "estimatedDuration": ex: "4 min de áudio".
5. "summary": resumo acolhedor em 2 frases sem academicês.
6. "speakers": lista dos apresentadores com voiceName ("Puck", "Kore", "Fenrir", "Charon" ou "Zephyr").
7. "chapters": 3 a 4 capítulos cronológicos com timestampStart em segundos (ex: 0, 50, 110, 170), durationEstimate (ex: "1:10") e summary.
8. "transcript": falas naturais, claras e sem marcações estranhas (sem asteriscos ou markdown), cada uma com chapterIndex correspondente e opcionalmente uma "note" com uma dica/analogia rápida.
9. "keyTakeaways": 4 pontos-chave práticos (com analogias quando ajudar).
10. "flashcards": 4 a 6 flashcards frente/verso para revisão rápida pré-prova.
11. "quiz": 3 a 4 questões de múltipla escolha com 4 alternativas, índice da resposta correta e explicação didática.
12. "discussionPrompts": 2 perguntas curtas de reflexão para fixar o conteúdo.
`;

    const contents: any = pdfBase64
      ? {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: pdfBase64,
              },
            },
            { text: promptText },
          ],
        }
      : promptText;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            category: { type: Type.STRING },
            estimatedDuration: { type: Type.STRING },
            summary: { type: Type.STRING },
            speakers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  voiceName: { type: Type.STRING },
                },
                required: ['id', 'name', 'role', 'voiceName'],
              },
            },
            chapters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  timestampStart: { type: Type.NUMBER },
                  durationEstimate: { type: Type.STRING },
                  summary: { type: Type.STRING },
                },
                required: ['id', 'title', 'timestampStart', 'durationEstimate', 'summary'],
              },
            },
            transcript: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  chapterIndex: { type: Type.NUMBER },
                  speaker: { type: Type.STRING },
                  text: { type: Type.STRING },
                  note: { type: Type.STRING },
                },
                required: ['id', 'chapterIndex', 'speaker', 'text'],
              },
            },
            keyTakeaways: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ['title', 'description'],
              },
            },
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  front: { type: Type.STRING },
                  back: { type: Type.STRING },
                  category: { type: Type.STRING },
                },
                required: ['id', 'front', 'back'],
              },
            },
            quiz: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctAnswerIndex: { type: Type.NUMBER },
                  explanation: { type: Type.STRING },
                },
                required: ['id', 'question', 'options', 'correctAnswerIndex', 'explanation'],
              },
            },
            discussionPrompts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'title',
            'subtitle',
            'category',
            'estimatedDuration',
            'summary',
            'speakers',
            'chapters',
            'transcript',
            'keyTakeaways',
            'flashcards',
            'quiz',
          ],
        },
      },
    });

    const lessonData = JSON.parse(response.text || '{}');
    const lessonId = 'lesson-' + Date.now();
    const coverImage = COVER_IMAGES[Math.floor(Math.random() * COVER_IMAGES.length)];

    const lesson = {
      ...lessonData,
      id: lessonId,
      format,
      targetAudience,
      createdAt: new Date().toISOString().split('T')[0],
      coverImage,
    };

    res.json({ success: true, lesson });
  } catch (error: any) {
    console.error('Erro ao gerar aula:', error);
    res.status(500).json({
      error: error.message || 'Não foi possível gerar a aula agora. Tente novamente.',
    });
  }
});

// Endpoint: Sintetizar Áudio Estúdio via Gemini 3.8 TTS
app.post('/api/synthesize-speech', async (req, res) => {
  try {
    const { transcript = [] } = req.body;

    if (!transcript || transcript.length === 0) {
      return res.status(400).json({ error: 'Nenhuma fala enviada para narração.' });
    }

    if (!geminiApiKey) {
      return res.json({
        fallback: true,
        message: 'Usando narração instantânea do navegador.',
      });
    }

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
        contents: [
          {
            role: 'user',
            parts,
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: [
                {
                  speaker: spk1,
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Puck' },
                  },
                },
                {
                  speaker: spk2,
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                  },
                },
              ],
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        return res.json({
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
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        return res.json({
          success: true,
          audioBase64: base64Audio,
          mimeType: 'audio/wav',
        });
      }
    }

    return res.json({
      fallback: true,
      message: 'Usando narração sincronizada do navegador.',
    });
  } catch (error: any) {
    console.warn('Gemini TTS fallback:', error.message);
    return res.json({
      fallback: true,
      message: error.message || 'Usando narração sincronizada do navegador.',
    });
  }
});

// Endpoint: Tutor IA da Matéria
app.post('/api/ask-tutor', async (req, res) => {
  try {
    const { lessonTitle, lessonSummary, transcript = [], question = '' } = req.body;

    if (!question) {
      return res.status(400).json({ error: 'Digite sua dúvida para o tutor.' });
    }

    const contextSnippet = transcript
      .slice(0, 16)
      .map((t: any) => `${t.speaker}: ${t.text}`)
      .join('\n');

    const prompt = `
Você é o Tutor IA do "Matéria em Dia" acompanhando o aluno na aula: "${lessonTitle}".
Resumo da aula: ${lessonSummary}

Trecho da transcrição:
${contextSnippet}

Dúvida do estudante: "${question}"

Responda em português do Brasil, em linguagem leve e sem academicês (2 a 3 parágrafos curtos). Use uma analogia do cotidiano para deixar cristalino e termine com uma dica rápida de memorização para a prova.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
    });

    res.json({
      success: true,
      answer: response.text || 'Não consegui formular uma resposta agora. Tente perguntar de outro jeito!',
    });
  } catch (error: any) {
    console.error('Erro no ask-tutor:', error);
    res.status(500).json({ error: error.message || 'Falha ao consultar o tutor.' });
  }
});

// Garante que qualquer rota /api inexistente devolva JSON e nunca HTML
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Rota de API não encontrada.' });
});

// Middleware global de erro em JSON (ex: PayloadTooLargeError ou JSON inválido)
app.use((err: any, _req: any, res: any, next: any) => {
  if (!err) return next();
  console.error('Erro no servidor Express:', err);
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({
      error: 'O arquivo enviado é grande demais. Envie um PDF com texto ou menor.',
    });
  }
  return res.status(err.status || 500).json({
    error: err.message || 'Erro interno ao processar a solicitação.',
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Matéria em Dia rodando em http://0.0.0.0:${PORT}`);
  });
}

startServer();
