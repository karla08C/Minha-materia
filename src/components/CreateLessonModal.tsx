import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Radio,
  GraduationCap,
  Zap,
  Users,
  Upload,
  FileCheck,
} from 'lucide-react';
import { LessonFormat } from '../types/lesson';
import { readUploadedStudyFile, safeParseJson } from '../utils/pdfReader';

interface CreateLessonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLessonCreated: (lesson: any) => void;
}

export const CreateLessonModal: React.FC<CreateLessonModalProps> = ({
  isOpen,
  onClose,
  onLessonCreated,
}) => {
  const [topic, setTopic] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [format, setFormat] = useState<LessonFormat>('podcast');
  const [targetAudience, setTargetAudience] = useState('Aluno de EAD');
  const [durationLevel, setDurationLevel] = useState<'quick' | 'standard' | 'deep-dive'>('standard');
  const [voiceStyle, setVoiceStyle] = useState('conversational');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const presetTopics = [
    'Direito Constitucional: Direitos Fundamentais',
    'Gestão Financeira e Fluxo de Caixa',
    'Psicologia Cognitiva e Aprendizagem',
    'Banco de Dados Relacionais e SQL',
    'Marketing Digital e Funil de Vendas',
  ];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setGenerationStep(`Lendo "${file.name}" no navegador...`);
    try {
      const extracted = await readUploadedStudyFile(file, (msg) => setGenerationStep(msg));
      setUploadedFileName(extracted.fileName);
      if (!topic) {
        setTopic(extracted.title);
      }
      setSourceText(extracted.sourceText || '');
      setPdfBase64(extracted.pdfBase64 || '');
    } catch (err: any) {
      setError(err.message || 'Erro ao ler o arquivo.');
    } finally {
      setGenerationStep('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() && !sourceText.trim() && !pdfBase64) {
      setError('Informe um tema, cole suas anotações ou envie um PDF.');
      return;
    }

    setError(null);
    setIsGenerating(true);
    setGenerationStep('Lendo o conteúdo e tirando o academicês...');

    const stepTimer1 = setTimeout(() => {
      setGenerationStep('Criando analogias e roteiro do audiobook...');
    }, 1800);

    const stepTimer2 = setTimeout(() => {
      setGenerationStep('Preparando flashcards, capítulos e quiz...');
    }, 4000);

    try {
      const response = await fetch('/api/generate-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          sourceText,
          pdfBase64,
          fileName: uploadedFileName,
          format,
          targetAudience,
          durationLevel,
          voiceStyle,
        }),
      });

      const data = await safeParseJson(response);
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Não foi possível gerar a aula.');
      }

      setTopic('');
      setSourceText('');
      setPdfBase64('');
      setUploadedFileName('');
      onLessonCreated(data.lesson);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao gerar a aula. Tente novamente.');
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setIsGenerating(false);
      setGenerationStep('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-card border border-border rounded-3xl shadow-pop p-6 transition-colors my-8">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div>
            <h2 className="font-display text-xl font-extrabold text-foreground">
              Criar Nova Aula Leve
            </h2>
            <p className="text-xs text-muted-foreground">
              Envie um PDF, cole o texto da apostila ou digite qualquer tema da faculdade
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isGenerating}
            className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="my-4 p-3 rounded-2xl bg-destructive/10 border border-destructive/30 text-xs font-semibold text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
          {/* Tema */}
          <div>
            <label className="block text-xs font-bold text-foreground mb-1.5">
              Tema ou Disciplina
            </label>
            <input
              type="text"
              placeholder="Ex: Administração Financeira, Contratos no Código Civil, Redes de Computadores"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={isGenerating}
              className="w-full px-3.5 py-2.5 text-xs bg-muted/60 border border-border rounded-2xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="text-[11px] font-semibold text-muted-foreground mr-1 self-center">
                Sugestões:
              </span>
              {presetTopics.map((pt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setTopic(pt)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-muted hover:bg-secondary text-foreground transition-colors cursor-pointer"
                >
                  {pt}
                </button>
              ))}
            </div>
          </div>

          {/* PDF ou texto colado */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-foreground">
                PDF da Matéria ou Anotações (Opcional)
              </label>
              <label className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Subir PDF, TXT ou MD</span>
                <input
                  type="file"
                  accept="application/pdf,.txt,.md,.text"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {uploadedFileName && (
              <div className="mb-2 flex items-center justify-between rounded-xl bg-secondary/70 border border-border px-3 py-2 text-xs font-bold text-secondary-foreground">
                <span className="flex items-center gap-2 truncate">
                  <FileCheck className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate">Arquivo pronto: {uploadedFileName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setUploadedFileName('');
                    setPdfBase64('');
                  }}
                  className="text-[11px] underline ml-2 shrink-0 cursor-pointer"
                >
                  Remover
                </button>
              </div>
            )}

            <textarea
              rows={3}
              placeholder="Ou cole aqui trechos da apostila, slides ou resumo da aula..."
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              disabled={isGenerating}
              className="w-full px-3.5 py-2 text-xs bg-muted/60 border border-border rounded-2xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Formato do Áudio */}
          <div>
            <label className="block text-xs font-bold text-foreground mb-2">
              Formato do Audiobook
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFormat('podcast')}
                className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                  format === 'podcast'
                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                    : 'border-border hover:bg-muted/60'
                }`}
              >
                <Radio className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-foreground">Podcast (2 vozes)</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Bate-papo descontraído entre Lucas e Prof. Bia com analogias
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('lecture')}
                className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                  format === 'lecture'
                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                    : 'border-border hover:bg-muted/60'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-foreground">Audiobook Solo</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Explicação contínua, calma e estruturada pela Prof. Bia
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('crash-course')}
                className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                  format === 'crash-course'
                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                    : 'border-border hover:bg-muted/60'
                }`}
              >
                <Zap className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-foreground">Resumo Express</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Direto ao ponto para revisar nos minutos antes da prova
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('socratic')}
                className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                  format === 'socratic'
                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                    : 'border-border hover:bg-muted/60'
                }`}
              >
                <Users className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-foreground">Diálogo Socrático</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Perguntas e respostas que destravam o raciocínio do zero
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Configurações */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Nível</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-muted/60 border border-border rounded-xl text-foreground"
              >
                <option value="Aluno de EAD">Faculdade / EAD</option>
                <option value="Iniciante Total">Iniciante Total</option>
                <option value="Concurso & Vestibular">Concurso &amp; ENEM</option>
                <option value="Pós & Profissional">Pós &amp; Profissional</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Duração</label>
              <select
                value={durationLevel}
                onChange={(e) => setDurationLevel(e.target.value as any)}
                className="w-full px-3 py-2 text-xs bg-muted/60 border border-border rounded-xl text-foreground"
              >
                <option value="quick">Rápida (2-3 min)</option>
                <option value="standard">Padrão (3-5 min)</option>
                <option value="deep-dive">Completa (6-8 min)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Estilo</label>
              <select
                value={voiceStyle}
                onChange={(e) => setVoiceStyle(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-muted/60 border border-border rounded-xl text-foreground"
              >
                <option value="conversational">Leve com analogias</option>
                <option value="storytelling">Em forma de história</option>
                <option value="academic">Focado em termos de prova</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-3 px-6 rounded-full bg-primary hover:bg-primary/90 active:scale-[0.99] text-primary-foreground font-bold text-sm shadow-pop transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? generationStep || 'Gerando aula...' : 'Gerar Aula e Audiobook'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
