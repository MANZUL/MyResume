import { describe, expect, it } from 'vitest';
import { checkAtsReadability } from '../domain/ats/ats';
import { completeness } from '../domain/check/completeness';
import { scoreResume } from '../domain/check/resume-score';
import { normalizeResumeData } from '../domain/resume/normalize';
import { findRoleExample, ROLE_EXAMPLE_LANGUAGE, ROLE_EXAMPLES } from '../domain/resume/role-examples';
import { findTemplate } from '../domain/templates/templates';

describe('example resumes', () => {
  it('has an AI Engineer and a Forward Deployed Engineer, each in a real template', () => {
    expect(ROLE_EXAMPLES.map((e) => e.title)).toEqual(['AI Engineer', 'Forward Deployed Engineer']);
    expect(new Set(ROLE_EXAMPLES.map((e) => e.id)).size).toBe(ROLE_EXAMPLES.length);
    for (const e of ROLE_EXAMPLES) expect(findTemplate(e.templateId), e.id).toBeTruthy();
    expect(findRoleExample('ai-engineer')?.title).toBe('AI Engineer');
    expect(findRoleExample('unknown')).toBeUndefined();
  });

  it('sets a good example: complete, a full score, nothing for the ATS check to report', () => {
    for (const { id, data, templateId } of ROLE_EXAMPLES) {
      expect(normalizeResumeData(data), id).toEqual(data);
      expect(completeness(data).next, id).toBeNull();
      const score = scoreResume(data, ROLE_EXAMPLE_LANGUAGE);
      expect(score.warnings, id).toEqual([]);
      expect(score.score, id).toBe(100);
      const problems = checkAtsReadability(data, templateId, ROLE_EXAMPLE_LANGUAGE).checks.flatMap((c) => c.findings.map((f) => `${c.rule}: ${f.message}`));
      expect(problems, id).toEqual([]);
    }
  });

  it('names invented people: reserved addresses and phone numbers only', () => {
    for (const { data } of ROLE_EXAMPLES) {
      expect(data.contact.email).toMatch(/@example\.com$/);
      expect(data.contact.website).toMatch(/\.example\.com$/);
      expect(data.contact.phone).toMatch(/^\(555\)/);
    }
  });
});
