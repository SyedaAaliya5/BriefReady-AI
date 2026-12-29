/**
 * Free, client-side PDF exporter for BriefReady AI Project Briefs.
 * Uses jsPDF directly in the browser — zero servers, zero payments, zero watermarks.
 */

import { buildProjectContext } from './projectContextEngine.js';
import { resolveBriefProjectTitle, resolveSectionsForExport } from './briefEngine.js';

function toSafeFilename(title) {
  const slug = String(title || 'project-brief')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `briefready-${slug || 'project-brief'}.pdf`;
}

/**
 * Generates and downloads a formatted PDF project brief using jsPDF.
 * @param {object} project
 * @param {Array<{ id: string, title: string, content: string, badge?: string }>} sections
 * @returns {Promise<{ ok: boolean, filename?: string, error?: string }>}
 */
export async function exportBriefToPdf(project, sections = []) {
  try {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 48;
    const contentWidth = pageWidth - marginX * 2;
    const bottomLimit = pageHeight - 54;

    const NAVY = [11, 22, 44];
    const TEAL = [13, 148, 136];
    const SLATE = [71, 85, 105];
    const LIGHT_BORDER = [226, 232, 240];

    let y = 0;

    // Cover header band
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, pageWidth, 120, 'F');
    doc.setFillColor(...TEAL);
    doc.rect(0, 120, pageWidth, 4, 'F');

    doc.setTextColor(45, 212, 191);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('BRIEFREADY AI  ·  PROJECT BRIEF', marginX, 38);

    const context = buildProjectContext(project || {});
    const displayTitle = resolveBriefProjectTitle(project, context);
    const displayClient =
      project?.clientName || context.clientAndBusiness.clientName || 'Not specified';
    const displayDomain =
      project?.domain || context.classification.primaryDomain || 'General';

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    const titleLines = doc.splitTextToSize(displayTitle, contentWidth);
    doc.text(titleLines.slice(0, 2), marginX, 64);

    doc.setTextColor(203, 213, 225);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const metaLine = [
      `Client: ${displayClient}`,
      `Domain: ${displayDomain}`,
      `Status: ${project?.status || 'In Progress'}`,
      `Exported: ${new Date().toLocaleDateString()}`,
    ].join('   ·   ');
    doc.text(metaLine, marginX, 104);

    y = 152;

    const ensureSpace = (needed = 24) => {
      if (y + needed > bottomLimit) {
        doc.addPage();
        y = 54;
      }
    };

    const exportSections = resolveSectionsForExport(project, sections);
    exportSections.forEach((section, index) => {
      const num = String(index + 1).padStart(2, '0');
      ensureSpace(46);

      // Section heading bar
      doc.setFillColor(240, 253, 250);
      doc.roundedRect(marginX, y - 14, contentWidth, 24, 4, 4, 'F');
      doc.setTextColor(...TEAL);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(num, marginX + 10, y + 1);

      doc.setTextColor(...NAVY);
      doc.setFontSize(11.5);
      doc.text(String(section.title || 'Section'), marginX + 32, y + 1);

      y += 26;

      // Section body lines
      const rawLines = String(section.content || '').split('\n');
      for (const rawLine of rawLines) {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          y += 6;
          continue;
        }

        const isBullet = trimmed.startsWith('- ');
        const isSubheading = trimmed.endsWith(':') && trimmed.length < 70 && !isBullet;

        if (isSubheading) {
          ensureSpace(20);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(...NAVY);
          doc.text(trimmed, marginX, y);
          y += 14;
          continue;
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(...SLATE);

        const displayText = isBullet ? `•  ${trimmed.slice(2)}` : rawLine;
        const wrapped = doc.splitTextToSize(
          displayText,
          isBullet ? contentWidth - 10 : contentWidth
        );

        for (const line of wrapped) {
          ensureSpace(15);
          doc.text(line, isBullet ? marginX + 8 : marginX, y);
          y += 13.5;
        }
      }

      y += 10;
      doc.setDrawColor(...LIGHT_BORDER);
      doc.setLineWidth(0.75);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 18;
    });

    // Subtle footer with page numbers on every page
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i += 1) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        'Generated locally with BriefReady AI (Free & Open Workspace)',
        marginX,
        pageHeight - 28
      );
      doc.text(
        `Page ${i} of ${totalPages}`,
        pageWidth - marginX,
        pageHeight - 28,
        { align: 'right' }
      );
    }

    const filename = toSafeFilename(displayTitle);
    doc.save(filename);
    return { ok: true, filename };
  } catch (error) {
    console.warn('[BriefReady PDF Export] Failed to export PDF:', error);
    return {
      ok: false,
      error: 'Unable to generate PDF in this browser. Please try copying the brief text instead.',
    };
  }
}
