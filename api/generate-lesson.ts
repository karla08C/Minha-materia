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

function cleanTitle(raw: string): string {
  return raw
    .replace(/\.(pdf|txt|md|docx?)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectCategory(text: string): string {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/(direito|constitui|lei|juridic|contrato|codigo civil|penal|processo)/.test(normalized)) {
    return 'Direito';
  }
  if (/(financ|fluxo de caixa|contabil|administrac|gestao|empresa|orcamento|custo|economia|dre)/.test(normalized)) {
    return 'Administração & Finanças';
  }
  if (/(sql|banco de dados|algoritm|programac|software|rede|python|javascript|typescript|ia|inteligencia artificial|sistema)/.test(normalized)) {
    return 'Tecnologia';
  }
  if (/(psicolog|cognitiv|aprendizag|memoria|comportament|neuro|pedagog)/.test(normalized)) {
    return 'Psicologia & Educação';
  }
  if (/(marketing|vendas|funil|cliente|marca|produto|comercial)/.test(normalized)) {
    return 'Marketing & Negócios';
  }
  if (/(saude|anatom|biolog|enfermag|medic|clinic|farmac)/.test(normalized)) {
    return 'Saúde & Ciências Biológicas';
  }
  if (/(historia|filosof|sociolog|geograf|politica)/.test(normalized)) {
    return 'Ciências Humanas';
  }
  return 'Estudos EAD';
}

function extractStudySentences(sourceText: string): string[] {
  const cleaned = String(sourceText || '')
    .replace(/\r/g, '\n')
    .replace(/•|▪|◦/g, '. ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const rawSentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35 && s.length <= 360)
    .filter((s) => !/^(página|page|sumário|índice|\d+\s*$)/i.test(s));

  if (rawSentences.length >= 3) {
    return rawSentences.slice(0, 18);
  }

  // Fallback: chunk long text without punctuation
  const words = cleaned.split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length && chunks.length < 10; i += 24) {
    const slice = words.slice(i, i + 24).join(' ').trim();
    if (slice.length >= 25) {
      chunks.push(slice.endsWith('.') ? slice : `${slice}.`);
    }
  }
  return chunks;
}

function shorten(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + '…';
}

function buildLocalFallbackLesson(params: {
  topic: string;
  sourceText: string;
  fileName: string;
  format: string;
  targetAudience: string;
  durationLevel: string;
}) {
  const { topic, sourceText, fileName, format, targetAudience, durationLevel } = params;
  const rawName = cleanTitle(topic || fileName || 'Resumo da Matéria');
  const title = rawName.length > 72 ? shorten(rawName, 72) : rawName;
  const category = detectCategory(`${title} ${sourceText.slice(0, 1200)}`);
  const sentences = extractStudySentences(sourceText);
  const hasSource = sentences.length > 0;

  const speakersByFormat: Record<string, Array<{ id: string; name: string; role: string; voiceName: string }>> = {
    podcast: [
      { id: 'spk-1', name: 'Lucas', role: 'Apresentador curioso', voiceName: 'Puck' },
      { id: 'spk-2', name: 'Prof. Bia', role: 'Professora descomplicada', voiceName: 'Kore' },
    ],
    lecture: [
      { id: 'spk-1', name: 'Prof. Bia', role: 'Narradora & Professora', voiceName: 'Kore' },
    ],
    'crash-course': [
      { id: 'spk-1', name: 'Gabi', role: 'Revisora Express pré-prova', voiceName: 'Zephyr' },
    ],
    socratic: [
      { id: 'spk-1', name: 'Rafa', role: 'Estudante curioso', voiceName: 'Puck' },
      { id: 'spk-2', name: 'Prof. Helena', role: 'Mentora socrática', voiceName: 'Kore' },
    ],
  };

  const speakers = speakersByFormat[format] || speakersByFormat.podcast;
  const host = speakers[0].name;
  const mentor = speakers[1]?.name || speakers[0].name;
  const isDialogue = speakers.length >= 2;

  const estimatedDuration =
    durationLevel === 'quick'
      ? '2 min de áudio'
      : durationLevel === 'deep-dive'
      ? '6 min de áudio'
      : '4 min de áudio';

  const corePoints = hasSource
    ? sentences.slice(0, durationLevel === 'quick' ? 4 : durationLevel === 'deep-dive' ? 8 : 6)
    : [
        `${title} reúne fundamentos essenciais que conectam teoria acadêmica com decisões práticas do dia a dia profissional.`,
        `Para dominar ${title}, o primeiro passo é compreender a definição central, seus elementos básicos e qual problema real esse conceito resolve.`,
        `Na prática, erros comuns acontecem quando se decora termos isolados sem entender a relação de causa e efeito entre eles.`,
        `Uma forma eficiente de fixar ${title} é associar cada pilar a um exemplo concreto da rotina e revisar com perguntas rápidas de recordação ativa.`,
      ];

  const chapters = [
    {
      id: 'ch-1',
      title: '1. Visão Geral & Ponto de Partida',
      timestampStart: 0,
      durationEstimate: '0:50',
      summary: `Por que ${title} importa e qual é a ideia central sem academicês.`,
    },
    {
      id: 'ch-2',
      title: '2. Conceitos-Chave do Material',
      timestampStart: 50,
      durationEstimate: '1:30',
      summary: 'Os pilares principais extraídos para você entender o núcleo da matéria.',
    },
    {
      id: 'ch-3',
      title: '3. Fixação & Revisão para Prova',
      timestampStart: 140,
      durationEstimate: '1:00',
      summary: 'Como conectar os conceitos e revisar com flashcards e quiz.',
    },
  ];

  const transcript: Array<{ id: string; chapterIndex: number; speaker: string; text: string; note?: string }> = [];
  let lineIdx = 1;
  const pushLine = (chapterIndex: number, speaker: string, text: string, note?: string) => {
    transcript.push({
      id: `tr-local-${lineIdx++}`,
      chapterIndex,
      speaker,
      text,
      ...(note ? { note } : {}),
    });
  };

  // Chapter 0: Intro
  if (isDialogue) {
    pushLine(
      0,
      host,
      `Olá! Hoje vamos destrinchar "${title}" de um jeito leve, feito para ${targetAudience.toLowerCase()}, sem enrolação. Por onde a gente começa?`
    );
    pushLine(
      0,
      mentor,
      hasSource
        ? `Começamos indo direto ao coração do material que você enviou. A ideia aqui é transformar os pontos centrais em blocos claros para ouvir e lembrar na hora da prova.`
        : `Começamos entendendo o mapa geral de "${title}". Em vez de decorar definições soltas, vamos conectar o conceito principal a situações reais.`,
      'Dica: ouça primeiro para entender o todo e depois revise nos flashcards.'
    );
  } else {
    pushLine(
      0,
      host,
      `Bem-vindo à sua aula em áudio sobre "${title}", preparada especialmente para ${targetAudience.toLowerCase()}. Vamos transformar os pontos essenciais em uma explicação direta e fácil de acompanhar.`,
      'Modo Audiobook Inteligente com narração instantânea no navegador.'
    );
  }

  // Chapter 1: Core points from uploaded PDF/text or topic
  corePoints.forEach((point, idx) => {
    const chapterIndex = idx < Math.max(2, corePoints.length - 1) ? 1 : 2;
    if (isDialogue) {
      if (idx % 2 === 0) {
        pushLine(
          chapterIndex,
          mentor,
          `Ponto ${idx + 1} essencial: ${point}`,
          idx === 0 ? 'Conceito-base: atenção redobrada neste trecho.' : undefined
        );
      } else {
        pushLine(
          chapterIndex,
          host,
          `Faz muito sentido! E o próximo detalhe importante ligado a isso é o seguinte: ${point}`
        );
      }
    } else {
      pushLine(
        chapterIndex,
        host,
        `Ponto ${idx + 1} da matéria: ${point}`,
        idx === 0 ? 'Conceito-chave extraído para revisão.' : undefined
      );
    }
  });

  // Chapter 2: Closing & active recall cue
  if (isDialogue) {
    pushLine(
      2,
      host,
      `Perfeito! Então para fechar "${title}" com chave de ouro, qual é o melhor jeito de não esquecer nada até a prova?`
    );
    pushLine(
      2,
      mentor,
      `Agora que você ouviu o panorama completo, passe pelos flashcards ao lado tentando responder em voz alta antes de virar o cartão e finalize com o quiz rápido. Em poucos minutos o conteúdo fica consolidado!`,
      'Recordação ativa aumenta muito a retenção nas primeiras 48h.'
    );
  } else {
    pushLine(
      2,
      host,
      `Para fechar nossa revisão de "${title}": passe agora pelos pontos-chave, teste sua memória nos flashcards e responda o quiz ao lado. Assim você transforma leitura passiva em domínio real da matéria.`,
      'Finalize com o quiz para consolidar a memória de longo prazo.'
    );
  }

  const keyTakeaways = corePoints.slice(0, 4).map((pt, idx) => ({
    title: `Ponto-Chave ${idx + 1}`,
    description: shorten(pt, 180),
  }));

  while (keyTakeaways.length < 3) {
    keyTakeaways.push({
      title: `Revisão Ativa em ${title}`,
      description: 'Revise os conceitos em blocos curtos usando áudio, flashcards e autoexplicação.',
    });
  }

  const flashcards = corePoints.slice(0, 4).map((pt, idx) => ({
    id: `fc-local-${idx + 1}`,
    front: hasSource
      ? `Qual é o destaque do Ponto ${idx + 1} estudado em "${shorten(title, 45)}"?`
      : `O que é fundamental lembrar sobre o pilar ${idx + 1} de "${shorten(title, 45)}"?`,
    back: shorten(pt, 240),
    category,
  }));

  const primaryConcept = shorten(corePoints[0], 140);
  const secondaryConcept = shorten(corePoints[1] || corePoints[0], 140);

  const quiz = [
    {
      id: 'q-local-1',
      question: `De acordo com o material de "${shorten(title, 55)}", qual afirmação representa corretamente um dos pontos centrais estudados?`,
      options: [
        primaryConcept,
        'O tema dispensa qualquer relação entre teoria e aplicação prática.',
        'Os conceitos devem ser memorizados isoladamente sem contexto ou exemplos.',
        'Nenhuma revisão ativa é recomendada após o primeiro contato com o assunto.',
      ],
      correctAnswerIndex: 0,
      explanation: `Este ponto resume diretamente o núcleo apresentado no material de "${title}".`,
    },
    {
      id: 'q-local-2',
      question: `Qual ideia complementa corretamente o estudo de "${shorten(title, 55)}"?`,
      options: [
        'Ignorar a estrutura lógica do tema e focar apenas em datas aleatórias.',
        secondaryConcept,
        'Evitar relacionar os conceitos com exemplos do cotidiano.',
        'Estudar apenas por leitura passiva sem verificar o entendimento.',
      ],
      correctAnswerIndex: 1,
      explanation: 'Compreender e conectar os pilares centrais evita o branco na hora da prova.',
    },
    {
      id: 'q-local-3',
      question: 'Qual combinação de estudo oferece maior retenção após ouvir esta aula em áudio?',
      options: [
        'Apenas reler o mesmo parágrafo várias vezes seguidas',
        'Deixar para revisar somente semanas depois',
        'Ouvir a explicação e praticar recordação ativa com flashcards e quiz',
        'Decorar palavras soltas sem entender o significado',
      ],
      correctAnswerIndex: 2,
      explanation: 'Unir áudio estruturado com recordação ativa (flashcards e quiz) fortalece a memória de longo prazo.',
    },
  ];

  const coverImage = COVER_IMAGES[Math.floor(Math.random() * COVER_IMAGES.length)];

  return {
    id: 'lesson-' + Date.now(),
    title,
    subtitle: hasSource
      ? `Resumo em áudio estruturado a partir do seu material (${category})`
      : `Guia em áudio descomplicado para dominar ${title}`,
    category,
    format,
    targetAudience,
    estimatedDuration,
    summary: hasSource
      ? `Aula estruturada automaticamente a partir do material enviado sobre ${title}, pronta para ouvir como audiobook e revisar com flashcards e quiz.`
      : `Explicação acessível sobre ${title} organizada em capítulos curtos, flashcards e quiz para facilitar seus estudos em ${targetAudience}.`,
    coverImage,
    speakers,
    chapters,
    transcript,
    keyTakeaways,
    flashcards,
    quiz,
    discussionPrompts: [
      `Como você explicaria o conceito principal de "${title}" em 1 minuto para um colega?`,
      `Qual exemplo prático do seu dia a dia se conecta melhor com o que você acabou de ouvir?`,
    ],
    createdAt: new Date().toISOString().split('T')[0],
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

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

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const hasValidKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

  if (!hasValidKey) {
    const lesson = buildLocalFallbackLesson({
      topic,
      sourceText,
      fileName,
      format,
      targetAudience,
      durationLevel,
    });
    return res.status(200).json({
      success: true,
      isFallback: true,
      lesson,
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

    const generationConfig: any = {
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
    };

    let response: any;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents,
        config: generationConfig,
      });
    } catch {
      response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: generationConfig,
      });
    }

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

    return res.status(200).json({ success: true, isFallback: false, lesson });
  } catch (error: any) {
    console.warn('Fallback local ativado em /api/generate-lesson:', error?.message || error);
    const lesson = buildLocalFallbackLesson({
      topic,
      sourceText,
      fileName,
      format,
      targetAudience,
      durationLevel,
    });
    return res.status(200).json({
      success: true,
      isFallback: true,
      lesson,
    });
  }
      }
