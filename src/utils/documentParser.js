/**
 * Local client-side document text extraction utility for PDF, DOCX, and TXT/MD.
 * Runs entirely in the browser — files never leave the user's device and no
 * backend or external API is required.
 */

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md'];

/**
 * Validates an uploaded file's extension and size before parsing.
 * @param {File} file
 * @returns {{ ok: boolean, ext?: string, error?: string }}
 */
export function validateUploadFile(file) {
  if (!file) {
    return { ok: false, error: 'Please select a file to upload.' };
  }

  const name = String(file.name || '').toLowerCase();
  const ext = ACCEPTED_EXTENSIONS.find((candidate) => name.endsWith(candidate));
  if (!ext) {
    return {
      ok: false,
      error:
        'Unsupported file type. Please upload a PDF (.pdf), Word (.docx), or plain text (.txt, .md) file.',
    };
  }

  if (file.size === 0) {
    return { ok: false, error: 'The selected file is empty.' };
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return {
      ok: false,
      error: 'File is too large. Please upload a document smaller than 10 MB.',
    };
  }

  return { ok: true, ext };
}

function normalizeExtractedText(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function extractTextFromPdf(arrayBuffer) {
  const [pdfjsLib, workerUrlModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrlModule.default;

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pageTexts = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines = [];
    let currentLine = '';
    let lastY = null;
    let lastFontSize = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const piece = item.str;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;
      const fontSize = Array.isArray(item.transform)
        ? Math.abs(item.transform[3] || item.transform[0] || 0)
        : 0;

      const yDelta =
        lastY !== null && y !== null ? Math.abs(lastY - y) : 0;
      const lineBreakByY = lastY !== null && y !== null && yDelta > 3;

      if (lineBreakByY) {
        const trimmed = currentLine.trim();
        if (trimmed) lines.push(trimmed);
        // Preserve blank line gaps between paragraphs / headings
        const paragraphThreshold = Math.max(18, (lastFontSize || fontSize || 11) * 1.6);
        if (yDelta > paragraphThreshold && lines.length > 0 && lines[lines.length - 1] !== '') {
          lines.push('');
        }
        currentLine = '';
      }

      if (piece) {
        if (currentLine && !currentLine.endsWith(' ') && !piece.startsWith(' ')) {
          currentLine += ' ';
        }
        currentLine += piece;
      }

      if (item.hasEOL) {
        const trimmed = currentLine.trim();
        if (trimmed) lines.push(trimmed);
        currentLine = '';
      }

      if (y !== null) lastY = y;
      if (fontSize > 0) lastFontSize = fontSize;
    }

    const trailing = currentLine.trim();
    if (trailing) lines.push(trailing);

    const pageText = normalizeExtractedText(lines.join('\n'));
    if (pageText) {
      pageTexts.push(pageText);
    }
  }

  return {
    text: normalizeExtractedText(pageTexts.join('\n\n')),
    pageCount: pdf.numPages,
  };
}

async function extractTextFromDocx(arrayBuffer) {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ arrayBuffer });
  return {
    text: normalizeExtractedText(result.value || ''),
    pageCount: null,
  };
}

/**
 * Extracts readable text from a PDF, DOCX, TXT, or MD file locally in the browser.
 * @param {File} file
 * @returns {Promise<{ ok: boolean, text?: string, fileName?: string, ext?: string, pageCount?: number | null, error?: string }>}
 */
export async function extractTextFromFile(file) {
  const check = validateUploadFile(file);
  if (!check.ok) {
    return check;
  }

  try {
    let extracted;

    if (check.ext === '.pdf') {
      const buffer = await file.arrayBuffer();
      extracted = await extractTextFromPdf(buffer);
    } else if (check.ext === '.docx') {
      const buffer = await file.arrayBuffer();
      extracted = await extractTextFromDocx(buffer);
    } else {
      const rawText = await file.text();
      extracted = { text: normalizeExtractedText(rawText), pageCount: null };
    }

    if (!extracted.text) {
      return {
        ok: false,
        error:
          check.ext === '.pdf'
            ? 'No selectable text was found in this PDF. It may be a scanned image PDF — please paste the text manually or upload a text-based PDF/DOCX.'
            : 'No readable text was found inside this document.',
      };
    }

    return {
      ok: true,
      text: extracted.text,
      fileName: file.name,
      ext: check.ext,
      pageCount: extracted.pageCount,
    };
  } catch (error) {
    console.warn('[BriefReady Parser] Failed to extract document text:', error);
    return {
      ok: false,
      error:
        'Could not read this document locally. Please verify the file is not password-protected or corrupted.',
    };
  }
}
