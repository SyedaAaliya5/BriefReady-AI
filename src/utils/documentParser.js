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
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    if (strings.length > 0) {
      pageTexts.push(strings.join(' '));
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
