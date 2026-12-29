/**
 * Free, client-side Microsoft Word (.docx) exporter for BriefReady AI Project Briefs.
 *
 * Uses the `docx` npm package directly in the browser to generate a genuine
 * OOXML `.docx` document that opens cleanly in Microsoft Word and Google Docs.
 * Reuses the exact same `project` and latest edited `sections` data source as
 * `pdfExporter.js` — zero servers, zero payments, zero watermarks.
 */

import { buildProjectContext } from './projectContextEngine.js';
import { resolveBriefProjectTitle, resolveSectionsForExport } from './briefEngine.js';

function toSafeDocxFilename(title) {
  const words = String(title || 'Project_Brief')
    .replace(/[^a-zA-Z0-9\s]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);

  const stem = words.join('_') || 'Project_Brief';
  const withBrief = /brief$/i.test(stem) ? stem : `${stem}_Brief`;
  return `${withBrief}.docx`;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates a genuine OOXML `.docx` Buffer/Blob from the provided project and
 * latest edited brief sections. Separated from browser download trigger so it
 * can also be verified directly in Node tests.
 *
 * @param {object} project
 * @param {Array<{ id: string, title: string, content: string, badge?: string }>} sections
 * @param {{ freelancerName?: string }} [options]
 */
export async function buildBriefDocxDocument(project, sections = [], options = {}) {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Footer,
    HeadingLevel,
    PageNumber,
    Paragraph,
    ShadingType,
    TextRun,
  } = await import('docx');

  const context = buildProjectContext(project || {});
  const displayTitle = resolveBriefProjectTitle(project, context);
  const displayClient =
    project?.clientName || context.clientAndBusiness.clientName || 'Not specified';
  const displayDomain =
    project?.domain || context.classification.primaryDomain || 'General';
  const displayStatus = project?.status || 'In Progress';
  const freelancerName = String(options?.freelancerName || '').trim();
  const exportDate = new Date().toLocaleDateString();

  const NAVY_HEX = '0B162C';
  const TEAL_HEX = '0D9488';
  const TEAL_BG_HEX = 'F0FDFA';
  const SLATE_HEX = '475569';
  const MUTED_HEX = '94A3B8';
  const BORDER_HEX = 'E2E8F0';

  const children = [
    // Document eyebrow
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'BRIEFREADY AI  ·  PROJECT BRIEF',
          bold: true,
          size: 18,
          color: TEAL_HEX,
          font: 'Calibri',
        }),
      ],
    }),
    // Main project title
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 140 },
      border: {
        bottom: {
          color: TEAL_HEX,
          size: 12,
          space: 8,
          style: BorderStyle.SINGLE,
        },
      },
      children: [
        new TextRun({
          text: displayTitle,
          bold: true,
          size: 38,
          color: NAVY_HEX,
          font: 'Calibri',
        }),
      ],
    }),
    // Metadata summary line
    new Paragraph({
      spacing: { after: 280 },
      children: [
        new TextRun({
          text: [
            `Client: ${displayClient}`,
            ...(freelancerName ? [`Prepared by: ${freelancerName}`] : []),
            `Domain: ${displayDomain}`,
            `Status: ${displayStatus}`,
            `Exported: ${exportDate}`,
          ].join('   ·   '),
          size: 19,
          color: SLATE_HEX,
          font: 'Calibri',
        }),
      ],
    }),
  ];

  const safeSections = resolveSectionsForExport(project, sections);
  safeSections.forEach((section, index) => {
    if (!section) return;
    const num = String(index + 1).padStart(2, '0');
    const title = String(section.title || 'Section').trim();

    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 },
        shading: {
          type: ShadingType.CLEAR,
          fill: TEAL_BG_HEX,
        },
        border: {
          left: {
            color: TEAL_HEX,
            size: 18,
            space: 8,
            style: BorderStyle.SINGLE,
          },
        },
        children: [
          new TextRun({
            text: `${num}  `,
            bold: true,
            size: 22,
            color: TEAL_HEX,
            font: 'Calibri',
          }),
          new TextRun({
            text: title,
            bold: true,
            size: 24,
            color: NAVY_HEX,
            font: 'Calibri',
          }),
        ],
      })
    );

    const content = String(section.content || '').trim();
    if (!content) {
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: 'No details recorded yet.',
              italics: true,
              size: 21,
              color: MUTED_HEX,
              font: 'Calibri',
            }),
          ],
        })
      );
      return;
    }

    const rawLines = content.split('\n');
    for (const rawLine of rawLines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        children.push(new Paragraph({ spacing: { after: 60 }, children: [] }));
        continue;
      }

      const isBullet = /^[-*•]\s+/.test(trimmed);
      const isSubheading =
        trimmed.endsWith(':') && trimmed.length < 75 && !isBullet;

      if (isSubheading) {
        children.push(
          new Paragraph({
            spacing: { before: 120, after: 60 },
            children: [
              new TextRun({
                text: trimmed,
                bold: true,
                size: 21,
                color: NAVY_HEX,
                font: 'Calibri',
              }),
            ],
          })
        );
        continue;
      }

      if (isBullet) {
        const bulletText = trimmed.replace(/^[-*•]\s+/, '');
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: bulletText,
                size: 21,
                color: SLATE_HEX,
                font: 'Calibri',
              }),
            ],
          })
        );
        continue;
      }

      // Highlight key-value metadata lines like "Project Title: ..." nicely
      const kvMatch = trimmed.match(/^([A-Za-z][A-Za-z\s/&'-]{1,36}):\s+(.+)$/);
      if (kvMatch) {
        children.push(
          new Paragraph({
            spacing: { after: 70 },
            children: [
              new TextRun({
                text: `${kvMatch[1]}: `,
                bold: true,
                size: 21,
                color: NAVY_HEX,
                font: 'Calibri',
              }),
              new TextRun({
                text: kvMatch[2],
                size: 21,
                color: SLATE_HEX,
                font: 'Calibri',
              }),
            ],
          })
        );
        continue;
      }

      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: trimmed,
              size: 21,
              color: SLATE_HEX,
              font: 'Calibri',
            }),
          ],
        })
      );
    }

    // Subtle section divider
    children.push(
      new Paragraph({
        spacing: { before: 60, after: 100 },
        border: {
          bottom: {
            color: BORDER_HEX,
            size: 6,
            space: 4,
            style: BorderStyle.SINGLE,
          },
        },
        children: [],
      })
    );
  });

  const doc = new Document({
    creator: freelancerName || 'BriefReady AI',
    title: displayTitle,
    description: `Project Brief generated locally with BriefReady AI for ${displayTitle}`,
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 900,
              right: 900,
              bottom: 900,
              left: 900,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Generated locally with BriefReady AI  ·  Page ',
                    size: 16,
                    color: MUTED_HEX,
                    font: 'Calibri',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    color: MUTED_HEX,
                    font: 'Calibri',
                  }),
                  new TextRun({
                    text: ' of ',
                    size: 16,
                    color: MUTED_HEX,
                    font: 'Calibri',
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    color: MUTED_HEX,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return {
    doc,
    filename: toSafeDocxFilename(displayTitle),
  };
}

/**
 * Generates and downloads a genuine Microsoft Word `.docx` project brief.
 *
 * @param {object} project
 * @param {Array<{ id: string, title: string, content: string, badge?: string }>} sections
 * @param {{ freelancerName?: string }} [options]
 * @returns {Promise<{ ok: boolean, filename?: string, error?: string }>}
 */
export async function exportBriefToDocx(project, sections = [], options = {}) {
  try {
    const { Packer } = await import('docx');
    const { doc, filename } = await buildBriefDocxDocument(
      project,
      sections,
      options
    );
    const blob = await Packer.toBlob(doc);
    triggerBlobDownload(blob, filename);
    return { ok: true, filename };
  } catch (error) {
    console.warn('[BriefReady DOCX Export] Failed to export DOCX:', error);
    return {
      ok: false,
      error:
        'Unable to generate DOCX in this browser. Please try exporting PDF or copying the brief text instead.',
    };
  }
}
