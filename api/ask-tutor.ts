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

const STOPWORDS = new Set([
  'para', 'como', 'qual', 'quais', 'sobre', 'essa', 'esse', 'isso', 'esta', 'este',
  'pelo', 'pela', 'mais', 'menos', 'muito', 'pode', 'fazer', 'porque', 'quando',
  'onde', 'quem', 'aqui', 'voce', 'aula', 'materia', 'explica', 'explique', 'duvida',
]);

function tokenize(text: string): string[] {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
}

function buildLocalTutorAnswer(
  lessonTitle: string,
  lessonSummary: string,
  transcript: Array<{ speaker?: string; text?: string }>,
  question: string
): string {
  const keywords = tokenize(question);

  const scored = transcript
    .filter((t) => t && typeof t.text === 'string' && t.text.trim().length > 20)
    .map((t) => {
      const normalizedLine = String(t.text)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      const score = keywords.reduce((acc, kw) => (normalizedLine.includes(kw) ? acc + 1 : acc), 0);
      return { text: String(t.text).trim(), score };
    })
    .sort((a, b) => b.score - a.score);

  const bestMatches = scored.filter((item) => item.score > 0).slice(0, 2);
  const fallbackExcerpt = scored.slice(0, 2).map((item) => item.text);
  const selected = bestMatches.length > 0 ? bestMatches.map((m) => m.text) : fallbackExcerpt;

  const mainExplanation =
    selected.length > 0
      ? selected.join(' ')
      : lessonSummary || `Esta aula organiza os conceitos essenciais de "${lessonTitle}".`;

  return (
    `Sobre a sua dúvida em "${lessonTitle || 'esta aula'}": ${mainExplanation}\n\n` +
    `Para fixar sem decorar: pense nesse ponto como um mapa de causa e efeito — identifique primeiro o problema que o conceito resolve e depois conecte a um exemplo concreto da sua rotina.\n\n` +
    `Dica rápida para a prova: tente resumir essa resposta em uma frase curta com as suas próprias palavras e revise nos flashcards logo em seguida.`
  );
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const { lessonTitle = '', lessonSummary = '', transcript = [], question = '' } = getBody(req);

  if (!question) {
    return res.status(400).json({ error: 'Digite sua dúvida para o tutor.' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const hasValidKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

  if (!hasValidKey) {
    return res.status(200).json({
      success: true,
      isFallback: true,
      answer: buildLocalTutorAnswer(lessonTitle, lessonSummary, transcript, question),
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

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

    let response: any;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
      });
    } catch {
      response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
    }

    return res.status(200).json({
      success: true,
      isFallback: false,
      answer: response.text || buildLocalTutorAnswer(lessonTitle, lessonSummary, transcript, question),
    });
  } catch (error: any) {
    console.warn('Fallback local ativado em /api/ask-tutor:', error?.message || error);
    return res.status(200).json({
      success: true,
      isFallback: true,
      answer: buildLocalTutorAnswer(lessonTitle, lessonSummary, transcript, question),
    });
  }
}
