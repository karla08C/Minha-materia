# Matéria em Dia (`Minha-materia`)

[![TypeScript](https://img.shields.io/badge/TypeScript-5%2B-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111827)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-AI_&_TTS-4285F4?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://minha-materia.vercel.app)

**Plataforma de estudos com IA e audiobook feita para estudantes de EAD e ensino superior: envie o PDF da faculdade, cole um texto ou escolha um tema e transforme conteúdos densos em aulas leves em áudio, transcrição sincronizada, flashcards, quiz e tutoria inteligente.**

👉 **Acesse em produção:** [https://minha-materia.vercel.app](https://minha-materia.vercel.app)

---

## Sumário

- [Visão Geral do Produto](#visão-geral-do-produto)
- [Principais Funcionalidades](#principais-funcionalidades)
- [Stack Tecnológica](#stack-tecnológica)
- [Arquitetura do Projeto](#arquitetura-do-projeto)
- [Endpoints da API](#endpoints-da-api)
- [Como Executar Localmente](#como-executar-localmente)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Deploy na Vercel](#deploy-na-vercel)
- [Licença](#licença)

---

## Visão Geral do Produto

Estudantes de graduação EAD e cursos técnicos lidam diariamente com apostilas extensas, slides densos e pouco tempo livre. O **Matéria em Dia** elimina a barreira do "academicês" convertendo materiais de estudo em **episódios de áudio estruturados**, ideais para ouvir no transporte, na academia ou revisando antes da prova.

A plataforma combina geração pedagógica estruturada em JSON, **síntese de voz neural multi-falante (Gemini TTS)** e ferramentas de revisão ativa em uma única experiência contínua.

---

## Principais Funcionalidades

### 1. Criação de Aulas a partir de PDF, Texto ou Tema
- **Upload de PDF** com extração e envio seguro (suporte a arquivos em Base64 com leitura via `pdfjs-dist`).
- **Entrada flexível:** suba um PDF, cole o conteúdo da apostila ou apenas informe o tema da disciplina.
- **4 Formatos Pedagógicos:**
  - **Podcast:** conversa descontraída entre *Lucas* (apresentador curioso) e *Prof. Bia* (professora didática).
  - **Audiobook / Aula Solo:** explicação acolhedora e linear narrada pela *Prof. Bia*.
  - **Resumo Express (Pré-Prova):** revisão direta ao ponto com *Gabi* e macetes de memorização.
  - **Diálogo Socrático:** construção de conceitos passo a passo entre *Rafa* e *Prof. Helena*.
- **Personalização completa:** escolha de duração (`quick` 2–3 min, `standard` 3–5 min, `deep-dive` 6–8 min), estilo de narrativa (`conversational`, `storytelling` ou `academic`) e público-alvo.

### 2. Estúdio de Áudio & Transcrição Sincronizada
- **Síntese de Voz Neural via Gemini TTS:** geração de áudio em `audio/wav` com múltiplas vozes (`gemini-3.8-flash-tts` para diálogos com vozes distintas `Puck` e `Kore`; `gemini-3.8-flash-lite-tts` para aulas solo).
- **Fallback Resiliente:** alterna automaticamente para a narração sincronizada do navegador caso a síntese em nuvem esteja indisponível ou sem chave configurada.
- **Player Interativo:** barra de reprodução dedicada (`AudioPlayerBar`), visualizador de ondas (`WaveformVisualizer`), navegação por capítulos cronológicos e acompanhamento em tempo real na transcrição (`TranscriptView`).

### 3. Kit de Revisão Ativa (`StudyDeck`)
- **Pontos-Chave (`keyTakeaways`):** síntese visual dos conceitos essenciais da aula.
- **Flashcards Interativos:** cartões frente e verso organizados por categoria para memorização espaçada.
- **Quiz Comentado:** questões de múltipla escolha com gabarito e explicação imediata.
- **Biblioteca de Aulas:** catálogo com aulas demonstrativas pré-carregadas e gerenciamento das suas aulas geradas.

### 4. Tutor IA Contextualizado
- Chat integrado à aula em andamento (`/api/ask-tutor`) que utiliza o resumo e a transcrição como contexto para responder dúvidas em linguagem simples, trazendo analogias do cotidiano e uma dica prática de memorização para a prova.

---

## Stack Tecnológica

| Camada | Tecnologias |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, Lucide React, Canvas Confetti |
| **Leitura de Documentos** | `pdfjs-dist` (processamento de arquivos PDF no cliente) |
| **Backend Local** | Node.js, Express 4, `tsx`, Vite Middleware |
| **Backend Produção** | Vercel Serverless Functions (`api/*.ts` com `maxDuration: 60s`) |
| **IA & Áudio (Server-Side)** | `@google/genai` (`gemini-3.8-flash`, `gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`) |

---

## Arquitetura do Projeto

```text
Minha-materia/
├── api/                                 # Serverless Functions para deploy na Vercel
│   ├── generate-lesson.ts               # POST /api/generate-lesson (roteiro + kit de estudos)
│   ├── synthesize-speech.ts             # POST /api/synthesize-speech (áudio WAV via Gemini TTS)
│   └── ask-tutor.ts                     # POST /api/ask-tutor (Tutor IA contextualizado)
├── public/
│   └── assets/images/                   # Capas e imagens das aulas
├── src/
│   ├── components/
│   │   ├── LandingPage.tsx              # Página inicial e proposta de valor
│   │   ├── TopBar.tsx                   # Barra superior de navegação e ações
│   │   ├── CreateLessonModal.tsx        # Modal de criação de aula (PDF, texto ou tema)
│   │   ├── LessonLibraryModal.tsx       # Biblioteca de aulas salvas e exemplos
│   │   ├── AudioPlayerBar.tsx           # Player de audiobook/podcast com controles
│   │   ├── WaveformVisualizer.tsx       # Visualizador animado de forma de onda
│   │   ├── TranscriptView.tsx           # Transcrição interativa por capítulos e falas
│   │   └── StudyDeck.tsx                # Pontos-chave, flashcards, quiz e Tutor IA
│   ├── data/
│   │   └── sampleLessons.ts             # Aulas demonstrativas pré-carregadas
│   ├── types/
│   │   └── lesson.ts                    # Contratos TypeScript (Lesson, Chapter, Flashcard, Quiz)
│   ├── utils/
│   │   ├── audioPlayer.ts               # Controle de reprodução de áudio e fallback TTS
│   │   └── pdfReader.ts                 # Leitura e extração de conteúdo de PDFs
│   ├── App.tsx                          # Orquestração da aplicação e estado global
│   ├── main.tsx                         # Bootstrap React
│   └── index.css                        # Estilos globais e Tailwind CSS v4
├── server.ts                            # Servidor Express + Vite para execução local
├── vercel.json                          # Configuração de build, rewrites SPA e timeout das APIs
├── vite.config.ts                       # Configuração do Vite
├── tsconfig.json                        # Configuração TypeScript
├── .env.example                         # Modelo das variáveis de ambiente
└── package.json                         # Scripts e dependências
```

---

## Endpoints da API

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/generate-lesson` | Recebe `topic`, `sourceText` ou `pdfBase64` + preferências (`format`, `durationLevel`, `voiceStyle`, `targetAudience`) e retorna o JSON completo da aula (capítulos, transcrição, resumo, flashcards e quiz). |
| `POST` | `/api/synthesize-speech` | Recebe a lista de falas (`transcript`) e gera áudio em `audio/wav` via Gemini TTS (multi-falante ou solo), com sinalização de fallback para o navegador quando necessário. |
| `POST` | `/api/ask-tutor` | Recebe `lessonTitle`, `lessonSummary`, `transcript` e `question`, retornando uma explicação didática contextualizada com analogia e dica de memorização. |

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js** 20+ (ou **Bun** 1.0+)
- **npm** ou **bun**
- Chave de API do **Google Gemini** (`GEMINI_API_KEY`)

### Passo a passo

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/karla08C/Minha-materia.git
   cd Minha-materia
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   # ou: bun install
   ```

3. **Configure as variáveis de ambiente:**
   ```bash
   cp .env.example .env
   ```
   Abra o arquivo `.env` e informe sua `GEMINI_API_KEY`.

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse em: `http://localhost:3000`

### Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor Express + Vite middleware em modo desenvolvimento (`tsx server.ts`) |
| `npm run build` | Gera o bundle de produção do frontend em `dist/` |
| `npm run preview` | Pré-visualiza localmente a build gerada |
| `npm run lint` | Executa verificação de tipos TypeScript (`tsc --noEmit`) |

---

## Variáveis de Ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `GEMINI_API_KEY` | Sim | Chave da API do Google Gemini usada nas rotas `/api/generate-lesson`, `/api/synthesize-speech` e `/api/ask-tutor`. |
| `APP_URL` | Opcional | URL pública onde a aplicação está hospedada. |
| `PORT` | Opcional | Porta HTTP local do servidor Express (padrão: `3000`). |

---

## Deploy na Vercel

O projeto já inclui [`vercel.json`](./vercel.json) pronto para produção:
1. Conecte o repositório `karla08C/Minha-materia` no dashboard da [Vercel](https://vercel.com).
2. Configure a variável de ambiente `GEMINI_API_KEY` em **Settings → Environment Variables**.
3. A Vercel detecta automaticamente o frontend Vite (`dist/`) e publica as funções serverless em `api/*.ts` com limite de execução de `60s`.

---

## Licença

Distribuído sob a licença **MIT**.
