import type { ResumeData } from '../resume/types';

// How far a resume is, by the four parts nearly every resume has. This is progress, not a
// grade: the Resume Score (resume-score.ts) judges the content.

export const MAIN_PARTS = ['personal', 'summary', 'experience', 'education'] as const;
export type MainPart = (typeof MAIN_PARTS)[number];

export interface Completeness {
  done: number;
  total: number;
  /** The first part still empty, or null when all are filled in. */
  next: MainPart | null;
}

const filled = (value: string) => value.trim() !== '';

export function completeness(data: ResumeData): Completeness {
  const parts: Record<MainPart, boolean> = {
    personal: filled(data.name) && (filled(data.contact.email) || filled(data.contact.phone)),
    summary: [data.summary.tagline, ...data.summary.bullets].some(filled) && data.summary.skills.some(filled),
    experience: data.experience.some((e) => filled(e.title) || filled(e.company)),
    education: data.education.some((e) => filled(e.degree) || filled(e.school)),
  };
  return {
    done: MAIN_PARTS.filter((part) => parts[part]).length,
    total: MAIN_PARTS.length,
    next: MAIN_PARTS.find((part) => !parts[part]) ?? null,
  };
}
