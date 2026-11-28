import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedStudyFile {
  title: string;
  fileName: string;
  sourceText: string;
  pdfBase64?: string;
  pageCount?: number;
}

const MAX_PAGES = 60;
const MAX_TEXT_CHARS = 40000;
const MAX_SCANNED_PDF_BYTES = 6 * 1024 * 1024; // 6 MB safe limit for multimodal fallback

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Lê um PDF (até 60 páginas), TXT ou MD diretamente no navegador do usuário,
 * extraindo o texto leve para envio rápido e seguro ao servidor.
 */
export async function readUploadedStudyFile(
  file: File,
  onProgress?: (msg: string) => void
): Promise<ExtractedStudyFile> {
  const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isText =
    file.type.startsWith('text/') ||
    file.name.toLowerCase().endsWith('.txt') ||
    file.name.toLowerCase().endsWith('.md');

  if (!isPdf && !isText) {
    throw new Error('Envie um arquivo PDF, TXT ou MD da sua matéria.');
  }

  if (isText) {
    onProgress?.(`Lendo "${file.name}" no navegador...`);
    const text = (await file.text()).trim();
    if (!text) {
      throw new Error('O arquivo de texto parece estar vazio.');
    }
    return {
      title: cleanTitle,
      fileName: file.name,
      sourceText: text.slice(0, MAX_TEXT_CHARS),
    };
  }

  // Leitura de PDF no próprio navegador via pdfjs-dist
  onProgress?.(`Abrindo "${file.name}" no seu navegador...`);
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdf = await loadingTask.promise;

    const totalPages = pdf.numPages;
    const pagesToRead = Math.min(totalPages, MAX_PAGES);
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pagesToRead; pageNum++) {
      if (pageNum === 1 || pageNum % 5 === 0 || pageNum === pagesToRead) {
        onProgress?.(`Lendo página ${pageNum} de ${pagesToRead} no seu navegador...`);
      }
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageString = textContent.items
        .map((item: any) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (pageString) {
        pageTexts.push(pageString);
      }
    }

    const fullExtractedText = pageTexts.join('\n\n').trim();

    if (fullExtractedText.length >= 100) {
      return {
        title: cleanTitle,
        fileName: file.name,
        sourceText: fullExtractedText.slice(0, MAX_TEXT_CHARS),
        pageCount: totalPages,
      };
    }

    // Caso seja um PDF escaneado (só imagens sem camada de texto)
    if (file.size <= MAX_SCANNED_PDF_BYTES) {
      onProgress?.('PDF escaneado detectado — enviando para leitura visual inteligente...');
      const pdfBase64 = await fileToBase64(file);
      return {
        title: cleanTitle,
        fileName: file.name,
        sourceText: '',
        pdfBase64,
        pageCount: totalPages,
      };
    }

    throw new Error(
      'Este PDF parece ser escaneado (apenas imagens) e tem mais de 6 MB. Tente um PDF com texto selecionável ou menor.'
    );
  } catch (err: any) {
    // Se pdfjs falhar em algum PDF específico, tenta fallback se for pequeno
    if (err?.message?.includes('escaneado')) {
      throw err;
    }
    if (file.size <= MAX_SCANNED_PDF_BYTES) {
      onProgress?.('Preparando leitura alternativa do PDF...');
      const pdfBase64 = await fileToBase64(file);
      return {
        title: cleanTitle,
        fileName: file.name,
        sourceText: '',
        pdfBase64,
      };
    }
    throw new Error(
      'Não foi possível extrair o texto deste PDF no navegador. Verifique se o arquivo não está protegido por senha ou muito grande.'
    );
  }
}

/**
 * Faz parse seguro de respostas fetch sem quebrar com "Unexpected token '<'".
 */
export async function safeParseJson(response: Response): Promise<any> {
  const rawText = await response.text();
  try {
    return JSON.parse(rawText);
  } catch {
    if (response.status === 413) {
      throw new Error('O arquivo enviado excedeu o tamanho máximo permitido. Tente um PDF menor.');
    }
    if (response.status === 502 || response.status === 504) {
      throw new Error('O servidor demorou para responder. Tente novamente com um trecho menor.');
    }
    throw new Error(
      `Erro de comunicação com o servidor (HTTP ${response.status}). Recarregue a página e tente novamente.`
    );
  }
}
