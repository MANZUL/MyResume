// The editor's eight sections, in editor order. Resume Score warnings point at
// one of them, and the "Improve" link reopens the editor on that section.

export const EDITOR_SECTIONS = ['personal', 'summary', 'experience', 'education', 'certifications', 'languages', 'projects', 'awards'] as const;
export type EditorSection = (typeof EDITOR_SECTIONS)[number];

// Section titles are app UI text: "editor.sections.<id>" in the app catalog (src/i18n).

/**
 * Reads the `section` route parameter. Only the eight known section ids are accepted;
 * anything else (missing, empty, arrays, other strings, inherited object keys) is null.
 */
export function parseSectionParam(value: unknown): EditorSection | null {
  if (typeof value !== 'string') return null;
  return (EDITOR_SECTIONS as readonly string[]).includes(value) ? (value as EditorSection) : null;
}
