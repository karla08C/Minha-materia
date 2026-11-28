import { GoogleGenAI, Type } from '@google/genai';

const COVER_IMAGES = [
  '/assets/images/hero-estudo.jpg',
  '/assets/images/lesson_neural_networks_1794315060413.jpg',
  '/assets/images/lesson_quantum_physics_1794315057377.jpg',
  '/assets/images/lesson_history_rome_1794315059123.jpg',
];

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
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      return res.status(500).json({
        error: 'Configure a variável GEMINI_API_KEY nas configurações do projeto na Vercel.',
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

    const {
      topic = '',
      sourceText = '',
      pdfBase64 = '',
      fileName = '',
      format = 'podcast',
      targetAudience = 'Aluno de EAD',
      voiceStyle = 'conversational',
      durationLevel = 'standard',
    } = getBody(req);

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
${sourceText ? `CONTEÚDO DE REFERÊNCIA:\n"""${String(sourceText).slice(0, 30000)}"""` : ''}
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

    return res.status(200).json({ success: true, lesson });
  } catch (error: any) {
    console.error('Erro ao gerar aula na Vercel:', error);
    return res.status(500).json({
      error: error.message || 'Não foi possível gerar a aula agora. Tente novamente.',
    });
  }
}
