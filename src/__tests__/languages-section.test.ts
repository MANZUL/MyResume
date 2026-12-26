import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../domain/i18n/languages';
import { resumeLabels } from '../domain/i18n/resume-labels';
import { buildResumeDocxBase64 } from '../domain/render/export-docx';
import { renderResumeHtml } from '../domain/render/render-html';
import { normalizeResumeData } from '../domain/resume/normalize';
import { SAMPLE_RESUME } from '../domain/resume/sample-data';
import { TEMPLATES } from '../domain/templates/templates';

const data = { ...SAMPLE_RESUME, languages: ['English (C1)', ' ', 'German (B2)'] };
const docxText = async (resume: typeof data, language: (typeof LANGUAGES)[number]) => {
  const file = await buildResumeDocxBase64({ data: resume, accent: '#1B2B47', templateName: 'T', language });
  const zip = await JSZip.loadAsync(file, { base64: true });
  return zip.file('word/document.xml')!.async('string');
};

describe('the Languages section', () => {
  it('is in the preview, the PDF and the Word file, under the heading of the resume language', async () => {
    for (const language of LANGUAGES) {
      const heading = resumeLabels(language).languages;
      for (const template of TEMPLATES) {
        for (const mode of ['preview', 'pdf'] as const) {
          const html = renderResumeHtml(data, { mode, templateId: template.id, accent: template.defaultAccent, language });
          expect(html, `${template.id} ${language}`).toContain(heading);
          expect(html).toContain('German (B2)');
        }
      }
      const word = await docxText(data, language);
      expect(word).toContain('German (B2)');
      expect(word.toLowerCase()).toContain(heading.toLowerCase());
    }
  });

  it('is left out when it is empty, so other resumes look as before', async () => {
    const empty = { ...data, languages: ['  '] };
    expect(renderResumeHtml(empty, { mode: 'pdf', templateId: 'tech-builder', accent: '#1B2B47', language: 'en' })).not.toContain('Languages');
    expect(await docxText(empty, 'en')).not.toMatch(/languages/i);
  });

  it('resumes saved before the section existed get an empty list', () => {
    const { languages: _removed, ...old } = data;
    expect(normalizeResumeData(old).languages).toEqual([]);
  });
});
