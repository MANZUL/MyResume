import type { Language } from '../i18n/languages';
import { ImportTooLongError, isImportable } from './import-limits';
import {
  emptyCertification,
  emptyEducation,
  emptyExperience,
  emptyProject,
  emptyResume,
  type Experience,
  type ResumeData,
} from '../resume/types';

// Rule-based resume parser. Runs fully on-device with no AI and no network:
// it only copies text that is present in the source, so it can never invent facts.
// Anything it cannot place confidently is left for the user to fill in.

type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'languages'
  | 'projects'
  | 'awards';

const SECTION_PATTERNS: [SectionKey, RegExp][] = [
  ['summary', /^(professional\s+)?(summary|profile|objective|about(\s+me)?|career\s+summary|overview)$/],
  ['experience', /^(professional\s+|work\s+|relevant\s+)?(experience|employment(\s+history)?|work\s+history|career\s+history)$/],
  ['education', /^(education|academic\s+background|education\s*(&|and)\s*training|training)$/],
  ['skills', /^((core|technical|key|soft)\s+)?(skills|competencies|expertise|technologies|skills\s*(&|and)\s*\w+|languages?\s*(&|and)\s*(technical\s+)?skills)$/],
  ['certifications', /^(certifications?|licen[sc]es?|certifications?\s*(&|and)\s*licen[sc]es?|licen[sc]es?\s*(&|and)\s*certifications?)$/],
  ['languages', /^((spoken|foreign)\s+)?languages?(\s+skills)?$/],
  ['projects', /^((selected|personal|key)\s+)?projects$/],
  ['awards', /^(awards?|honors?|achievements?|awards?\s*(&|and)\s*honors?|honors?\s*(&|and)\s*awards?)$/],
];

// Performance: these patterns run over pasted text, so none may scan a long run of the same
// kind of character from every starting position (that is quadratic: one 200,000-character
// word took 52 s). Each is bounded by the real limits of the thing it matches (an e-mail's
// local part is at most 64 characters, a domain label 63, a phone number a few dozen
// characters, a month name 9 letters) and starts only at the beginning of a word.
const EMAIL = /(?<![\w.+-])[\w.+-]{1,64}@[\w-]{1,63}\.[\w.-]{1,255}/;
const PHONE = /\+?\(?\d[\d\s().-]{7,30}\d/;
const LINKEDIN = /(https?:\/\/)?(www\.)?linkedin\.com\/[^\s|,]+/i;
const URL = /(?<![a-z0-9-])(https?:\/\/)?(www\.)?[a-z0-9-]{1,63}\.(com|net|org|io|dev|me|co|ai|app|info)(\/[^\s|,]*)?/i;
const BULLET = /^\s*([•●▪◦‣∙·○■➢►✓\uF0B7*\-–—]|\d+[.)])\s+/;
const LONE_BULLET = /^\s*[•●▪◦‣∙·○■➢►✓\uF0B7]\s*$/;
const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]{0,6}\\.?';
const DATE_TOKEN = `(${MONTH}\\s+\\d{4}|\\d{1,2}\\/\\d{4}|\\d{4})`;
const DATE_RANGE = new RegExp(`${DATE_TOKEN}\\s*(-|–|—|to)\\s*(${DATE_TOKEN}|present|current|now)`, 'i');
const SINGLE_DATE = new RegExp(`${DATE_TOKEN}$`, 'i');
// A certificate's full date, with or without the word "Date": "Date: June 7, 2025", "22/04/2025".
const FULL_DATE = new RegExp(`(?:\\bdate:?\\s{0,4})?(${MONTH}\\s{1,4}\\d{1,2}(?:st|nd|rd|th)?,?\\s{1,4}\\d{4}|\\d{1,2}[./]\\d{1,2}[./]\\d{4}|${DATE_TOKEN})$`, 'i');
// Words that name a job, to tell "Company – Role" from "Role – Company".
const ROLE =
  /\b(accountant|administrator|advisor|agent|analyst|apprentice|architect|assistant|associate|carer|cashier|chef|clerk|consultant|coordinator|designer|developer|director|driver|editor|electrician|engineer|executive|foreman|intern|lead|manager|mechanic|nurse|officer|operator|picker|planner|professor|receptionist|representative|researcher|scientist|solver|specialist|supervisor|teacher|technician|trainee|trainer|tutor|worker|writer)\b/i;

export function detectSection(line: string): SectionKey | null {
  const normalized = line.toLowerCase().replace(/[:\s]+$/, '').replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length > 40) return null;
  for (const [key, pattern] of SECTION_PATTERNS) {
    if (pattern.test(normalized)) return key;
  }
  return null;
}

// To tell "Languages: English, German" from "Languages: Java, Python".
const SPOKEN_LANGUAGE =
  /\b(albanian|amharic|arabic|bengali|bosnian|bulgarian|cantonese|catalan|chinese|croatian|czech|danish|dari|dutch|english|estonian|farsi|filipino|finnish|flemish|french|georgian|german|greek|hausa|hebrew|hindi|hungarian|indonesian|irish|italian|japanese|korean|kurdish|latvian|lithuanian|malay|mandarin|norwegian|pashto|persian|polish|portuguese|punjabi|romanian|russian|serbian|slovak|slovenian|somali|spanish|swahili|swedish|tagalog|tamil|thai|tigrinya|turkish|ukrainian|urdu|vietnamese|welsh|yoruba|deutsch|englisch|français|español|sign language)\b/i;

/** A wrapped line is at least this long: PDF pages hold 80 to 110 characters across. */
const WRAPPED_LINE = 70;

/**
 * Text copied from a PDF is cut at the edge of the page, not at the end of a sentence. Joins such
 * lines again, puts a bullet standing alone on a line before its text, and starts a new line
 * where the copy lost one ("… 22/04/2025Cyber Security").
 */
function joinWrappedLines(lines: string[]): string[] {
  const joined: string[] = [];
  let bullet = '';
  for (const raw of lines) {
    if (LONE_BULLET.test(raw)) {
      bullet = '• ';
      continue;
    }
    const line = bullet + (bullet ? raw.trim() : raw);
    bullet = '';
    const previous = joined[joined.length - 1];
    const wrapped =
      previous !== undefined &&
      previous.length - previous.lastIndexOf('\n') > WRAPPED_LINE &&
      !/[.!?:;]$|\d{4}$|present$/i.test(previous) &&
      !isBullet(line) &&
      !detectSection(line) &&
      !DATE_RANGE.test(line) &&
      !/^[^:]{1,30}:/.test(line);
    // "\n" marks where the last source line begins, so each line's own length is measured.
    if (wrapped) joined[joined.length - 1] = `${previous}\n${line.trim()}`;
    else joined.push(line);
  }
  return joined.flatMap((line) =>
    line
      .replace(/(\p{L}-)\n(?=\p{Ll})/gu, '$1')
      .replace(/\n/g, ' ')
      .replace(/(\d{4})(?=\p{Lu}\p{Ll}{2})/gu, '$1\n')
      .replace(/ (?=(?:Soft|Technical|Hard|Core|Key) Skills:)/g, '\n')
      .split('\n'),
  );
}

/** "Projects: Website relaunch" on one line: the heading and the text after it. */
function inlineSection(line: string): { section: SectionKey; rest: string } | null {
  const match = /^\s*([A-Z][^:]{2,39}):\s*(\S.*)$/.exec(line);
  const section = match && detectSection(match[1]);
  return section ? { section, rest: match[2] } : null;
}

const stripBullet = (line: string) => line.replace(BULLET, '').trim();
const isBullet = (line: string) => BULLET.test(line);

function splitTitleCompany(line: string): { title: string; company: string; location: string } {
  const cleaned = line.trim();
  const separators = [/\s+[|–—]\s+/, /\s+-\s+/, /\s+at\s+/i, /,\s+/];
  for (const separator of separators) {
    const pieces = cleaned.split(separator).map((p) => p.trim()).filter(Boolean);
    if (pieces.length >= 2) {
      const companyFirst = ROLE.test(pieces[1]) && !ROLE.test(pieces[0]);
      const [title, company] = companyFirst ? [pieces[1], pieces[0]] : pieces;
      return { title, company, location: pieces.slice(2).join(', ') };
    }
  }
  return { title: cleaned, company: '', location: '' };
}

function extractDates(line: string): { rest: string; start: string; end: string } | null {
  const match = line.match(DATE_RANGE);
  if (!match || match.index === undefined) return null;
  const [start, end] = match[0].split(/\s*(?:-|–|—|\bto\b)\s*/i);
  const rest = (line.slice(0, match.index) + line.slice(match.index + match[0].length))
    .replace(/[|,()–—-]\s*$/, '')
    .replace(/^\s*[|,()–—-]/, '')
    .trim();
  return { rest, start: (start ?? '').trim(), end: (end ?? '').trim() };
}

function splitList(text: string): string[] {
  return text
    .split(/[,;•●▪|]|\s{2,}|\s+-\s+/)
    .map((s) => s.replace(/^[a-z ]+:\s*/i, (label) => (label.length < 25 ? '' : label)).trim())
    .filter((s) => s.length > 0 && s.length <= 60);
}

/**
 * Sorts pasted resume text into sections for a resume in `language`. Only English section
 * headings are recognised today (analysisSupport('import', language)); for other languages
 * the same rules run, and contact details, bullets and English headings are still found.
 * The language is never guessed from the text. Throws ImportTooLongError above
 * IMPORT_MAX_CHARS (import-limits.ts).
 */
export function parseResumeText(raw: string, language: Language): ResumeData {
  void language; // One English rule set today; per-language heading tables plug in here.
  // Refuse (never truncate) text beyond the documented limit; the screen checks it too.
  if (!isImportable(raw)) throw new ImportTooLongError();
  const resume = emptyResume();
  const lines = raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    // A run of five or more spaces is read exactly like four (every rule below treats two or
    // more as one separator); shortening it keeps the whitespace patterns linear on long runs.
    .map((line) => line.replace(/\t/g, ' ').replace(/[^\S\n]{5,}/g, '    ').replace(/\s+$/, ''))
    .filter((line) => line.trim().length > 0);

  const buckets: Record<SectionKey | 'header', string[]> = {
    header: [], summary: [], experience: [], education: [], skills: [],
    certifications: [], languages: [], projects: [], awards: [],
  };
  let current: SectionKey | 'header' = 'header';
  for (const line of joinWrappedLines(lines)) {
    const section = detectSection(line);
    if (section) {
      current = section;
      continue;
    }
    // Inside a job, "Skills: …" describes that job, so it does not end the section.
    const inline: ReturnType<typeof inlineSection> = current === 'experience' ? null : inlineSection(line);
    if (inline) {
      current = inline.section;
      buckets[current].push(inline.rest);
      continue;
    }
    buckets[current].push(line);
  }

  parseHeader(buckets.header, resume);

  // Summary: first sentence-like line becomes the tagline, bullets stay bullets. When the header
  // already gave a headline ("Cyber Security Professional"), paragraphs go below it.
  const headline = resume.summary.tagline;
  for (const line of buckets.summary) {
    if (isBullet(line) || headline) resume.summary.bullets.push(stripBullet(line));
    else if (!resume.summary.tagline) resume.summary.tagline = line.trim();
    else resume.summary.tagline = `${resume.summary.tagline} ${line.trim()}`;
  }

  // Programming languages listed under "Languages" are skills.
  for (const line of buckets.languages) {
    if (SPOKEN_LANGUAGE.test(line)) resume.languages.push(...stripBullet(line).split(/\s*[,;•●▪|]\s*/).filter(Boolean));
    else buckets.skills.push(line);
  }
  resume.summary.skills = Array.from(new Set(buckets.skills.flatMap((line) => splitList(stripBullet(line)))));
  resume.experience = parseExperience(buckets.experience);
  resume.education = parseEducation(buckets.education);

  for (const line of buckets.certifications) {
    let text = stripBullet(line);
    const found = FULL_DATE.exec(text);
    if (found) text = text.slice(0, found.index).replace(/[\s,(|–—-]+$/, '');
    const date = found?.[1] ?? '';
    const previous = resume.certifications[resume.certifications.length - 1];
    // A date on its own line belongs to the certificate above it.
    if (!text && previous && !previous.date) {
      previous.date = date;
      continue;
    }
    const [first, ...others] = text.split(/\s+[|–—-]\s+|,\s+/);
    const rest = others.join(', ').trim();
    const issuerFirst = others.length === 1 && ROLE.test(rest) && !ROLE.test(first);
    const [name, org] = issuerFirst ? [rest, first] : [first, rest];
    resume.certifications.push({ ...emptyCertification(), name: name.trim(), org: org.trim(), date });
  }

  let project: ReturnType<typeof emptyProject> | null = null;
  for (const line of buckets.projects) {
    // A full sentence below a project describes it, also when the copy lost its bullet.
    if (project && (isBullet(line) || /\.$/.test(line))) {
      project.bullets.push(stripBullet(line));
    } else if (!isBullet(line)) {
      project = emptyProject();
      const [name, ...description] = line.trim().split(/\s+[|–—-]\s+|:\s+/);
      project.name = (name ?? '').trim();
      project.description = description.join(' – ').trim();
      resume.projects.push(project);
    }
  }

  resume.awards = buckets.awards.map(stripBullet).filter(Boolean);
  return resume;
}

function parseHeader(lines: string[], resume: ResumeData) {
  const leftovers: string[] = [];
  for (const line of lines) {
    let rest = line;
    const take = (pattern: RegExp): string => {
      const match = rest.match(pattern);
      if (!match) return '';
      rest = rest.replace(match[0], ' ');
      return match[0].trim();
    };
    if (!resume.contact.email) resume.contact.email = take(EMAIL);
    if (!resume.contact.linkedin) resume.contact.linkedin = take(LINKEDIN);
    if (!resume.contact.phone) resume.contact.phone = take(PHONE);
    if (!resume.contact.website) resume.contact.website = take(URL);
    const remaining = rest
      .replace(/(^|[\s|•·])(e-?mail|phone|tel|telephone|mobile|address|location|linkedin|website)\s?:/gi, '$1 ')
      .split(/\s*[|•·]\s*|\s{2,}/)
      .map((part) => part.trim())
      .filter((part) => part.length > 1);
    leftovers.push(...remaining);
  }

  // First leftover that looks like a name (2–5 words, no digits) is the name.
  const nameIndex = leftovers.findIndex((part) => /^[^\d@]{2,60}$/.test(part) && part.split(/\s+/).length <= 5);
  if (nameIndex >= 0) {
    resume.name = leftovers[nameIndex];
    leftovers.splice(nameIndex, 1);
  }
  // "City, ST", "City, 12345" or "12345 City" becomes the location.
  const locationIndex = leftovers.findIndex((part) => /^[\p{L} .'-]+,\s*([\p{L} .]{2,}|\d{4,6})$|^\d{4,5} \p{L}[\p{L} .'-]+$/u.test(part));
  if (locationIndex >= 0) {
    resume.contact.location = leftovers[locationIndex];
    leftovers.splice(locationIndex, 1);
  }
  // Anything else in the header reads like a headline; use it as the tagline.
  if (leftovers.length && !resume.summary.tagline) {
    resume.summary.tagline = leftovers.join(' · ');
  }
}

function parseExperience(lines: string[]): Experience[] {
  const entries: Experience[] = [];
  let entry: Experience | null = null;
  let headerLines = 0;
  // Lines below a job's heading that carry no bullet.
  const loose = new Map<Experience, string[]>();
  const datesOnly = (line: string | undefined) => line !== undefined && !isBullet(line) && extractDates(line)?.rest === '';
  const headingLike = (line: string | undefined) => line !== undefined && line.length < 60 && !isBullet(line) && !/[.;]$/.test(line);

  const start = (): Experience => {
    const next = emptyExperience();
    entries.push(next);
    headerLines = 0;
    return next;
  };

  for (const [index, line] of lines.entries()) {
    if (isBullet(line)) {
      entry ??= start();
      entry.bullets.push(stripBullet(line));
      continue;
    }
    const dates = extractDates(line);
    // One or two short lines with the dates alone below them are the heading of the next job.
    const nextHeading =
      headingLike(line) && (datesOnly(lines[index + 1]) || (headingLike(lines[index + 1]) && datesOnly(lines[index + 2])));
    // A new role starts on a dated line, on such a heading, or on a plain line after bullets.
    if (!entry || (!dates && entry.start && nextHeading) || (dates && (entry.start || entry.bullets.length)) || (!dates && entry.bullets.length)) {
      entry = start();
    }
    const current = entry;
    const text = dates ? dates.rest : line.trim();
    if (dates) {
      current.start = dates.start;
      current.end = dates.end;
    }
    if (!text) continue;
    if (headerLines === 0) {
      const parts = splitTitleCompany(text);
      current.title = parts.title;
      current.company = parts.company;
      current.location = parts.location;
    } else if (headerLines === 1 && !current.company) {
      const parts = splitTitleCompany(text);
      current.company = parts.title;
      current.location = parts.company || parts.location;
    } else {
      loose.set(current, [...(loose.get(current) ?? []), text]);
    }
    headerLines += 1;
  }
  // Several full sentences and no bullets: the copy lost the bullets. Otherwise it is a description.
  for (const [item, texts] of loose) {
    if (texts.length > 1 && !item.bullets.length && texts.every((text) => /\.$/.test(text))) item.bullets = texts;
    else item.summary = texts.join(' ');
  }
  return entries;
}

function parseEducation(lines: string[]) {
  const entries: ReturnType<typeof emptyEducation>[] = [];
  let entry: ReturnType<typeof emptyEducation> | null = null;
  let headerLines = 0;
  for (const line of lines) {
    let text = stripBullet(line);
    const range = extractDates(text);
    let date = '';
    if (range) {
      date = [range.start, range.end].filter(Boolean).join(' – ');
      text = range.rest;
    } else {
      const single = text.match(SINGLE_DATE);
      if (single && single.index !== undefined) {
        date = single[0];
        text = text.slice(0, single.index).replace(/[\s,(|–—-]+$/, '');
      }
    }
    const looksLikeDegree = /\b(bachelor|master|associate|doctor|ph\.?d|mba|b\.?s\.?|b\.?a\.?|m\.?s\.?|m\.?a\.?|diploma|certificate|degree)\b/i.test(text);
    if (!entry || (looksLikeDegree && entry.degree) || headerLines >= 3) {
      entry = emptyEducation();
      entries.push(entry);
      headerLines = 0;
    }
    if (date && !entry.date) entry.date = date;
    if (!text) continue;
    if (/honou?rs|cum laude|gpa|dean'?s list|scholar/i.test(text) && (entry.degree || entry.school)) {
      entry.honors = entry.honors ? `${entry.honors}; ${text}` : text;
    } else if (looksLikeDegree && !entry.degree) {
      const [degree, ...rest] = text.split(/\s+[|–—-]\s+|,\s+(?=[A-Z])/);
      entry.degree = (degree ?? '').trim();
      if (rest.length && !entry.school) entry.school = rest.join(', ').trim();
    } else if (!entry.school) {
      const [school, ...rest] = text.split(/\s+[|–—-]\s+/);
      entry.school = (school ?? '').trim();
      if (rest.length) entry.location = rest.join(', ').trim();
    } else if (!entry.degree) {
      entry.degree = text;
    } else if (!entry.location) {
      entry.location = text;
    }
    headerLines += 1;
  }
  return entries;
}
