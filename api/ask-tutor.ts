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
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      return res.status(500).json({
        error: 'Configure a variável GEMINI_API_KEY nas configurações do projeto na Vercel.',
      });
    }

    const { lessonTitle, lessonSummary, transcript = [], question = '' } = getBody(req);

    if (!question) {
      return res.status(400).json({ error: 'Digite sua dúvida para o tutor.' });
    }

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

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
    });

    return res.status(200).json({
      success: true,
      answer: response.text || 'Não consegui formular uma resposta agora. Tente perguntar de outro jeito!',
    });
  } catch (error: any) {
    console.error('Erro no ask-tutor (Vercel):', error);
    return res.status(500).json({ error: error.message || 'Falha ao consultar o tutor.' });
  }
}
