import React from 'react';
import { GraduationCap, Plus, Moon, Sun, Library, ArrowLeft } from 'lucide-react';

interface TopBarProps {
  onBackToLanding: () => void;
  onOpenCreate: () => void;
  onOpenLibrary: () => void;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  lessonTitle?: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  onBackToLanding,
  onOpenCreate,
  onOpenLibrary,
  activeTab,
  onSelectTab,
  darkMode,
  onToggleDarkMode,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-6 px-4 sm:px-6 py-3">
        {/* Zone 1: Brand mark (returns to original LP) */}
        <button
          onClick={onBackToLanding}
          className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-foreground whitespace-nowrap shrink-0 text-left group cursor-pointer"
          title="Voltar para a página inicial"
        >
          <span className="w-9 h-9 rounded-2xl bg-quente text-primary-foreground flex items-center justify-center shadow-soft group-hover:scale-105 transition-transform">
            <GraduationCap className="w-5 h-5" />
          </span>
          <span className="font-display">Matéria em Dia</span>
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-muted-foreground">
          <button
            onClick={onBackToLanding}
            className="flex items-center gap-1.5 hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Início</span>
          </button>

          <button
            onClick={onOpenLibrary}
            className="flex items-center gap-1.5 hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Library className="w-4 h-4" />
            <span>Minhas Aulas</span>
          </button>

          <button
            onClick={() => onSelectTab('overview')}
            className={`hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'overview' ? 'text-primary underline underline-offset-8' : ''
            }`}
          >
            Capítulos
          </button>

          <button
            onClick={() => onSelectTab('flashcards')}
            className={`hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'flashcards' ? 'text-primary underline underline-offset-8' : ''
            }`}
          >
            Flashcards
          </button>

          <button
            onClick={() => onSelectTab('quiz')}
            className={`hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'quiz' ? 'text-primary underline underline-offset-8' : ''
            }`}
          >
            Quiz
          </button>

          <button
            onClick={() => onSelectTab('tutor')}
            className={`hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'tutor' ? 'text-primary underline underline-offset-8' : ''
            }`}
          >
            Tutor IA
          </button>
        </nav>

        {/* Zone 3: Theme toggle + Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onToggleDarkMode}
            aria-label="Alternar tema"
            className="p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenCreate}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-primary-foreground bg-primary hover:bg-primary/90 active:scale-[0.98] rounded-full shadow-soft transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Aula</span>
          </button>
        </div>
      </div>
    </header>
  );
};
