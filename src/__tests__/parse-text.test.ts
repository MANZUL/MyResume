import { describe, expect, it } from 'vitest';
import { detectSection, parseResumeText } from '../domain/parse/parse-text';

const SAMPLE = `Jane Doe
jane.doe@example.com | (555) 123-4567 | Austin, TX | linkedin.com/in/janedoe

SUMMARY
Operations leader focused on reliable delivery.
• Cut fulfilment cost 18% in two years.

EXPERIENCE
Operations Manager — Northwind Logistics   Jan 2021 – Present
• Led a team of 12 across two warehouses.
• Reduced late shipments by 30%.
Shift Supervisor, Contoso Retail, Dallas, TX  Jun 2017 - Dec 2020
• Scheduled 40 staff weekly.

EDUCATION
Bachelor of Science in Business, University of Texas  2017
Magna Cum Laude

SKILLS
Lean, Six Sigma, Inventory planning, Excel

CERTIFICATIONS
Certified Supply Chain Professional — APICS 2020

AWARDS
• Employee of the Year (2022)
`;

describe('parseResumeText (offline, no AI)', () => {
  const parsed = parseResumeText(SAMPLE, 'en');

  it('extracts name and contact details', () => {
    expect(parsed.name).toBe('Jane Doe');
    expect(parsed.contact.email).toBe('jane.doe@example.com');
    expect(parsed.contact.phone).toBe('(555) 123-4567');
    expect(parsed.contact.location).toBe('Austin, TX');
    expect(parsed.contact.linkedin).toBe('linkedin.com/in/janedoe');
  });

  it('splits experience into roles with dates and bullets', () => {
    expect(parsed.experience).toHaveLength(2);
    expect(parsed.experience[0]).toMatchObject({
      title: 'Operations Manager',
      company: 'Northwind Logistics',
      start: 'Jan 2021',
      end: 'Present',
    });
    expect(parsed.experience[0].bullets).toEqual(['Led a team of 12 across two warehouses.', 'Reduced late shipments by 30%.']);
    expect(parsed.experience[1]).toMatchObject({ title: 'Shift Supervisor', company: 'Contoso Retail', start: 'Jun 2017', end: 'Dec 2020' });
  });

  it('parses summary, skills, education, certifications and awards', () => {
    expect(parsed.summary.tagline).toBe('Operations leader focused on reliable delivery.');
    expect(parsed.summary.bullets).toEqual(['Cut fulfilment cost 18% in two years.']);
    expect(parsed.summary.skills).toEqual(['Lean', 'Six Sigma', 'Inventory planning', 'Excel']);
    expect(parsed.education[0]).toMatchObject({ degree: 'Bachelor of Science in Business', school: 'University of Texas', date: '2017', honors: 'Magna Cum Laude' });
    expect(parsed.certifications[0]).toMatchObject({ name: 'Certified Supply Chain Professional', org: 'APICS', date: '2020' });
    expect(parsed.awards).toEqual(['Employee of the Year (2022)']);
  });

  it('never invents text that is not in the source', () => {
    const collect = (value: unknown): string[] =>
      typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(collect) : value && typeof value === 'object' ? Object.values(value).flatMap(collect) : [];
    for (const text of collect(parsed).filter(Boolean)) {
      expect(SAMPLE).toContain(text);
    }
  });

  it('handles empty input', () => {
    expect(parseResumeText('', 'en').experience).toEqual([]);
  });

  it('recognizes common headings', () => {
    expect(detectSection('Work History:')).toBe('experience');
    expect(detectSection('Licenses & Certifications')).toBe('certifications');
    expect(detectSection('Led a team of 12')).toBeNull();
  });
});

// The shape of a real CV copied from a PDF: no bullets, lines cut at the page edge, "Company – Role"
// headings, dates below them, and lost line breaks. The person and the facts are made up.
const FROM_PDF = `Alex Morgan Example
Network Security Professional
Email: alex@example.com
Phone: +49 170 0000000
Hamburg, 20095
Summary
Aspiring network professional with hands-on experience in setting up Windows and Linux
systems for small offices.
Skilled in finding faults, writing clear guides and working with other teams on daily work. Keen
to learn more.
Experience
Example Training – Support Specialist Trainee
Aug 2025 – Present
Compared laptop models for new employees and documented which of them were the most cost-
efficient choice.
Set up a local network for ten users with shared storage.
Sample Logistics – Problem Solver
Mar 2023 – Aug 2025
Resolved workflow issues in the outbound department to keep all of the daily deliveries on
time.
Tracked and verified inventory data.
Certifications
Example Training – Support Specialist
Date: December 19th 2025
Sample IT Certificate (V2) – Infrastructure, Linux, Windows, and many hands-on labs.Date: June 7, 2025
Help Desk Basics (Sample Academy) – Network Administration and Support. Date 22/04/2025Cyber
Basics 101 (Sample Labs) – Networks, Ports, Routing.
Projects:Windows Repair Project
Found the root cause of simulated startup faults and performance issues in Windows by using
Event Viewer.
Configured and tested a RAID 5 array.
Languages and Technical Skills
Languages: English (B2), German
Technical Skills: Windows, Linux, Network Troubleshooting, Security Fundamentals, Network
Administration, Scripting Soft Skills: teamwork, time management`;

describe('text copied from a PDF', () => {
  const parsed = parseResumeText(FROM_PDF, 'en');

  it('reads labelled contact lines, a postal code and the headline', () => {
    expect(parsed.name).toBe('Alex Morgan Example');
    expect(parsed.contact).toMatchObject({ email: 'alex@example.com', phone: '+49 170 0000000', location: 'Hamburg, 20095' });
    expect(parsed.summary.tagline).toBe('Network Security Professional');
    expect(parsed.summary.bullets).toHaveLength(2);
  });

  it('keeps each job apart, with its company, role, dates and points', () => {
    expect(parsed.experience).toHaveLength(2);
    expect(parsed.experience[0]).toMatchObject({ title: 'Support Specialist Trainee', company: 'Example Training', start: 'Aug 2025', end: 'Present' });
    expect(parsed.experience[0].bullets).toEqual([
      'Compared laptop models for new employees and documented which of them were the most cost-efficient choice.',
      'Set up a local network for ten users with shared storage.',
    ]);
    expect(parsed.experience[1]).toMatchObject({ title: 'Problem Solver', company: 'Sample Logistics', start: 'Mar 2023', end: 'Aug 2025' });
    expect(parsed.experience[1].bullets).toEqual([
      'Resolved workflow issues in the outbound department to keep all of the daily deliveries on time.',
      'Tracked and verified inventory data.',
    ]);
  });

  it('reads certificates with their dates, the project and the skills', () => {
    expect(parsed.certifications.map((c) => [c.name, c.date])).toEqual([
      ['Support Specialist', 'December 19th 2025'],
      ['Sample IT Certificate (V2)', 'June 7, 2025'],
      ['Help Desk Basics (Sample Academy)', '22/04/2025'],
      ['Cyber Basics 101 (Sample Labs)', ''],
    ]);
    expect(parsed.projects).toHaveLength(1);
    expect(parsed.projects[0].name).toBe('Windows Repair Project');
    expect(parsed.projects[0].bullets).toHaveLength(2);
    expect(parsed.languages).toEqual(['English (B2)', 'German']);
    expect(parsed.summary.skills).toEqual([
      'Windows', 'Linux', 'Network Troubleshooting', 'Security Fundamentals',
      'Network Administration', 'Scripting', 'teamwork', 'time management',
    ]);
  });

  it('reads the same facts when the copy puts each bullet alone on a line', () => {
    const { experience } = parseResumeText('Experience\nBaker, Sample Bakery\nMay 2020 – Present\n●\nBaked bread\n●\nServed customers', 'en');
    expect(experience).toHaveLength(1);
    expect(experience[0].bullets).toEqual(['Baked bread', 'Served customers']);
  });

  it('tells spoken languages from programming languages', () => {
    const spoken = parseResumeText('Languages\n• German – B1\n• Arabic (Native)', 'en');
    expect(spoken.languages).toEqual(['German – B1', 'Arabic (Native)']);
    const code = parseResumeText('Languages: Java, Python', 'en');
    expect(code.languages).toEqual([]);
    expect(code.summary.skills).toEqual(['Java', 'Python']);
  });
});
